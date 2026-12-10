import {
  DEFAULT_GEMINI_MODEL,
  streamGeminiChat,
} from "@/lib/ai/providers/gemini";
import { getPortfolioSystemPrompt } from "@/lib/ai/prompt";
import {
  AIProviderError,
  createTextStreamResponse,
  createUpstreamTimeout,
  DEFAULT_UPSTREAM_TIMEOUT_MS,
} from "@/lib/ai/sse";
import {
  AI_PROVIDERS,
  type AIProviderId,
  type ProviderMessage,
} from "@/lib/ai/types";

export const DEFAULT_PROVIDER_MODELS: Readonly<Record<AIProviderId, string>> = {
  gemini: DEFAULT_GEMINI_MODEL,
};

export function resolveProviderModel(
  provider: AIProviderId = "gemini",
  env: Record<string, string | undefined> = process.env,
): string {
  const override = env.GEMINI_MODEL?.trim();
  return override && override.length > 0
    ? override
    : DEFAULT_PROVIDER_MODELS[provider];
}

export function resolveProviderApiKey(
  provider: AIProviderId = "gemini",
  env: Record<string, string | undefined> = process.env,
): string {
  const config = AI_PROVIDERS[provider];
  const apiKey = env[config.envVar]?.trim();
  if (!apiKey) {
    throw new AIProviderError({
      message: `${config.label} is not configured on the server yet.`,
      status: 503,
      code: "provider_unconfigured",
      provider,
    });
  }
  return apiKey;
}

export interface StreamPortfolioChatOptions {
  provider?: AIProviderId;
  messages: readonly ProviderMessage[];
  requestSignal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

/**
 * Dispatches a normalized portfolio chat request to the Gemini adapter
 * and returns a UTF-8 streaming body with upstream timeout and disconnect cancellation.
 */
export async function streamPortfolioChat(
  options: StreamPortfolioChatOptions,
): Promise<{
  stream: ReadableStream<Uint8Array>;
  provider: AIProviderId;
  model: string;
}> {
  const {
    provider = "gemini",
    messages,
    requestSignal,
    timeoutMs = DEFAULT_UPSTREAM_TIMEOUT_MS,
    fetchImpl = fetch,
    env = process.env,
  } = options;

  const apiKey = resolveProviderApiKey(provider, env);
  const model = resolveProviderModel(provider, env);
  const systemPrompt = getPortfolioSystemPrompt();

  const cancelController = new AbortController();
  const upstreamTimeout = createUpstreamTimeout(timeoutMs);
  const baseSignal = requestSignal
    ? AbortSignal.any([requestSignal, upstreamTimeout.signal])
    : upstreamTimeout.signal;
  const upstreamSignal = AbortSignal.any([
    baseSignal,
    cancelController.signal,
  ]);

  try {
    const chunks = await streamGeminiChat({
      apiKey,
      model,
      systemPrompt,
      messages,
      signal: upstreamSignal,
      fetchImpl,
      onActivity: upstreamTimeout.touch,
      onStreamEnd: upstreamTimeout.cleanup,
    });

    const stream = createTextStreamResponse(chunks, () => {
      upstreamTimeout.cleanup();
      cancelController.abort();
    });

    return { stream, provider, model };
  } catch (error) {
    upstreamTimeout.cleanup();

    if (error instanceof AIProviderError) {
      throw error;
    }

    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AIProviderError({
        message: "Gemini timed out while responding. Please try again.",
        status: 504,
        code: "upstream_timeout",
        provider,
      });
    }

    if (
      error instanceof Error &&
      error.name === "AbortError" &&
      !requestSignal?.aborted
    ) {
      throw new AIProviderError({
        message: "Gemini timed out while responding. Please try again.",
        status: 504,
        code: "upstream_timeout",
        provider,
      });
    }

    throw error;
  }
}
