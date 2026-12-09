"use client";

import type {
  ProjectArchitectureDiagram,
  ProjectDeploymentStatus,
} from "@/config/types";
import { Layers } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

interface ProjectArchitectureOverviewProps {
  deploymentStatus?: ProjectDeploymentStatus;
  architectureDiagram?: ProjectArchitectureDiagram;
  architectureExplanation?: string;
  projectTitle: string;
}

export function ProjectArchitectureOverview({
  deploymentStatus,
  architectureDiagram,
  architectureExplanation,
  projectTitle,
}: ProjectArchitectureOverviewProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const explanation = architectureExplanation?.trim() || "";
  // Not-deployed projects already show the architecture diagram in the hero.
  const showDiagram =
    deploymentStatus !== "not-deployed" && Boolean(architectureDiagram);

  if (!showDiagram && !explanation) {
    return null;
  }

  const canRenderImage =
    showDiagram &&
    architectureDiagram &&
    !architectureDiagram.isPlaceholder &&
    Boolean(architectureDiagram.src) &&
    failedSrc !== architectureDiagram.src;

  return (
    <section
      aria-label="Architecture overview"
      className="space-y-4 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium tracking-tight text-foreground">
        Architecture overview
      </h3>

      {explanation ? (
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          {explanation}
        </p>
      ) : null}

      {showDiagram && architectureDiagram ? (
        canRenderImage ? (
          <figure className="space-y-2">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-white p-2 ring-1 ring-inset ring-border sm:p-3">
              <Image
                src={architectureDiagram.src}
                alt={architectureDiagram.alt}
                fill
                sizes="(min-width: 768px) 640px, 100vw"
                onError={() => setFailedSrc(architectureDiagram.src)}
                className="object-contain p-1 sm:p-2"
              />
            </div>
            {architectureDiagram.caption ? (
              <figcaption className="text-xs leading-relaxed text-muted-foreground">
                {architectureDiagram.caption}
              </figcaption>
            ) : null}
          </figure>
        ) : (
          <div
            role="img"
            aria-label={architectureDiagram.alt || `${projectTitle} architecture diagram`}
            className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-lg bg-muted/30 px-6 text-center ring-1 ring-inset ring-border"
          >
            <div className="inline-flex size-9 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-inset ring-border">
              <Layers aria-hidden className="size-4 stroke-[1.5]" />
            </div>
            <p className="text-xs font-medium text-foreground">
              Architecture diagram pending
            </p>
            <p className="text-xs text-muted-foreground">
              {architectureDiagram.alt}
            </p>
          </div>
        )
      ) : null}
    </section>
  );
}
