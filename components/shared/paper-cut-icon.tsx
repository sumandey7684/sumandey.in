import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PaperCutIcon({
  children,
  className,
  size = 28,
  accent = "var(--chart-1)",
  tilt = 0,
  silhouette,
}: {
  children: ReactNode;
  className?: string;
  size?: number;
  accent?: string;
  tilt?: number;
  silhouette: string;
}) {
  const style = {
    "--cutout-accent": accent,
  } as CSSProperties;

  return (
    <span className={cn("inline-flex", className)} style={style}>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        className="overflow-visible"
      >
        <g transform={`rotate(${tilt} 32 32)`}>
          <path
            d={silhouette}
            fill="color-mix(in oklab, var(--muted) 78%, white 22%)"
            stroke="color-mix(in oklab, var(--foreground) 14%, transparent)"
            strokeWidth="1.4"
            paintOrder="stroke fill"
          />
          <path
            d={silhouette}
            fill="none"
            stroke="color-mix(in oklab, white 46%, transparent)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(0.6 0.6)"
            opacity="0.55"
          />
          <path
            d={silhouette}
            fill="none"
            stroke="color-mix(in oklab, black 18%, transparent)"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(-0.6 -0.4)"
            opacity="0.45"
          />
          <g
            fill="none"
            stroke="color-mix(in oklab, var(--foreground) 72%, var(--muted-foreground) 28%)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {children}
          </g>
        </g>
      </svg>
    </span>
  );
}
