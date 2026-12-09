"use client";

import Link from "next/link";
import { LazyMotion, m } from "motion/react";
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const loadDomAnimation = () =>
  import("motion/react").then((mod) => mod.domAnimation);

const LG_QUERY = "(min-width: 64rem)";
const XL_QUERY = "(min-width: 80rem)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function createMediaStore(query: string) {
  return {
    subscribe(callback: () => void) {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    getSnapshot() {
      return window.matchMedia(query).matches;
    },
    getServerSnapshot() {
      return false;
    },
  };
}

const lgStore = createMediaStore(LG_QUERY);
const xlStore = createMediaStore(XL_QUERY);
const reducedMotionStore = createMediaStore(REDUCED_MOTION_QUERY);

export type RailItem = {
  id: string;
  label: string;
  /** With an href the item navigates to another page instead of scrolling. */
  href?: string;
  /** Rich hover preview; without it the tooltip shows the plain label. */
  card?: {
    title: string;
    description?: string;
    icon?: ReactNode;
  };
};

export type SectionRailProps = {
  items: RailItem[];
  /** Pin the active item (link rails). Omit it to follow scroll position. */
  activeId?: string;
  /** Use contained mode when the rail belongs to an embedded scroll area. */
  variant?: "viewport" | "contained";
  /** Scroll area that owns the target sections in contained mode. */
  scrollRootRef?: RefObject<HTMLElement | null>;
  /** Optional callback fired when a section rail item is clicked. */
  onSectionClick?: (targetSectionId: string, currentSectionId?: string) => void;
  className?: string;
};

const MINOR_TICKS = [0, 1, 2] as const;

function SectionRailInner({
  items,
  activeId,
  variant = "viewport",
  scrollRootRef,
  onSectionClick,
  className,
}: SectionRailProps) {
  const [tracked, setTracked] = useState(() => items[0]?.id ?? "");
  const active = activeId ?? tracked;
  const pillLayoutId = useId();
  const scrollLockRef = useRef(false);
  const scrollLockTimerRef = useRef<number | null>(null);

  const isXl = useSyncExternalStore(
    xlStore.subscribe,
    xlStore.getSnapshot,
    xlStore.getServerSnapshot,
  );
  const reducedMotion = useSyncExternalStore(
    reducedMotionStore.subscribe,
    reducedMotionStore.getSnapshot,
    reducedMotionStore.getServerSnapshot,
  );

  const showLabels = variant === "contained" ? true : isXl;

  const scrollIds = useMemo(
    () => items.filter((item) => !item.href).map((item) => item.id),
    [items],
  );

  useEffect(() => {
    if (scrollIds.length === 0) return;

    const scrollRoot = scrollRootRef?.current ?? null;
    const findTarget = (id: string) => {
      const target = document.getElementById(id);
      if (!target) return null;
      return scrollRoot && !scrollRoot.contains(target) ? null : target;
    };

    const visible = new Set<string>();

    const pickClosest = () => {
      if (scrollLockRef.current) {
        return;
      }

      const scrollTop = scrollRoot ? scrollRoot.scrollTop : window.scrollY;
      if (scrollTop < 40) {
        setTracked(scrollIds[0]);
        return;
      }

      const rootTop = scrollRoot?.getBoundingClientRect().top ?? 0;
      const rootHeight = scrollRoot?.clientHeight ?? window.innerHeight;
      const bandCenter = rootTop + rootHeight * 0.35;

      let best: string | null = null;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (const id of visible) {
        const el = findTarget(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const sectionAnchor =
          rect.top <= bandCenter && rect.bottom >= bandCenter
            ? bandCenter
            : Math.abs(rect.top - bandCenter) < Math.abs(rect.bottom - bandCenter)
              ? rect.top
              : rect.bottom;
        const distance = Math.abs(sectionAnchor - bandCenter);
        if (distance < bestDistance) {
          best = id;
          bestDistance = distance;
        }
      }
      if (best) setTracked(best);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.add(entry.target.id);
          } else {
            visible.delete(entry.target.id);
          }
        }
        pickClosest();
      },
      {
        root: scrollRoot,
        rootMargin: "-20% 0px -45% 0px",
        threshold: 0,
      },
    );

    for (const id of scrollIds) {
      const element = findTarget(id);
      if (element) observer.observe(element);
    }

    const onScroll = () => {
      if (scrollLockRef.current) {
        return;
      }
      const scrollTop = scrollRoot ? scrollRoot.scrollTop : window.scrollY;
      if (scrollTop < 40) {
        setTracked(scrollIds[0]);
        return;
      }
      const remaining = scrollRoot
        ? scrollRoot.scrollHeight - scrollRoot.scrollTop - scrollRoot.clientHeight
        : document.documentElement.scrollHeight -
          window.scrollY -
          window.innerHeight;
      if (remaining < 8) {
        setTracked(scrollIds[scrollIds.length - 1]);
      }
    };

    const scrollSource: Window | HTMLElement = scrollRoot ?? window;
    scrollSource.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      scrollSource.removeEventListener("scroll", onScroll);
      if (scrollLockTimerRef.current !== null) {
        window.clearTimeout(scrollLockTimerRef.current);
      }
    };
  }, [scrollIds, scrollRootRef]);

  const scrollTo = (id: string) => {
    const scrollRoot = scrollRootRef?.current ?? null;
    const element = document.getElementById(id);
    if (!element || (scrollRoot && !scrollRoot.contains(element))) return;

    onSectionClick?.(id, active);

    setTracked(id);
    scrollLockRef.current = true;
    if (scrollLockTimerRef.current !== null) {
      window.clearTimeout(scrollLockTimerRef.current);
    }
    scrollLockTimerRef.current = window.setTimeout(
      () => {
        scrollLockRef.current = false;
        scrollLockTimerRef.current = null;
      },
      reducedMotion ? 200 : 650,
    );
    const behavior = reducedMotion ? "auto" : "smooth";

    if (scrollRoot) {
      const rootRect = scrollRoot.getBoundingClientRect();
      const targetRect = element.getBoundingClientRect();
      scrollRoot.scrollTo({
        top: scrollRoot.scrollTop + targetRect.top - rootRect.top,
        behavior,
      });
      return;
    }

    element.scrollIntoView({ behavior, block: "start" });
  };

  const pillTransition = reducedMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: 380,
        damping: 34,
        mass: 0.75,
      };

  return (
    <LazyMotion features={loadDomAnimation}>
      <TooltipProvider delayDuration={100} skipDelayDuration={0}>
        <nav
          aria-label="Sections"
          className={cn(
            "top-1/2 z-30 -translate-y-1/2 select-none flex-col items-start",
            variant === "contained"
              ? "absolute left-3 flex"
              : "fixed left-3 hidden lg:flex xl:left-6",
            className,
          )}
        >
          <div className="relative flex flex-col">
            {/* Vertical ruler spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-2 left-0 w-px bg-border/80"
            />

            {items.map((item, index) => {
              const isActive = active === item.id;
              const isLast = index === items.length - 1;

              const rowContent = (
                <>
                  {/* Major ruler tick */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block shrink-0 rounded-r-full transition-[width,background-color] duration-200 ease-[var(--motion-ease-standard)]",
                      isActive
                        ? "h-[1.5px] w-4 bg-foreground"
                        : "h-px w-2.5 bg-muted-foreground/45 group-hover/rail-item:w-3.5 group-hover/rail-item:bg-foreground/70",
                    )}
                  />

                  {showLabels ? (
                    <span className="relative ml-2 inline-flex items-center px-2.5 py-0.5 text-xs tracking-tight">
                      {isActive ? (
                        <m.span
                          layoutId={`rail-pill-${pillLayoutId}`}
                          transition={pillTransition}
                          aria-hidden="true"
                          className="absolute inset-0 -z-10 rounded-full bg-secondary ring-1 ring-inset ring-border"
                        />
                      ) : null}
                      <span
                        className={cn(
                          "whitespace-nowrap transition-colors duration-150",
                          isActive
                            ? "font-medium text-foreground"
                            : "font-normal text-muted-foreground/75 group-hover/rail-item:text-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                    </span>
                  ) : null}
                </>
              );

              const rowClass = cn(
                "group/rail-item relative flex cursor-pointer items-center py-0.5 text-left outline-none",
                "focus-visible:ring-1 focus-visible:ring-ring rounded-sm",
                !showLabels && "pr-3 py-1",
              );

              const trigger = item.href ? (
                <Link
                  href={item.href}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={rowClass}
                >
                  {rowContent}
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => scrollTo(item.id)}
                  className={rowClass}
                >
                  {rowContent}
                </button>
              );

              const needsTooltip = !showLabels || Boolean(item.card);

              return (
                <Fragment key={item.id}>
                  {needsTooltip ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
                      <TooltipContent
                        side="right"
                        sideOffset={8}
                        hideArrow={Boolean(item.card)}
                        className={cn(
                          item.card &&
                            "block w-60 rounded-xl bg-card p-3 text-card-foreground ring-1 ring-inset ring-foreground/10",
                        )}
                      >
                        {item.card ? (
                          <div className="text-left">
                            <div className="flex items-center gap-1">
                              {item.card.icon ? (
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-background text-muted-foreground ring-1 ring-inset ring-muted-foreground/10">
                                  {item.card.icon}
                                </span>
                              ) : null}
                              <p className="text-sm font-medium leading-snug">
                                {item.card.title}
                              </p>
                            </div>
                            {item.card.description ? (
                              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                                {item.card.description}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p>{item.label}</p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    trigger
                  )}

                  {/* Minor ruler ticks between sections */}
                  {!isLast ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none flex flex-col gap-[5px] py-[4px]"
                    >
                      {MINOR_TICKS.map((tick) => (
                        <span
                          key={tick}
                          className="block h-px w-1.5 bg-border/80"
                        />
                      ))}
                    </div>
                  ) : null}
                </Fragment>
              );
            })}
          </div>
        </nav>
      </TooltipProvider>
    </LazyMotion>
  );
}

export function SectionRail(props: SectionRailProps) {
  const isLg = useSyncExternalStore(
    lgStore.subscribe,
    lgStore.getSnapshot,
    lgStore.getServerSnapshot,
  );

  // The viewport rail is hidden below lg; skip mounting observers on mobile.
  if ((props.variant ?? "viewport") === "viewport" && !isLg) {
    return null;
  }

  return <SectionRailInner {...props} />;
}
