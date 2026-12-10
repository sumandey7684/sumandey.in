"use client";

import {
  STREAM_STATUS_MARKER_PREFIX,
  STREAM_STATUS_MARKER_SUFFIX,
} from "@/lib/ai/sse";
import type { ChatMessage, ProviderMessage } from "@/lib/ai/types";
import { useCallback, useEffect, useRef, useState } from "react";

export const PORTFOLIO_CHAT_ENDPOINT = "/api/portfolio-chat";

export type PortfolioChatStatus = "idle" | "submitting" | "streaming";

export type PortfolioChatFinishReason =
  | "stop"
  | "max_tokens"
  | "aborted"
  | "error";

export interface PortfolioChatStreamResult {
  text: string;
  finishReason: PortfolioChatFinishReason;
  errorMessage?: string;
}

export const MAX_TOKENS_TRUNCATION_MESSAGE =
  "This response reached Gemini's output limit and may be incomplete. You can retry or ask a more focused follow-up.";

export interface UsePortfolioChatOptions {
  fetchImpl?: typeof fetch;
}

export interface UsePortfolioChatReturn {
  messages: readonly ChatMessage[];
  status: PortfolioChatStatus;
  isBusy: boolean;
  error: string | null;
  canRetry: boolean;
  statusAnnouncement: string;
  sendMessage: (rawContent: string) => Promise<void>;
  stopGeneration: () => void;
  retryLast: () => Promise<void>;
  clearConversation: () => void;
}

function createMessageId(prefix: "user" | "assistant"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Converts client chat messages into the normalized `/api/portfolio-chat` request format.
 */
export function toProviderMessages(
  messages: readonly ChatMessage[],
): ProviderMessage[] {
  return messages
    .map((message) => ({
      role: message.role,
      content: message.content.trim(),
    }))
    .filter((message) => message.content.length > 0);
}

/**
 * Extracts a safe user-facing error message from a failed `/api/portfolio-chat` response.
 */
export async function readChatErrorMessage(response: Response): Promise<string> {
  const fallback =
    response.status === 429
      ? "Too many requests. Wait a moment before sending another message."
      : response.status === 503
        ? "The assistant is temporarily unavailable. Try again shortly."
        : "Unable to complete the response. Please try again.";

  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.toLowerCase().includes("application/json")) {
      const data = (await response.json()) as { error?: unknown };
      if (typeof data.error === "string" && data.error.trim().length > 0) {
        return data.error.trim();
      }
    }
  } catch {
    // Fall back to safe generic status message.
  }

  return fallback;
}

/**
 * Consumes a UTF-8 plain-text stream from `/api/portfolio-chat`, invoking `onChunk`
 * as incremental deltas arrive while stripping any trailing control status marker
 * (`max_tokens` or mid-stream `error`) even when split across chunk boundaries.
 */
export async function consumePortfolioChatStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (textDelta: string) => void,
  signal?: AbortSignal,
): Promise<PortfolioChatStreamResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const markerStartChar = STREAM_STATUS_MARKER_PREFIX[0];
  let accumulated = "";
  let pending = "";
  let finishReason: PortfolioChatFinishReason = "stop";
  let errorMessage: string | undefined;

  const emitText = (text: string) => {
    if (text.length === 0) return;
    accumulated += text;
    onChunk(text);
  };

  const applyMarkerPayload = (payload: string) => {
    if (payload === "max_tokens") {
      finishReason = "max_tokens";
      return;
    }
    if (payload.startsWith("error:")) {
      finishReason = "error";
      const detail = payload.slice("error:".length).trim();
      if (detail.length > 0) {
        errorMessage = detail;
      }
    }
  };

  const processPending = (flushAll: boolean) => {
    while (pending.length > 0) {
      const markerStart = pending.indexOf(markerStartChar);
      if (markerStart === -1) {
        emitText(pending);
        pending = "";
        return;
      }

      if (markerStart > 0) {
        emitText(pending.slice(0, markerStart));
        pending = pending.slice(markerStart);
      }

      if (pending.startsWith(STREAM_STATUS_MARKER_PREFIX)) {
        const suffixIndex = pending.indexOf(
          STREAM_STATUS_MARKER_SUFFIX,
          STREAM_STATUS_MARKER_PREFIX.length,
        );
        if (suffixIndex !== -1) {
          const payload = pending.slice(
            STREAM_STATUS_MARKER_PREFIX.length,
            suffixIndex,
          );
          applyMarkerPayload(payload);
          pending = pending.slice(
            suffixIndex + STREAM_STATUS_MARKER_SUFFIX.length,
          );
          continue;
        }
        if (!flushAll) {
          return;
        }
      } else if (
        !flushAll &&
        STREAM_STATUS_MARKER_PREFIX.startsWith(pending)
      ) {
        return;
      }

      emitText(pending[0]);
      pending = pending.slice(1);
    }
  };

  try {
    while (true) {
      if (signal?.aborted) {
        finishReason = "aborted";
        await reader.cancel().catch(() => {});
        break;
      }

      const { done, value } = await reader.read();
      if (done) {
        const trailing = decoder.decode();
        if (trailing.length > 0) {
          pending += trailing;
        }
        processPending(true);
        break;
      }

      const decoded = decoder.decode(value, { stream: true });
      if (decoded.length > 0) {
        if (pending.length === 0 && !decoded.includes(markerStartChar)) {
          emitText(decoded);
        } else {
          pending += decoded;
          processPending(false);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (signal?.aborted) {
    finishReason = "aborted";
  }

  return { text: accumulated, finishReason, errorMessage };
}

/**
 * Computes the message list to resend when retrying after an error:
 * - Preserves all earlier conversation turns.
 * - Drops only a trailing empty/partial assistant message if one exists after the last user turn.
 */
export function getRetryableConversation(
  messages: readonly ChatMessage[],
): ChatMessage[] | null {
  if (messages.length === 0) return null;

  let endIndex = messages.length - 1;
  while (endIndex >= 0 && messages[endIndex].role !== "user") {
    endIndex -= 1;
  }

  if (endIndex < 0) return null;
  return messages.slice(0, endIndex + 1);
}

/**
 * In-memory React chat hook for the Gemini portfolio assistant.
 *
 * Lifecycle guarantees:
 * - Conversation history lives strictly in React state (no browser storage, cookies, or DB).
 * - Refreshing or leaving the page resets all conversation history automatically.
 */
export function usePortfolioChat({
  fetchImpl = fetch,
}: UsePortfolioChatOptions = {}): UsePortfolioChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<PortfolioChatStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  const messagesRef = useRef<ChatMessage[]>(messages);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef(0);
  const isBusyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeRequestIdRef.current += 1;
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      isBusyRef.current = false;
    };
  }, []);

  const executeRequest = useCallback(
    async (conversationHistory: ChatMessage[]): Promise<void> => {
      if (isBusyRef.current) return;

      const payloadMessages = toProviderMessages(conversationHistory);
      if (
        payloadMessages.length === 0 ||
        payloadMessages[payloadMessages.length - 1].role !== "user"
      ) {
        return;
      }

      const requestId = activeRequestIdRef.current + 1;
      activeRequestIdRef.current = requestId;
      isBusyRef.current = true;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setMessages(conversationHistory);
      messagesRef.current = conversationHistory;
      setError(null);
      setStatus("submitting");
      setStatusAnnouncement("Waiting for assistant response");

      const assistantMessageId = createMessageId("assistant");
      let hasInsertedAssistantMessage = false;

      const isCurrentRequest = () =>
        mountedRef.current && activeRequestIdRef.current === requestId;

      try {
        const response = await fetchImpl(PORTFOLIO_CHAT_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            provider: "gemini",
            messages: payloadMessages,
          }),
          signal: controller.signal,
        });

        if (!isCurrentRequest()) return;

        if (!response.ok) {
          const message = await readChatErrorMessage(response);
          if (!isCurrentRequest()) return;
          setError(message);
          setStatusAnnouncement(message);
          return;
        }

        if (!response.body) {
          const message = "The assistant returned an empty response. Try again.";
          setError(message);
          setStatusAnnouncement(message);
          return;
        }

        setStatus("streaming");

        const streamResult = await consumePortfolioChatStream(
          response.body,
          (chunk) => {
            if (!isCurrentRequest()) return;

            if (!hasInsertedAssistantMessage) {
              hasInsertedAssistantMessage = true;
              const assistantMessage: ChatMessage = {
                id: assistantMessageId,
                role: "assistant",
                content: chunk,
                createdAt: Date.now(),
              };
              setMessages((prev) => [...prev, assistantMessage]);
              return;
            }

            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, content: msg.content + chunk }
                  : msg,
              ),
            );
          },
          controller.signal,
        );

        if (!isCurrentRequest()) return;

        if (controller.signal.aborted || streamResult.finishReason === "aborted") {
          setStatusAnnouncement("Response generation stopped");
          return;
        }

        if (streamResult.finishReason === "max_tokens") {
          setError(MAX_TOKENS_TRUNCATION_MESSAGE);
          setStatusAnnouncement("Response reached output length limit");
          return;
        }

        if (streamResult.finishReason === "error") {
          const streamErr =
            streamResult.errorMessage ??
            "Gemini encountered an error while streaming the response. Please try again.";
          setError(streamErr);
          setStatusAnnouncement(streamErr);
          return;
        }

        if (streamResult.text.trim().length === 0) {
          const emptyMsg = "No response text was received. Please try again.";
          setError(emptyMsg);
          setStatusAnnouncement(emptyMsg);
          return;
        }

        setStatusAnnouncement("Response complete");
      } catch (err) {
        if (!isCurrentRequest()) return;

        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          setStatusAnnouncement("Response generation stopped");
          return;
        }

        const networkMessage =
          "Connection interrupted while contacting the assistant. Try again.";
        setError(networkMessage);
        setStatusAnnouncement(networkMessage);
      } finally {
        if (activeRequestIdRef.current === requestId) {
          abortControllerRef.current = null;
          isBusyRef.current = false;
          if (mountedRef.current) {
            setStatus("idle");
          }
        }
      }
    },
    [fetchImpl],
  );

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const trimmed = rawContent.trim();
      if (!trimmed || isBusyRef.current) return;

      const userMessage: ChatMessage = {
        id: createMessageId("user"),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
      };

      const nextHistory = [...messagesRef.current, userMessage];
      await executeRequest(nextHistory);
    },
    [executeRequest],
  );

  const stopGeneration = useCallback(() => {
    if (!abortControllerRef.current) return;
    activeRequestIdRef.current += 1;
    abortControllerRef.current.abort();
    abortControllerRef.current = null;
    isBusyRef.current = false;
    setStatus("idle");
    setStatusAnnouncement("Response generation stopped");
  }, []);

  const retryLast = useCallback(async () => {
    if (isBusyRef.current) return;
    const retryable = getRetryableConversation(messagesRef.current);
    if (!retryable) return;
    await executeRequest(retryable);
  }, [executeRequest]);

  const clearConversation = useCallback(() => {
    if (abortControllerRef.current) {
      activeRequestIdRef.current += 1;
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    isBusyRef.current = false;
    messagesRef.current = [];
    setMessages([]);
    setError(null);
    setStatus("idle");
    setStatusAnnouncement("Conversation cleared");
  }, []);

  const lastMessage =
    messages.length > 0 ? messages[messages.length - 1] : null;
  const canRetry =
    status === "idle" &&
    getRetryableConversation(messages) !== null &&
    (error !== null || lastMessage?.role === "user");

  return {
    messages,
    status,
    isBusy: status !== "idle",
    error,
    canRetry,
    statusAnnouncement,
    sendMessage,
    stopGeneration,
    retryLast,
    clearConversation,
  };
}
