import {
  AIProviderError,
  DEFAULT_MAX_OUTPUT_TOKENS,
  iterateSseEvents,
  mapUpstreamHttpError,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import type { ProviderMessage } from "@/lib/ai/types";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";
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
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiStreamChunk {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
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
    for await (const event of iterateSseEvents(body, signal)) {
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

      const parts = parsed.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.thought) continue;
        if (typeof part.text === "string" && part.text.length > 0) {
          yield part.text;
        }
      }
    }
  }

  return generate();
}
