"use client";

import { GrokIcon } from "@/components/ui/ask-ai";
import {
  ClaudeIcon,
  GeminiIcon,
  OpenAIIcon,
} from "@/components/ui/model-picker";
import type { AIProviderId } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

export interface AIProviderDisplayMeta {
  id: AIProviderId;
  label: string;
  shortLabel: string;
  vendor: string;
}

export const AI_PROVIDER_LIST: readonly AIProviderDisplayMeta[] = [
  {
    id: "gemini",
    label: "Gemini",
    shortLabel: "Gemini",
    vendor: "Google",
  },
  {
    id: "openai",
    label: "OpenAI",
    shortLabel: "OpenAI",
    vendor: "OpenAI",
  },
  {
    id: "claude",
    label: "Claude",
    shortLabel: "Claude",
    vendor: "Anthropic",
  },
  {
    id: "grok",
    label: "Grok",
    shortLabel: "Grok",
    vendor: "xAI",
  },
] as const;

export const AI_PROVIDER_META: Readonly<
  Record<AIProviderId, AIProviderDisplayMeta>
> = {
  gemini: AI_PROVIDER_LIST[0],
  openai: AI_PROVIDER_LIST[1],
  claude: AI_PROVIDER_LIST[2],
  grok: AI_PROVIDER_LIST[3],
};

interface AIProviderIconProps {
  provider: AIProviderId;
  className?: string;
}

export function AIProviderIcon({ provider, className }: AIProviderIconProps) {
  const iconClass = cn("size-4 shrink-0", className);

  switch (provider) {
    case "gemini":
      return <GeminiIcon aria-hidden="true" focusable="false" className={iconClass} />;
    case "openai":
      return <OpenAIIcon aria-hidden="true" focusable="false" className={iconClass} />;
    case "claude":
      return <ClaudeIcon aria-hidden="true" focusable="false" className={iconClass} />;
    case "grok":
      return <GrokIcon aria-hidden="true" focusable="false" className={iconClass} />;
  }
}
