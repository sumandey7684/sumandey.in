"use client";

import type {
  ProjectDeploymentStatus,
  ProjectHeroVisual,
} from "@/config/types";
import { cn } from "@/lib/utils";
import { ImageOff, Layers } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

interface ProjectHeroVisualProps {
  heroVisual?: ProjectHeroVisual;
  deploymentStatus?: ProjectDeploymentStatus;
  projectTitle: string;
}

function MissingVisualFrame({
  label,
  alt,
  assetPath,
  icon = "image",
}: {
  label: string;
  alt: string;
  assetPath?: string;
  icon?: "image" | "diagram";
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-lg bg-muted/30 px-6 text-center ring-1 ring-inset ring-border"
    >
      <div className="inline-flex size-9 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-inset ring-border">
        {icon === "diagram" ? (
          <Layers aria-hidden className="size-4 stroke-[1.5]" />
        ) : (
          <ImageOff aria-hidden className="size-4 stroke-[1.5]" />
        )}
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
  deploymentStatus,
  projectTitle,
}: ProjectHeroVisualProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // Unknown deployment status: do not assume screenshot or architecture role.
  if (!deploymentStatus) {
    return (
      <figure className="space-y-2">
        <MissingVisualFrame
          label="Hero visual pending"
          alt={`${projectTitle} deployment status is not yet verified`}
          icon="image"
        />
      </figure>
    );
  }

  // Deployed projects must only show a homepage screenshot at the top.
  if (deploymentStatus === "deployed") {
    const isValidScreenshot =
      heroVisual?.kind === "screenshot" &&
      !heroVisual.isPlaceholder &&
      Boolean(heroVisual.src) &&
      failedSrc !== heroVisual.src;

    if (!isValidScreenshot) {
      const alt =
        heroVisual?.kind === "screenshot"
          ? heroVisual.alt
          : `${projectTitle} homepage screenshot placeholder`;
      const assetPath =
        heroVisual?.kind === "screenshot" ? heroVisual.src : undefined;

      return (
        <figure className="space-y-2">
          <MissingVisualFrame
            label="Homepage screenshot pending"
            alt={alt}
            assetPath={assetPath}
            icon="image"
          />
        </figure>
      );
    }

    return (
      <figure className="space-y-2">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted/30 ring-1 ring-inset ring-border">
          <Image
            src={heroVisual.src}
            alt={heroVisual.alt}
            fill
            sizes="(min-width: 768px) 640px, 100vw"
            onError={() => setFailedSrc(heroVisual.src)}
            className="object-cover object-top"
            priority
          />
        </div>
        {heroVisual.caption ? (
          <figcaption className="text-xs leading-relaxed text-muted-foreground">
            {heroVisual.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  // Not-deployed projects show the architecture diagram at the top.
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
          icon="diagram"
        />
      </figure>
    );
  }

  return (
    <figure className="space-y-2">
      <div
        className={cn(
          "relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted/30 p-2 ring-1 ring-inset ring-border sm:p-3",
        )}
      >
        <Image
          src={heroVisual.src}
          alt={heroVisual.alt}
          fill
          sizes="(min-width: 768px) 640px, 100vw"
          onError={() => setFailedSrc(heroVisual.src)}
          className="object-contain p-2 sm:p-3"
          priority
        />
      </div>
      {heroVisual.caption ? (
        <figcaption className="text-xs leading-relaxed text-muted-foreground">
          {heroVisual.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
