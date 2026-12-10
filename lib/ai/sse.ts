import type { AIProviderId, ProviderMessage } from "@/lib/ai/types";

export const DEFAULT_UPSTREAM_TIMEOUT_MS = 45_000;
export const DEFAULT_UPSTREAM_MAX_DURATION_MS = 180_000;
export const DEFAULT_MAX_OUTPUT_TOKENS = 4096;

export const STREAM_STATUS_MARKER_PREFIX = "\u001e__PORTFOLIO_AI_STATUS__:";
export const STREAM_STATUS_MARKER_SUFFIX = "\u001f";

export type AIErrorCode =
  | "invalid_request"
  | "rate_limited"
  | "provider_unconfigured"
  | "upstream_auth"
  | "upstream_rate_limited"
  | "upstream_timeout"
  | "upstream_error"
  | "max_tokens";

/**
 * Structured, client-safe error for provider and route failures.
 * Never store or include API keys or raw upstream authorization details in `message`.
 */
export class AIProviderError extends Error {
  readonly status: number;
  readonly code: AIErrorCode;
  readonly provider?: AIProviderId;

  constructor(options: {
    message: string;
    status: number;
    code: AIErrorCode;
    provider?: AIProviderId;
  }) {
    super(options.message);
    this.name = "AIProviderError";
    this.status = options.status;
    this.code = options.code;
    this.provider = options.provider;
  }
}

/**
 * Maps an upstream HTTP error status from an AI provider into a safe AIProviderError.
 */
export function mapUpstreamHttpError(
  provider: AIProviderId,
  providerLabel: string,
  status: number,
): AIProviderError {
  if (status === 401 || status === 403) {
    return new AIProviderError({
      message: `${providerLabel} authentication failed on the server. Please try again later.`,
      status: 502,
      code: "upstream_auth",
      provider,
    });
  }

  if (status === 429) {
    return new AIProviderError({
      message: `${providerLabel} is currently rate limited. Please wait a moment and try again.`,
      status: 429,
      code: "upstream_rate_limited",
      provider,
    });
  }

  if (status === 408 || status === 504) {
    return new AIProviderError({
      message: `${providerLabel} timed out while responding. Please try again.`,
      status: 504,
      code: "upstream_timeout",
      provider,
    });
  }

  return new AIProviderError({
    message: `${providerLabel} returned an unexpected error (${status}). Please try again.`,
    status: 502,
    code: "upstream_error",
    provider,
  });
}

/**
 * Combines a caller's AbortSignal (e.g. Request.signal) with an upstream timeout signal.
 */
export interface UpstreamTimeout {
  signal: AbortSignal;
  /** Reset the inactivity deadline after bytes arrive from Gemini. */
  touch: () => void;
  /** Clear timers once the upstream stream has finished or been cancelled. */
  cleanup: () => void;
}

/**
 * Creates a bounded upstream timeout:
 * - `timeoutMs` is an inactivity timeout, reset whenever Gemini sends bytes.
 * - `maxDurationMs` remains an absolute safety limit for one generation.
 */
export function createUpstreamTimeout(
  timeoutMs: number = DEFAULT_UPSTREAM_TIMEOUT_MS,
  maxDurationMs: number = DEFAULT_UPSTREAM_MAX_DURATION_MS,
): UpstreamTimeout {
  const controller = new AbortController();
  let inactivityTimer: ReturnType<typeof setTimeout> | undefined;
  let maxDurationTimer: ReturnType<typeof setTimeout> | undefined;
  let cleanedUp = false;

  const abortForTimeout = () => {
    if (cleanedUp || controller.signal.aborted) return;
    controller.abort(
      new DOMException("Gemini did not send data in time.", "TimeoutError"),
    );
  };

  const resetInactivityTimer = () => {
    if (cleanedUp || controller.signal.aborted) return;
    if (inactivityTimer !== undefined) clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(abortForTimeout, timeoutMs);
  };

  const cleanup = () => {
    cleanedUp = true;
    if (inactivityTimer !== undefined) clearTimeout(inactivityTimer);
    if (maxDurationTimer !== undefined) clearTimeout(maxDurationTimer);
    inactivityTimer = undefined;
    maxDurationTimer = undefined;
  };

  maxDurationTimer = setTimeout(abortForTimeout, maxDurationMs);
  resetInactivityTimer();

  return { signal: controller.signal, touch: resetInactivityTimer, cleanup };
}

/**
 * Combines a caller's AbortSignal with the bounded upstream timeout signal.
 * Kept as a convenience for non-streaming callers.
 */
export function createUpstreamSignal(
  requestSignal?: AbortSignal,
  timeoutMs: number = DEFAULT_UPSTREAM_TIMEOUT_MS,
): AbortSignal {
  const timeout = createUpstreamTimeout(timeoutMs);
  if (!requestSignal) return timeout.signal;
  return AbortSignal.any([requestSignal, timeout.signal]);
}

/**
 * Normalizes conversation history across provider switches:
 * - Drops leading assistant messages (required by Gemini).
 * - Merges consecutive messages from the same role with double newlines.
 */
export function normalizeConversationMessages(
  messages: readonly ProviderMessage[],
): ProviderMessage[] {
  const normalized: ProviderMessage[] = [];

  for (const msg of messages) {
    const content = msg.content.trim();
    if (!content) continue;

    if (normalized.length === 0 && msg.role !== "user") {
      continue;
    }

    const previous = normalized[normalized.length - 1];
    if (previous && previous.role === msg.role) {
      previous.content = `${previous.content}\n\n${content}`;
    } else {
      normalized.push({ role: msg.role, content });
    }
  }

  return normalized;
}

export interface SseEvent {
  event: string;
  data: string;
}

/**
 * Iterates over Server-Sent Events from a `ReadableStream<Uint8Array>`,
 * handling arbitrary chunk boundaries, `\r\n` line endings, and multi-line `data:` blocks.
 */
export async function* iterateSseEvents(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
  onActivity?: () => void,
): AsyncGenerator<SseEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "message";
  let dataLines: string[] = [];

  const flushEvent = (): SseEvent | null => {
    if (dataLines.length === 0) {
      currentEvent = "message";
      return null;
    }
    const event: SseEvent = {
      event: currentEvent,
      data: dataLines.join("\n"),
    };
    currentEvent = "message";
    dataLines = [];
    return event;
  };

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel().catch(() => {});
        return;
      }

      const { done, value } = await reader.read();
      if (!done) onActivity?.();
      if (done) {
        buffer += decoder.decode();
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (line === "") {
          const event = flushEvent();
          if (event) yield event;
          continue;
        }
        if (line.startsWith(":")) {
          // SSE comment / keep-alive line
          continue;
        }
        if (line.startsWith("event:")) {
          currentEvent = line.slice(6).trim() || "message";
          continue;
        }
        if (line.startsWith("data:")) {
          const raw = line.slice(5);
          dataLines.push(raw.startsWith(" ") ? raw.slice(1) : raw);
        }
      }
    }

    if (buffer.length > 0) {
      if (buffer.startsWith("data:")) {
        const raw = buffer.slice(5);
        dataLines.push(raw.startsWith(" ") ? raw.slice(1) : raw);
      }
    }

    const trailing = flushEvent();
    if (trailing) {
      yield trailing;
    }
  } finally {
    reader.releaseLock();
  }
}

export function formatStreamStatusMarker(
  status: "max_tokens" | "error",
  message?: string,
): string {
  const payload =
    status === "max_tokens"
      ? "max_tokens"
      : `error:${(message ?? "Gemini encountered an error while streaming the response.").replace(/[\u001e\u001f\r\n]/g, " ").trim()}`;
  return `${STREAM_STATUS_MARKER_PREFIX}${payload}${STREAM_STATUS_MARKER_SUFFIX}`;
}

/**
 * Wraps an async string generator into a UTF-8 `ReadableStream<Uint8Array>`
 * with clean upstream cancellation when the downstream reader disconnects.
 *
 * Normal completions close with pure UTF-8 text only. If generation stops
 * abnormally mid-stream (e.g. `MAX_TOKENS` or an upstream error), a trailing
 * control marker is emitted after all streamed text so the client preserves
 * partial output and distinguishes truncation/failure from normal completion.
 */
export function createTextStreamResponse(
  chunks: AsyncIterable<string>,
  onCancel?: () => void,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const iterator = chunks[Symbol.asyncIterator]();
  let cancelled = false;
  let settled = false;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (cancelled || settled) return;

      try {
        const result = await iterator.next();
        if (cancelled || settled) return;
        if (result.done) {
          settled = true;
          controller.close();
          return;
        }
        if (result.value.length > 0) {
          controller.enqueue(encoder.encode(result.value));
        }
      } catch (error) {
        if (cancelled || settled) return;

        if (error instanceof AIProviderError) {
          const marker =
            error.code === "max_tokens"
              ? formatStreamStatusMarker("max_tokens")
              : formatStreamStatusMarker("error", error.message);
          settled = true;
          controller.enqueue(encoder.encode(marker));
          controller.close();
          return;
        }
        if (error instanceof Error && error.name === "TimeoutError") {
          settled = true;
          controller.enqueue(
            encoder.encode(
              formatStreamStatusMarker(
                "error",
                "Gemini timed out while responding. Please try again.",
              ),
            ),
          );
          controller.close();
          return;
        }
        if (error instanceof Error && error.name === "AbortError") {
          settled = true;
          controller.close();
          return;
        }
        settled = true;
        controller.error(error);
      }
    },
    async cancel() {
      cancelled = true;
      onCancel?.();
      if (typeof iterator.return === "function") {
        await iterator.return().catch(() => {});
      }
    },
  });
}
