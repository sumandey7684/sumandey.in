import {
  AI_PROVIDER_IDS,
  type AIProviderId,
  type ChatRequest,
  type ProviderMessage,
} from "@/lib/ai/types";

export const MAX_MESSAGES_PER_REQUEST = 30;
export const MAX_MESSAGE_LENGTH = 4_000;
export const MAX_TOTAL_CHARACTERS = 24_000;

export type ValidationResult =
  | { ok: true; data: ChatRequest }
  | { ok: false; error: string };

const PROVIDER_SET = new Set<string>(AI_PROVIDER_IDS);

export function isAIProviderId(value: unknown): value is AIProviderId {
  return typeof value === "string" && PROVIDER_SET.has(value);
}

/**
 * Validates and sanitizes an incoming portfolio chat request payload.
 */
export function validateChatRequest(body: unknown): ValidationResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;

  let provider: AIProviderId = "gemini";
  if (record.provider !== undefined) {
    if (!isAIProviderId(record.provider)) {
      return {
        ok: false,
        error: `Invalid provider. Expected: ${AI_PROVIDER_IDS.join(", ")}.`,
      };
    }
    provider = record.provider;
  }

  if (!Array.isArray(record.messages) || record.messages.length === 0) {
    return { ok: false, error: "Messages must be a non-empty array." };
  }

  if (record.messages.length > MAX_MESSAGES_PER_REQUEST) {
    return {
      ok: false,
      error: `Conversation exceeds the maximum of ${MAX_MESSAGES_PER_REQUEST} messages per request.`,
    };
  }

  const sanitizedMessages: ProviderMessage[] = [];
  let totalChars = 0;

  for (let i = 0; i < record.messages.length; i += 1) {
    const item = record.messages[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, error: `Message at index ${i} must be an object.` };
    }

    const entry = item as Record<string, unknown>;
    if (entry.role !== "user" && entry.role !== "assistant") {
      return {
        ok: false,
        error: `Message at index ${i} must have role "user" or "assistant".`,
      };
    }

    if (typeof entry.content !== "string") {
      return {
        ok: false,
        error: `Message at index ${i} must have string content.`,
      };
    }

    const content = entry.content.trim();
    if (content.length === 0) {
      return {
        ok: false,
        error: `Message at index ${i} cannot be empty.`,
      };
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      return {
        ok: false,
        error: `Message at index ${i} exceeds the ${MAX_MESSAGE_LENGTH}-character limit.`,
      };
    }

    totalChars += content.length;
    if (totalChars > MAX_TOTAL_CHARACTERS) {
      return {
        ok: false,
        error: `Total conversation size exceeds the ${MAX_TOTAL_CHARACTERS}-character limit.`,
      };
    }

    sanitizedMessages.push({ role: entry.role, content });
  }

  const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
  if (lastMessage.role !== "user") {
    return {
      ok: false,
      error: 'The final message in the conversation must have role "user".',
    };
  }

  return {
    ok: true,
    data: {
      provider,
      messages: sanitizedMessages,
    },
  };
}
