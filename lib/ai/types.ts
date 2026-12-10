export const AI_PROVIDER_IDS = ["gemini"] as const;

export type AIProviderId = (typeof AI_PROVIDER_IDS)[number];

export type ChatRole = "user" | "assistant";

/**
 * Provider-independent message payload sent to the Gemini adapter.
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
  createdAt?: number;
}

/**
 * Shared request contract for `/api/portfolio-chat`.
 */
export interface ChatRequest {
  provider: AIProviderId;
  messages: ProviderMessage[];
}

export type AIProviderEnvVar = "GEMINI_API_KEY";

/**
 * Metadata describing the supported AI provider.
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
};
