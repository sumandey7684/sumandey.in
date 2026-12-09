"use client";

import { cn } from "@/lib/utils";
import {
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

interface ArchitectureDiagramViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string;
  alt: string;
  title: string;
  caption?: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const DEFAULT_SCALE = 1;
const ZOOM_STEP = 1.25;
const KEYBOARD_PAN_STEP = 48;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ArchitectureDiagramViewerBody({
  src,
  alt,
  title,
  caption,
  returnFocusRef,
}: Omit<ArchitectureDiagramViewerProps, "open" | "onOpenChange">) {
  const [stageNode, setStageNode] = useState<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const [stageSize, setStageSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<Size>({
    width: 1920,
    height: 1200,
  });
  const [scale, setScale] = useState<number>(DEFAULT_SCALE);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [animateTransform, setAnimateTransform] = useState<boolean>(false);

  const scaleRef = useRef<number>(DEFAULT_SCALE);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const stageSizeRef = useRef<Size>({ width: 0, height: 0 });
  const baseSizeRef = useRef<Size>({ width: 0, height: 0 });

  const pointersRef = useRef<Map<number, Point>>(new Map());
  const pinchStartRef = useRef<{
    distance: number;
    midpoint: Point;
    scale: number;
    offset: Point;
  } | null>(null);
  const dragLastPointRef = useRef<Point | null>(null);

  const setStageRef = useCallback((node: HTMLDivElement | null) => {
    stageRef.current = node;
    setStageNode(node);
  }, []);

  const stagePadding = stageSize.width > 0 && stageSize.width < 640 ? 16 : 36;
  const availWidth = Math.max(1, stageSize.width - stagePadding * 2);
  const availHeight = Math.max(1, stageSize.height - stagePadding * 2);
  const fitRatio =
    stageSize.width > 0 && stageSize.height > 0
      ? Math.min(availWidth / naturalSize.width, availHeight / naturalSize.height)
      : 0;
  const baseWidth = Math.max(1, Math.round(naturalSize.width * fitRatio));
  const baseHeight = Math.max(1, Math.round(naturalSize.height * fitRatio));

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  useEffect(() => {
    stageSizeRef.current = stageSize;
    baseSizeRef.current = { width: baseWidth, height: baseHeight };
  }, [stageSize, baseWidth, baseHeight]);

  const clampOffset = useCallback((nextOffset: Point, nextScale: number): Point => {
    const stage = stageSizeRef.current;
    const base = baseSizeRef.current;
    if (stage.width <= 0 || stage.height <= 0) {
      return { x: 0, y: 0 };
    }
    const renderedW = base.width * nextScale;
    const renderedH = base.height * nextScale;
    const maxOffsetX = Math.max(
      stage.width * 0.25,
      (renderedW - stage.width) / 2 + stage.width * 0.25,
    );
    const maxOffsetY = Math.max(
      stage.height * 0.25,
      (renderedH - stage.height) / 2 + stage.height * 0.25,
    );
    return {
      x: clamp(nextOffset.x, -maxOffsetX, maxOffsetX),
      y: clamp(nextOffset.y, -maxOffsetY, maxOffsetY),
    };
  }, []);

  useEffect(() => {
    if (!stageNode) return;

    const updateSize = () => {
      const rect = stageNode.getBoundingClientRect();
      setStageSize({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stageNode);
    return () => observer.disconnect();
  }, [stageNode]);

  const applyZoomAtPoint = useCallback(
    (
      targetScale: number,
      anchorClient?: Point,
      shouldAnimate = false,
    ) => {
      const clampedScale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
      const prevScale = scaleRef.current;
      const prevOffset = offsetRef.current;

      if (Math.abs(clampedScale - prevScale) < 0.0001) {
        return;
      }

      let nextOffset = prevOffset;
      const stage = stageRef.current;

      if (anchorClient && stage) {
        const rect = stage.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const relX = anchorClient.x - centerX;
        const relY = anchorClient.y - centerY;
        const ratio = clampedScale / prevScale;
        nextOffset = {
          x: relX - (relX - prevOffset.x) * ratio,
          y: relY - (relY - prevOffset.y) * ratio,
        };
      } else {
        const ratio = clampedScale / prevScale;
        nextOffset = {
          x: prevOffset.x * ratio,
          y: prevOffset.y * ratio,
        };
      }

      const clamped = clampOffset(nextOffset, clampedScale);
      scaleRef.current = clampedScale;
      offsetRef.current = clamped;
      setAnimateTransform(shouldAnimate);
      setScale(clampedScale);
      setOffset(clamped);
    },
    [clampOffset],
  );

  const handleZoomIn = useCallback(() => {
    applyZoomAtPoint(scaleRef.current * ZOOM_STEP, undefined, true);
  }, [applyZoomAtPoint]);

  const handleZoomOut = useCallback(() => {
    applyZoomAtPoint(scaleRef.current / ZOOM_STEP, undefined, true);
  }, [applyZoomAtPoint]);

  const handleFitToViewport = useCallback(() => {
    scaleRef.current = DEFAULT_SCALE;
    offsetRef.current = { x: 0, y: 0 };
    setAnimateTransform(true);
    setScale(DEFAULT_SCALE);
    setOffset({ x: 0, y: 0 });
  }, []);

  const handleResetZoom = useCallback(() => {
    scaleRef.current = DEFAULT_SCALE;
    offsetRef.current = { x: 0, y: 0 };
    setAnimateTransform(true);
    setScale(DEFAULT_SCALE);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!stageNode) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();

      const sensitivity = event.ctrlKey ? 0.008 : 0.0018;
      const clampedDelta = clamp(event.deltaY, -160, 160);
      const factor = Math.exp(-clampedDelta * sensitivity);
      applyZoomAtPoint(
        scaleRef.current * factor,
        { x: event.clientX, y: event.clientY },
        false,
      );
    };

    stageNode.addEventListener("wheel", onWheel, { passive: false });
    return () => stageNode.removeEventListener("wheel", onWheel);
  }, [stageNode, applyZoomAtPoint]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      event.stopPropagation();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore when pointer capture is unavailable (e.g., synthetic or ended pointers)
      }

      const point: Point = { x: event.clientX, y: event.clientY };
      pointersRef.current.set(event.pointerId, point);
      setAnimateTransform(false);

      if (pointersRef.current.size === 1) {
        dragLastPointRef.current = point;
        pinchStartRef.current = null;
        setIsDragging(true);
      } else if (pointersRef.current.size === 2) {
        const [p1, p2] = Array.from(pointersRef.current.values());
        const distance = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        pinchStartRef.current = {
          distance: Math.max(1, distance),
          midpoint: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
          scale: scaleRef.current,
          offset: offsetRef.current,
        };
        dragLastPointRef.current = null;
        setIsDragging(true);
      }
    },
    [],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(event.pointerId)) return;
      event.stopPropagation();

      const point: Point = { x: event.clientX, y: event.clientY };
      pointersRef.current.set(event.pointerId, point);

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        const [p1, p2] = Array.from(pointersRef.current.values());
        const currentDistance = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const currentMidpoint: Point = {
          x: (p1.x + p2.x) / 2,
          y: (p1.y + p2.y) / 2,
        };

        const start = pinchStartRef.current;
        const nextScale = clamp(
          start.scale * (currentDistance / start.distance),
          MIN_SCALE,
          MAX_SCALE,
        );

        const stage = stageRef.current;
        if (stage) {
          const rect = stage.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;

          const startRelX = start.midpoint.x - centerX;
          const startRelY = start.midpoint.y - centerY;
          const currRelX = currentMidpoint.x - centerX;
          const currRelY = currentMidpoint.y - centerY;
          const ratio = nextScale / start.scale;

          const rawOffset = {
            x: currRelX - (startRelX - start.offset.x) * ratio,
            y: currRelY - (startRelY - start.offset.y) * ratio,
          };
          const clamped = clampOffset(rawOffset, nextScale);
          scaleRef.current = nextScale;
          offsetRef.current = clamped;
          setScale(nextScale);
          setOffset(clamped);
        }
        return;
      }

      if (pointersRef.current.size === 1 && dragLastPointRef.current) {
        const dx = point.x - dragLastPointRef.current.x;
        const dy = point.y - dragLastPointRef.current.y;
        dragLastPointRef.current = point;

        const nextOffset = clampOffset(
          {
            x: offsetRef.current.x + dx,
            y: offsetRef.current.y + dy,
          },
          scaleRef.current,
        );
        offsetRef.current = nextOffset;
        setOffset(nextOffset);
      }
    },
    [clampOffset],
  );

  const handlePointerEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.stopPropagation();
      pointersRef.current.delete(event.pointerId);

      if (pointersRef.current.size === 1) {
        const [remaining] = Array.from(pointersRef.current.values());
        dragLastPointRef.current = remaining;
        pinchStartRef.current = null;
        setIsDragging(true);
      } else {
        dragLastPointRef.current = null;
        pinchStartRef.current = null;
        setIsDragging(false);
      }
    },
    [],
  );

  const handleDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      if (scaleRef.current > 1.05) {
        handleFitToViewport();
      } else {
        applyZoomAtPoint(
          2,
          { x: event.clientX, y: event.clientY },
          true,
        );
      }
    },
    [applyZoomAtPoint, handleFitToViewport],
  );

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        return;
      }

      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        event.stopPropagation();
        handleZoomIn();
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        event.stopPropagation();
        handleZoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        event.stopPropagation();
        handleResetZoom();
      } else if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        event.stopPropagation();
        handleFitToViewport();
      } else if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        event.stopPropagation();
        const deltaX =
          event.key === "ArrowLeft"
            ? KEYBOARD_PAN_STEP
            : event.key === "ArrowRight"
              ? -KEYBOARD_PAN_STEP
              : 0;
        const deltaY =
          event.key === "ArrowUp"
            ? KEYBOARD_PAN_STEP
            : event.key === "ArrowDown"
              ? -KEYBOARD_PAN_STEP
              : 0;
        const next = clampOffset(
          {
            x: offsetRef.current.x + deltaX,
            y: offsetRef.current.y + deltaY,
          },
          scaleRef.current,
        );
        offsetRef.current = next;
        setAnimateTransform(true);
        setOffset(next);
      }
    },
    [
      clampOffset,
      handleFitToViewport,
      handleResetZoom,
      handleZoomIn,
      handleZoomOut,
    ],
  );

  const zoomPercentage = Math.round(scale * 100);
  const isAtMin = scale <= MIN_SCALE + 0.001;
  const isAtMax = scale >= MAX_SCALE - 0.001;
  const isDefaultView =
    Math.abs(scale - DEFAULT_SCALE) < 0.001 &&
    Math.abs(offset.x) < 1 &&
    Math.abs(offset.y) < 1;

  const controlButtonClass =
    "micro-transition inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground hover:bg-muted active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8 sm:min-w-8";

  const zoomControls = (
    <>
      <button
        type="button"
        onClick={handleZoomOut}
        disabled={isAtMin}
        aria-label="Zoom out"
        title="Zoom out (-)"
        className={controlButtonClass}
      >
        <ZoomOut aria-hidden className="size-4 stroke-[1.5]" />
      </button>

      <span
        aria-live="polite"
        aria-atomic="true"
        className="inline-flex min-w-13 select-none items-center justify-center font-mono text-xs tabular-nums text-foreground"
      >
        {zoomPercentage}%
      </span>

      <button
        type="button"
        onClick={handleZoomIn}
        disabled={isAtMax}
        aria-label="Zoom in"
        title="Zoom in (+)"
        className={controlButtonClass}
      >
        <ZoomIn aria-hidden className="size-4 stroke-[1.5]" />
      </button>

      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />

      <button
        type="button"
        onClick={handleFitToViewport}
        aria-label="Fit diagram to viewport"
        title="Fit to viewport (F)"
        className={controlButtonClass}
      >
        <Maximize2 aria-hidden className="size-3.5 stroke-[1.5]" />
        <span className="hidden md:inline">Fit</span>
      </button>

      <button
        type="button"
        onClick={handleResetZoom}
        disabled={isDefaultView}
        aria-label="Reset zoom to default"
        title="Reset zoom (0)"
        className={controlButtonClass}
      >
        <RotateCcw aria-hidden className="size-3.5 stroke-[1.5]" />
        <span className="hidden md:inline">Reset</span>
      </button>
    </>
  );

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-background/95 supports-backdrop-filter:backdrop-blur-xs data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none" />

      <DialogPrimitive.Content
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          closeButtonRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (returnFocusRef?.current) {
            event.preventDefault();
            returnFocusRef.current.focus();
          }
        }}
        onPointerDownOutside={(event) => {
          event.stopPropagation();
        }}
        onInteractOutside={(event) => {
          event.stopPropagation();
        }}
        onEscapeKeyDown={(event) => {
          event.stopPropagation();
        }}
        onKeyDown={handleKeyDown}
        aria-describedby={caption ? "architecture-viewer-caption" : undefined}
        className="case-study-typography fixed inset-0 z-[60] flex flex-col bg-background text-foreground outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-dashed border-border bg-background px-4 py-2.5 sm:px-5">
          <div className="min-w-0 flex items-baseline gap-2">
            <DialogPrimitive.Title className="truncate text-sm font-medium text-foreground">
              {title}
            </DialogPrimitive.Title>
            <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
              Architecture diagram
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <div
              role="toolbar"
              aria-label="Diagram zoom controls"
              className="hidden items-center gap-0.5 sm:flex"
            >
              {zoomControls}
              <span aria-hidden className="mx-1 h-4 w-px bg-border" />
            </div>

            <DialogPrimitive.Close asChild>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close architecture viewer"
                title="Close (Esc)"
                className={controlButtonClass}
              >
                <X aria-hidden className="size-4 stroke-[1.5]" />
              </button>
            </DialogPrimitive.Close>
          </div>
        </header>

        <div
          ref={setStageRef}
          role="region"
          aria-label={`${title} interactive architecture canvas`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onDoubleClick={handleDoubleClick}
          className={cn(
            "relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden overscroll-none bg-muted/35 touch-none",
            isDragging ? "cursor-grabbing" : "cursor-grab",
          )}
        >
          {stageSize.width > 0 && stageSize.height > 0 ? (
            <div
              style={{
                width: `${baseWidth}px`,
                height: `${baseHeight}px`,
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                transformOrigin: "center center",
              }}
              className={cn(
                "relative shrink-0 overflow-hidden rounded-lg bg-white p-2 shadow-sm ring-1 ring-inset ring-border will-change-transform sm:p-3",
                animateTransform
                  ? "transition-transform duration-150 ease-out motion-reduce:transition-none"
                  : "transition-none",
              )}
            >
              <Image
                src={src}
                alt={alt}
                width={naturalSize.width}
                height={naturalSize.height}
                unoptimized
                priority
                draggable={false}
                onLoad={(event) => {
                  const img = event.currentTarget;
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setNaturalSize({
                      width: img.naturalWidth,
                      height: img.naturalHeight,
                    });
                  }
                }}
                className="pointer-events-none h-full w-full select-none object-contain"
              />
            </div>
          ) : null}

          <div
            role="toolbar"
            aria-label="Diagram zoom controls"
            onPointerDown={(event) => event.stopPropagation()}
            className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-lg bg-background/95 p-1 shadow-sm ring-1 ring-inset ring-border sm:hidden"
          >
            {zoomControls}
          </div>
        </div>

        <footer className="hidden shrink-0 items-center justify-between gap-4 border-t border-dashed border-border bg-background px-5 py-2 sm:flex">
          {caption ? (
            <DialogPrimitive.Description
              id="architecture-viewer-caption"
              className="truncate text-xs text-muted-foreground"
            >
              {caption}
            </DialogPrimitive.Description>
          ) : (
            <DialogPrimitive.Description className="sr-only">
              Interactive zoomable view of the {title} architecture diagram.
            </DialogPrimitive.Description>
          )}
          <p className="shrink-0 font-mono text-[11px] text-muted-foreground">
            Scroll to zoom, drag to pan, double-click to toggle
          </p>
        </footer>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function ArchitectureDiagramViewer({
  open,
  onOpenChange,
  src,
  alt,
  title,
  caption,
  returnFocusRef,
}: ArchitectureDiagramViewerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ArchitectureDiagramViewerBody
          key={src}
          src={src}
          alt={alt}
          title={title}
          caption={caption}
          returnFocusRef={returnFocusRef}
        />
      ) : null}
    </DialogPrimitive.Root>
  );
}
