import {
  AIProviderError,
  DEFAULT_MAX_OUTPUT_TOKENS,
  iterateSseEvents,
  mapUpstreamHttpError,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import type { ProviderStreamOptions } from "@/lib/ai/providers/gemini";

export const DEFAULT_CLAUDE_MODEL = "claude-haiku-5-5";
export const ANTHROPIC_API_VERSION = "2026-10-21";
const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";

interface ClaudeStreamEvent {
  type?: string;
  delta?: {
    type?: string;
    text?: string;
  };
  error?: {
    type?: string;
    message?: string;
  };
}

/**
 * Streams text deltas from Anthropic Claude's `/v1/messages` SSE endpoint.
 */
export async function streamClaudeChat(
  options: ProviderStreamOptions,
): Promise<AsyncGenerator<string>> {
  const {
    apiKey,
    model = DEFAULT_CLAUDE_MODEL,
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
      provider: "claude",
    });
  }

  const response = await fetchImpl(ANTHROPIC_MESSAGES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "anthropic-version": ANTHROPIC_API_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxOutputTokens,
      system: systemPrompt,
      stream: true,
      messages: normalized.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    }),
    signal,
  });

  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw mapUpstreamHttpError("claude", "Claude", response.status);
  }

  if (!response.body) {
    throw new AIProviderError({
      message: "Claude returned an empty response stream.",
      status: 502,
      code: "upstream_error",
      provider: "claude",
    });
  }

  const body = response.body;

  async function* generate(): AsyncGenerator<string> {
    for await (const event of iterateSseEvents(body, signal)) {
      const payload = event.data.trim();
      if (!payload) continue;

      let parsed: ClaudeStreamEvent;
      try {
        parsed = JSON.parse(payload) as ClaudeStreamEvent;
      } catch {
        continue;
      }

      if (event.event === "error" || parsed.type === "error") {
        const isOverloaded = parsed.error?.type === "overloaded_error";
        throw new AIProviderError({
          message: isOverloaded
            ? "Claude is temporarily overloaded. Please try again or switch providers."
            : "Claude encountered an error while streaming the response.",
          status: isOverloaded ? 503 : 502,
          code: "upstream_error",
          provider: "claude",
        });
      }

      if (
        parsed.type === "content_block_delta" &&
        parsed.delta?.type === "text_delta" &&
        typeof parsed.delta.text === "string" &&
        parsed.delta.text.length > 0
      ) {
        yield parsed.delta.text;
      }
    }
  }

  return generate();
}
