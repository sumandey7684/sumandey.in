import {
  DEFAULT_CLAUDE_MODEL,
  streamClaudeChat,
} from "@/lib/ai/providers/claude";
import {
  DEFAULT_GEMINI_MODEL,
  streamGeminiChat,
  type ProviderStreamOptions,
} from "@/lib/ai/providers/gemini";
import { DEFAULT_GROK_MODEL, streamGrokChat } from "@/lib/ai/providers/grok";
import {
  DEFAULT_OPENAI_MODEL,
  streamOpenAIChat,
} from "@/lib/ai/providers/openai";
import { getPortfolioSystemPrompt } from "@/lib/ai/prompt";
import {
  AIProviderError,
  createTextStreamResponse,
  createUpstreamSignal,
  DEFAULT_UPSTREAM_TIMEOUT_MS,
} from "@/lib/ai/sse";
import {
  AI_PROVIDERS,
  type AIProviderId,
  type ProviderMessage,
} from "@/lib/ai/types";

type ProviderAdapter = (
  options: ProviderStreamOptions,
) => Promise<AsyncGenerator<string>>;

const PROVIDER_ADAPTERS: Readonly<Record<AIProviderId, ProviderAdapter>> = {
  gemini: streamGeminiChat,
  openai: streamOpenAIChat,
  claude: streamClaudeChat,
  grok: streamGrokChat,
};

const MODEL_ENV_OVERRIDES: Readonly<Record<AIProviderId, string>> = {
  gemini: "GEMINI_MODEL",
  openai: "OPENAI_MODEL",
  claude: "ANTHROPIC_MODEL",
  grok: "XAI_MODEL",
};

export const DEFAULT_PROVIDER_MODELS: Readonly<Record<AIProviderId, string>> = {
  gemini: DEFAULT_GEMINI_MODEL,
  openai: DEFAULT_OPENAI_MODEL,
  claude: DEFAULT_CLAUDE_MODEL,
  grok: DEFAULT_GROK_MODEL,
};

export function resolveProviderModel(
  provider: AIProviderId,
  env: Record<string, string | undefined> = process.env,
): string {
  const override = env[MODEL_ENV_OVERRIDES[provider]]?.trim();
  return override && override.length > 0
    ? override
    : DEFAULT_PROVIDER_MODELS[provider];
}

export function resolveProviderApiKey(
  provider: AIProviderId,
  env: Record<string, string | undefined> = process.env,
): string {
  const config = AI_PROVIDERS[provider];
  const apiKey = env[config.envVar]?.trim();
  if (!apiKey) {
    throw new AIProviderError({
      message: `${config.label} is not configured on the server yet. Please try another provider.`,
      status: 503,
      code: "provider_unconfigured",
      provider,
    });
  }
  return apiKey;
}

export interface StreamPortfolioChatOptions {
  provider: AIProviderId;
  messages: readonly ProviderMessage[];
  requestSignal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

/**
 * Dispatches a normalized portfolio chat request to the selected provider adapter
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
    provider,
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
  const baseSignal = createUpstreamSignal(requestSignal, timeoutMs);
  const upstreamSignal = AbortSignal.any([
    baseSignal,
    cancelController.signal,
  ]);

  const adapter = PROVIDER_ADAPTERS[provider];

  try {
    const chunks = await adapter({
      apiKey,
      model,
      systemPrompt,
      messages,
      signal: upstreamSignal,
      fetchImpl,
    });

    const stream = createTextStreamResponse(chunks, () => {
      cancelController.abort();
    });

    return { stream, provider, model };
  } catch (error) {
    if (error instanceof AIProviderError) {
      throw error;
    }

    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AIProviderError({
        message: `${AI_PROVIDERS[provider].label} timed out while responding. Please try again.`,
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
        message: `${AI_PROVIDERS[provider].label} timed out while responding. Please try again.`,
        status: 504,
        code: "upstream_timeout",
        provider,
      });
    }

    throw error;
  }
}
