import {
  AIProviderError,
  DEFAULT_MAX_OUTPUT_TOKENS,
  iterateSseEvents,
  mapUpstreamHttpError,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import type { ProviderMessage } from "@/lib/ai/types";

export const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";

export interface ProviderStreamOptions {
  apiKey: string;
  model?: string;
  systemPrompt: string;
  messages: readonly ProviderMessage[];
  signal?: AbortSignal;
  maxOutputTokens?: number;
  fetchImpl?: typeof fetch;
  onActivity?: () => void;
  onStreamEnd?: () => void;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiCandidate {
  content?: {
    parts?: GeminiPart[];
  };
  finishReason?: string;
}

interface GeminiStreamChunk {
  candidates?: GeminiCandidate[];
  error?: {
    message?: string;
  };
}

/**
 * Streams text deltas from Google Gemini's `streamGenerateContent?alt=sse` endpoint.
 */
export async function streamGeminiChat(
  options: ProviderStreamOptions,
): Promise<AsyncGenerator<string>> {
  const {
    apiKey,
    model = DEFAULT_GEMINI_MODEL,
    systemPrompt,
    messages,
    signal,
    maxOutputTokens = DEFAULT_MAX_OUTPUT_TOKENS,
    fetchImpl = fetch,
    onActivity,
    onStreamEnd,
  } = options;

  const normalized = normalizeConversationMessages(messages);
  if (normalized.length === 0) {
    throw new AIProviderError({
      message: "At least one user message is required.",
      status: 400,
      code: "invalid_request",
      provider: "gemini",
    });
  }

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: normalized.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })),
      generationConfig: {
        maxOutputTokens,
      },
    }),
    signal,
  });

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw mapUpstreamHttpError("gemini", "Gemini", response.status);
  }

  if (!response.body) {
    throw new AIProviderError({
      message: "Gemini returned an empty response stream.",
      status: 502,
      code: "upstream_error",
      provider: "gemini",
    });
  }

  const body = response.body;

  async function* generate(): AsyncGenerator<string> {
    let lastFinishReason: string | undefined;

    try {
      for await (const event of iterateSseEvents(body, signal, onActivity)) {
        const payload = event.data.trim();
        if (!payload || payload === "[DONE]") {
          continue;
        }

        let parsed: GeminiStreamChunk;
        try {
          parsed = JSON.parse(payload) as GeminiStreamChunk;
        } catch {
          continue;
        }

        if (parsed.error) {
          throw new AIProviderError({
            message: "Gemini encountered an error while streaming the response.",
            status: 502,
            code: "upstream_error",
            provider: "gemini",
          });
        }

        const candidate = parsed.candidates?.[0];
        if (!candidate) continue;

        const parts = candidate.content?.parts;
        if (parts) {
          for (const part of parts) {
            if (part.thought) continue;
            if (typeof part.text === "string" && part.text.length > 0) {
              yield part.text;
            }
          }
        }

        if (
          typeof candidate.finishReason === "string" &&
          candidate.finishReason.length > 0
        ) {
          lastFinishReason = candidate.finishReason;
        }
      }
    } finally {
      onStreamEnd?.();
    }

    if (signal?.aborted) {
      const reason = signal.reason;
      if (reason instanceof Error) {
        throw reason;
      }
      throw new DOMException("The request was aborted.", "AbortError");
    }

    if (!lastFinishReason) {
      throw new AIProviderError({
        message:
          "Gemini ended the response before confirming completion. Please try again.",
        status: 502,
        code: "upstream_error",
        provider: "gemini",
      });
    }

    if (lastFinishReason === "MAX_TOKENS") {
      throw new AIProviderError({
        message:
          "The response reached Gemini's output limit and may be incomplete. You can retry or ask a more focused follow-up.",
        status: 200,
        code: "max_tokens",
        provider: "gemini",
      });
    }

    if (
      lastFinishReason &&
      lastFinishReason !== "STOP" &&
      lastFinishReason !== "FINISH_REASON_UNSPECIFIED"
    ) {
      throw new AIProviderError({
        message:
          "Gemini stopped generating before completing the response. Please try again.",
        status: 502,
        code: "upstream_error",
        provider: "gemini",
      });
    }
  }

  return generate();
}
