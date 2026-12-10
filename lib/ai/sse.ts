import type { AIProviderId, ProviderMessage } from "@/lib/ai/types";

export const DEFAULT_UPSTREAM_TIMEOUT_MS = 30_000;
export const DEFAULT_MAX_OUTPUT_TOKENS = 1024;

export type AIErrorCode =
  | "invalid_request"
  | "rate_limited"
  | "provider_unconfigured"
  | "upstream_auth"
  | "upstream_rate_limited"
  | "upstream_timeout"
  | "upstream_error";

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
      message: `${providerLabel} authentication failed on the server. Please try another provider.`,
      status: 502,
      code: "upstream_auth",
      provider,
    });
  }

  if (status === 429) {
    return new AIProviderError({
      message: `${providerLabel} is currently rate limited. Please wait a moment or try another provider.`,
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
    message: `${providerLabel} returned an unexpected error (${status}). Please try again or switch providers.`,
    status: 502,
    code: "upstream_error",
    provider,
  });
}

/**
 * Combines a caller's AbortSignal (e.g. Request.signal) with an upstream timeout signal.
 */
export function createUpstreamSignal(
  requestSignal?: AbortSignal,
  timeoutMs: number = DEFAULT_UPSTREAM_TIMEOUT_MS,
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!requestSignal) {
    return timeoutSignal;
  }
  return AbortSignal.any([requestSignal, timeoutSignal]);
}

/**
 * Normalizes conversation history across provider switches:
 * - Drops leading assistant messages (required by Anthropic and Gemini).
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

/**
 * Wraps an async string generator into a UTF-8 `ReadableStream<Uint8Array>`
 * with clean upstream cancellation when the downstream reader disconnects.
 */
export function createTextStreamResponse(
  chunks: AsyncIterable<string>,
  onCancel?: () => void,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const iterator = chunks[Symbol.asyncIterator]();

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const result = await iterator.next();
        if (result.done) {
          controller.close();
          return;
        }
        if (result.value.length > 0) {
          controller.enqueue(encoder.encode(result.value));
        }
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "AbortError" || error.name === "TimeoutError")
        ) {
          controller.close();
          return;
        }
        controller.error(error);
      }
    },
    async cancel() {
      onCancel?.();
      if (typeof iterator.return === "function") {
        await iterator.return().catch(() => {});
      }
    },
  });
}
