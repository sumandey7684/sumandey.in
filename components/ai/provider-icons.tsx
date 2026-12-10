"use client";

import { GeminiIcon } from "@/components/ui/model-picker";
import { cn } from "@/lib/utils";

interface GeminiBrandIconProps {
  className?: string;
}

/**
 * Official multicolor Gemini mark reused across the footer trigger and chat modal.
 */
export function GeminiBrandIcon({ className }: GeminiBrandIconProps) {
  return (
    <GeminiIcon
      aria-hidden="true"
      focusable="false"
      className={cn("size-4 shrink-0", className)}
    />
  );
}
