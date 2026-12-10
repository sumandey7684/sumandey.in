"use client";

import type {
  AIProviderId,
  ChatMessage,
  ProviderMessage,
} from "@/lib/ai/types";
import { useCallback, useEffect, useRef, useState } from "react";

export const PORTFOLIO_CHAT_ENDPOINT = "/api/portfolio-chat";

export type PortfolioChatStatus = "idle" | "submitting" | "streaming";

export interface UsePortfolioChatOptions {
  provider: AIProviderId;
  onProviderChange?: (provider: AIProviderId) => void;
  fetchImpl?: typeof fetch;
}

export interface UsePortfolioChatReturn {
  provider: AIProviderId;
  setProvider: (nextProvider: AIProviderId) => void;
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
 * Converts client chat messages into the provider-independent P2 request format.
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
        ? "This provider is currently unavailable. Try switching providers."
        : "Unable to complete the response. Try again or switch providers.";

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
 * Consumes a UTF-8 plain-text stream from `/api/portfolio-chat` and invokes `onChunk`
 * as incremental deltas arrive.
 */
export async function consumePortfolioChatStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (textDelta: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let accumulated = "";

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel().catch(() => {});
        break;
      }

      const { done, value } = await reader.read();
      if (done) {
        const trailing = decoder.decode();
        if (trailing.length > 0) {
          accumulated += trailing;
          onChunk(trailing);
        }
        break;
      }

      const decoded = decoder.decode(value, { stream: true });
      if (decoded.length > 0) {
        accumulated += decoded;
        onChunk(decoded);
      }
    }
  } finally {
    reader.releaseLock();
  }

  return accumulated;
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
 * In-memory React chat hook for the portfolio assistant.
 *
 * Lifecycle guarantees:
 * - Conversation history lives strictly in React state (no localStorage, sessionStorage, cookies, or DB).
 * - Switching providers preserves existing conversation history during the current page session.
 * - Refreshing or leaving the page resets all conversation history automatically.
 */
export function usePortfolioChat({
  provider,
  onProviderChange,
  fetchImpl = fetch,
}: UsePortfolioChatOptions): UsePortfolioChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<PortfolioChatStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  const messagesRef = useRef<ChatMessage[]>(messages);
  const providerRef = useRef<AIProviderId>(provider);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef(0);
  const isBusyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const previousProvider = providerRef.current;
    providerRef.current = provider;

    if (previousProvider !== provider) {
      // Abort any in-flight stream from the previous provider to prevent cross-provider races,
      // while preserving all existing messages in memory.
      if (abortControllerRef.current) {
        activeRequestIdRef.current += 1;
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        isBusyRef.current = false;
        setStatus("idle");
      }
      setError(null);
    }
  }, [provider]);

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

  const setProvider = useCallback(
    (nextProvider: AIProviderId) => {
      if (nextProvider === providerRef.current) return;
      onProviderChange?.(nextProvider);
    },
    [onProviderChange],
  );

  const executeRequest = useCallback(
    async (
      conversationHistory: ChatMessage[],
      targetProvider: AIProviderId,
    ): Promise<void> => {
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
      setStatusAnnouncement(`Waiting for ${targetProvider} response`);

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
            provider: targetProvider,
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
          const message = "The provider returned an empty response. Try again.";
          setError(message);
          setStatusAnnouncement(message);
          return;
        }

        setStatus("streaming");

        const fullText = await consumePortfolioChatStream(
          response.body,
          (chunk) => {
            if (!isCurrentRequest()) return;

            if (!hasInsertedAssistantMessage) {
              hasInsertedAssistantMessage = true;
              const assistantMessage: ChatMessage = {
                id: assistantMessageId,
                role: "assistant",
                content: chunk,
                provider: targetProvider,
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

        if (!controller.signal.aborted && fullText.trim().length === 0) {
          const emptyMsg =
            "No response text was received. Try again or switch providers.";
          setError(emptyMsg);
          setStatusAnnouncement(emptyMsg);
          return;
        }

        if (!controller.signal.aborted) {
          setStatusAnnouncement(`Response from ${targetProvider} complete`);
        }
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
      await executeRequest(nextHistory, providerRef.current);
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
    await executeRequest(retryable, providerRef.current);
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
    provider,
    setProvider,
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
