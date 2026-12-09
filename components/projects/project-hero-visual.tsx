"use client";

import { ArchitectureDiagramViewer } from "@/components/projects/architecture-diagram-viewer";
import type { ProjectHeroVisual } from "@/config/types";
import { Layers, Maximize2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

interface ProjectHeroVisualProps {
  heroVisual?: ProjectHeroVisual;
  projectTitle: string;
}

function MissingVisualFrame({
  label,
  alt,
  assetPath,
}: {
  label: string;
  alt: string;
  assetPath?: string;
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-lg bg-muted/30 px-6 text-center ring-1 ring-inset ring-border"
    >
      <div className="inline-flex size-9 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-inset ring-border">
        <Layers aria-hidden className="size-4 stroke-[1.5]" />
      </div>
      <div className="max-w-md space-y-1">
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{alt}</p>
        {assetPath ? (
          <p className="break-all pt-0.5 font-mono text-[11px] text-muted-foreground/80">
            {assetPath}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectHeroVisualFrame({
  heroVisual,
  projectTitle,
}: ProjectHeroVisualProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const isValidArchitecture =
    heroVisual?.kind === "architecture" &&
    !heroVisual.isPlaceholder &&
    Boolean(heroVisual.src) &&
    failedSrc !== heroVisual.src;

  if (!isValidArchitecture) {
    const alt =
      heroVisual?.kind === "architecture"
        ? heroVisual.alt
        : `${projectTitle} architecture diagram placeholder`;
    const assetPath =
      heroVisual?.kind === "architecture" ? heroVisual.src : undefined;

    return (
      <figure className="space-y-2">
        <MissingVisualFrame
          label="Architecture diagram pending"
          alt={alt}
          assetPath={assetPath}
        />
      </figure>
    );
  }

  return (
    <>
      <figure className="space-y-2">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setViewerOpen(true)}
          aria-label={`Open interactive architecture viewer for ${projectTitle}`}
          aria-haspopup="dialog"
          aria-expanded={viewerOpen}
          className="micro-transition group relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-lg bg-white p-2 text-left ring-1 ring-inset ring-border hover:ring-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:bg-neutral-100 sm:p-3"
        >
          <Image
            src={heroVisual.src}
            alt={heroVisual.alt}
            fill
            sizes="(min-width: 768px) 1280px, 100vw"
            onError={() => setFailedSrc(heroVisual.src)}
            className="object-contain p-1 sm:p-2"
            priority
          />
          <span
            aria-hidden
            className="micro-transition pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-md bg-background/95 px-2 py-1 text-[11px] font-medium text-foreground shadow-xs ring-1 ring-inset ring-border group-hover:bg-background"
          >
            <Maximize2 className="size-3 stroke-[1.5]" />
            <span>Expand</span>
          </span>
        </button>
        {heroVisual.caption ? (
          <figcaption className="text-xs leading-relaxed text-muted-foreground">
            {heroVisual.caption}
          </figcaption>
        ) : null}
      </figure>

      <ArchitectureDiagramViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        src={heroVisual.src}
        alt={heroVisual.alt}
        title={projectTitle}
        caption={heroVisual.caption}
        returnFocusRef={triggerRef}
      />
    </>
  );
}
