import {
  AIProviderError,
  DEFAULT_MAX_OUTPUT_TOKENS,
  iterateSseEvents,
  mapUpstreamHttpError,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import type { ProviderStreamOptions } from "@/lib/ai/providers/gemini";

export const DEFAULT_OPENAI_MODEL = "gpt-6.1-terra";
const OPENAI_CHAT_COMPLETIONS_URL =
  "https://api.openai.com/v1/chat/completions";

interface OpenAIStreamChunk {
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
 * Streams text deltas from OpenAI's `/v1/chat/completions` SSE endpoint.
 */
export async function streamOpenAIChat(
  options: ProviderStreamOptions,
): Promise<AsyncGenerator<string>> {
  const {
    apiKey,
    model = DEFAULT_OPENAI_MODEL,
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
      provider: "openai",
    });
  }

  const response = await fetchImpl(OPENAI_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_completion_tokens: maxOutputTokens,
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
    throw mapUpstreamHttpError("openai", "OpenAI", response.status);
  }

  if (!response.body) {
    throw new AIProviderError({
      message: "OpenAI returned an empty response stream.",
      status: 502,
      code: "upstream_error",
      provider: "openai",
    });
  }

  const body = response.body;

  async function* generate(): AsyncGenerator<string> {
    for await (const event of iterateSseEvents(body, signal)) {
      const payload = event.data.trim();
      if (!payload) continue;
      if (payload === "[DONE]") break;

      let parsed: OpenAIStreamChunk;
      try {
        parsed = JSON.parse(payload) as OpenAIStreamChunk;
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new AIProviderError({
          message: "OpenAI encountered an error while streaming the response.",
          status: 502,
          code: "upstream_error",
          provider: "openai",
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
