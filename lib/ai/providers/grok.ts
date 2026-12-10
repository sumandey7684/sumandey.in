import {
  AIProviderError,
  DEFAULT_MAX_OUTPUT_TOKENS,
  iterateSseEvents,
  mapUpstreamHttpError,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import type { ProviderStreamOptions } from "@/lib/ai/providers/gemini";

export const DEFAULT_GROK_MODEL = "grok-4.3";
const XAI_CHAT_COMPLETIONS_URL = "https://api.x.ai/v1/chat/completions";

interface GrokStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

/**
 * Streams text deltas from xAI Grok's OpenAI-compatible `/v1/chat/completions` SSE endpoint.
 */
export async function streamGrokChat(
  options: ProviderStreamOptions,
): Promise<AsyncGenerator<string>> {
  const {
    apiKey,
    model = DEFAULT_GROK_MODEL,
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
      provider: "grok",
    });
  }

  const response = await fetchImpl(XAI_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxOutputTokens,
      messages: [
        { role: "system", content: systemPrompt },
        ...normalized.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      ],
    }),
    signal,
  });

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw mapUpstreamHttpError("grok", "Grok", response.status);
  }

  if (!response.body) {
    throw new AIProviderError({
      message: "Grok returned an empty response stream.",
      status: 502,
      code: "upstream_error",
      provider: "grok",
    });
  }

  const body = response.body;

  async function* generate(): AsyncGenerator<string> {
    for await (const event of iterateSseEvents(body, signal)) {
      const payload = event.data.trim();
      if (!payload) continue;
      if (payload === "[DONE]") break;

      let parsed: GrokStreamChunk;
      try {
        parsed = JSON.parse(payload) as GrokStreamChunk;
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new AIProviderError({
          message: "Grok encountered an error while streaming the response.",
          status: 502,
          code: "upstream_error",
          provider: "grok",
        });
      }

      const delta = parsed.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) {
        yield delta;
      }
    }
  }

  return generate();
}
