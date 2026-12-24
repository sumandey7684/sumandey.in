"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import styles from "./year-wrap-button.module.css";
import {
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";

interface YearWrapButtonProps {
  imageAlt: string;
  imageHeight: number;
  imageScale?: number;
  imageFrameInset?: number;
  glassFrame?: boolean;
  imageSrc: string;
  imageWidth: number;
}

export function YearWrapButton({
  imageAlt,
  imageHeight,
  imageScale,
  imageFrameInset,
  glassFrame,
  imageSrc,
  imageWidth,
}: YearWrapButtonProps) {
  const [open, setOpen] = useState(false);
  const hasInsetFrame = imageScale !== undefined && imageFrameInset !== undefined;
  const hasGlassFrame = hasInsetFrame || glassFrame === true;
  const scale = imageScale ?? 1;
  const inset = imageFrameInset ?? 0;
  const imageStyle: CSSProperties | undefined =
    imageScale !== undefined && !hasInsetFrame
      ? {
          width: `${imageWidth * scale}px`,
          height: "auto",
          maxWidth: `calc((100vw - 1rem) * ${scale})`,
          maxHeight: `calc((100vh - 1rem) * ${scale})`,
        }
      : undefined;
  const frameStyle: CSSProperties | undefined = hasInsetFrame
    ? {
        height: `min(${imageHeight * scale + inset * 2}px, calc((100dvh - 1rem) * ${scale} + ${inset * 2}px))`,
        aspectRatio: "9 / 16",
      }
    : undefined;
  const dialogId = `year-wrap-dialog-${useId()}`;
  const titleId = `${dialogId}-title`;

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-controls={dialogId}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex h-6 shrink-0 items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 text-[11px] font-medium leading-none text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:bg-primary/15 dark:hover:bg-primary/20"
      >
        Year Wrap 2026
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className={`${styles.backdrop} fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-[2px]`}
          onClick={handleBackdropClick}
        >
          <div
            id={dialogId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={
              hasGlassFrame
                ? hasInsetFrame
                  ? `${styles.glassDialog} ${styles.portraitDialog} relative rounded-xl bg-background/75 p-[19px] shadow-2xl backdrop-blur-[6px]`
                  : `${styles.glassDialog} relative rounded-xl bg-background/75 p-2 shadow-2xl backdrop-blur-[6px]`
                : "relative max-h-[calc(100vh-0.5rem)] max-w-[calc(100vw-0.5rem)] overflow-auto rounded-xl border border-border/70 bg-background/95 p-2 shadow-2xl"
            }
            style={frameStyle}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="sr-only">
              {imageAlt}
            </h2>
            <button
              type="button"
              aria-label="Close year wrap"
              onClick={() => setOpen(false)}
              className={`${styles.closeButton} absolute right-3 top-3 z-10 inline-flex size-7 items-center justify-center rounded-full bg-background/85 text-lg leading-none text-foreground shadow-sm ring-1 ring-border/70 transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
            >
              <span aria-hidden="true">×</span>
            </button>
            <Image
              src={imageSrc}
              alt={imageAlt}
              width={imageWidth}
              height={imageHeight}
              sizes={
                hasInsetFrame
                  ? "(max-width: 640px) 78vw, 50vw"
                  : "(max-width: 640px) calc(100vw - 1rem), 1000px"
              }
              style={imageStyle}
              className={
                hasInsetFrame
                  ? "h-full w-full rounded-lg object-contain"
                  : `${styles.naturalImage} rounded-lg`
              }
            />
          </div>
        </div>,
            document.body,
          )
        : null}
    </>
  );
}
