export const AI_PROVIDER_IDS = ["gemini", "openai", "claude", "grok"] as const;

export type AIProviderId = (typeof AI_PROVIDER_IDS)[number];

export type ChatRole = "user" | "assistant";

/**
 * Provider-independent message payload sent to any AI provider adapter.
 */
export interface ProviderMessage {
  role: ChatRole;
  content: string;
}

/**
 * Client-side conversation message stored in React memory for the current session.
 */
export interface ChatMessage extends ProviderMessage {
  id: string;
  provider?: AIProviderId;
  createdAt?: number;
}

/**
 * Shared request contract for the future multi-provider chat endpoint.
 */
export interface ChatRequest {
  provider: AIProviderId;
  messages: ProviderMessage[];
}

export type AIProviderEnvVar =
  | "GEMINI_API_KEY"
  | "OPENAI_API_KEY"
  | "ANTHROPIC_API_KEY"
  | "XAI_API_KEY";

/**
 * Metadata describing a supported AI provider.
 */
export interface AIProviderConfig {
  id: AIProviderId;
  label: string;
  envVar: AIProviderEnvVar;
}

export const AI_PROVIDERS: Readonly<Record<AIProviderId, AIProviderConfig>> = {
  gemini: {
    id: "gemini",
    label: "Gemini",
    envVar: "GEMINI_API_KEY",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    envVar: "OPENAI_API_KEY",
  },
  claude: {
    id: "claude",
    label: "Claude",
    envVar: "ANTHROPIC_API_KEY",
  },
  grok: {
    id: "grok",
    label: "Grok",
    envVar: "XAI_API_KEY",
  },
};
