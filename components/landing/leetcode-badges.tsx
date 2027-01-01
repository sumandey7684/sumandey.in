"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { SiLeetcode } from "react-icons/si";
import { cn } from "@/lib/utils";
import type {
  LeetcodeBadge,
  LeetcodeBadgeCategory,
} from "@/lib/leetcode-activity";

const PREVIEW_LIMIT = 3;

type ActiveCategory = null | "annual" | "daily" | "study-plan";
type CategoryKey = Exclude<ActiveCategory, null>;

const CATEGORY_CARDS: Array<{
  id: CategoryKey;
  category: LeetcodeBadgeCategory;
  title: string;
}> = [
  { id: "annual", category: "ANNUAL", title: "Annual Medals" },
  { id: "daily", category: "DCC", title: "Daily Medals" },
  { id: "study-plan", category: "STUDY_PLAN", title: "Study Plan Medals" },
];

const BADGE_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatBadgeDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return BADGE_DATE_FORMAT.format(parsed);
}

function BadgeIcon({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
      >
        <SiLeetcode className="size-4" />
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={28}
      height={28}
      loading="lazy"
      unoptimized
      onError={() => setFailed(true)}
      className="size-7 shrink-0 object-contain"
    />
  );
}

function BadgeRow({ badge }: { badge: LeetcodeBadge }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5">
      <BadgeIcon src={badge.icon} alt={badge.displayName} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-xs font-medium text-foreground">
          {badge.displayName}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatBadgeDate(badge.creationDate)}
        </span>
      </div>
    </li>
  );
}

export function LeetcodeBadges({ badges }: { badges: LeetcodeBadge[] }) {
  const [activeCategory, setActiveCategory] = useState<ActiveCategory>(null);
  const [entering, setEntering] = useState(false);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  if (badges.length === 0) return null;

  const grouped = new Map<LeetcodeBadgeCategory, LeetcodeBadge[]>([
    ["ANNUAL", []],
    ["DCC", []],
    ["STUDY_PLAN", []],
  ]);

  for (const badge of badges) {
    grouped.get(badge.category)?.push(badge);
  }

  for (const list of grouped.values()) {
    list.sort((a, b) => b.creationDate.localeCompare(a.creationDate));
  }

  const selectCategory = (next: ActiveCategory) => {
    if (frameRef.current) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }

    setActiveCategory(next);

    if (
      typeof window === "undefined" ||
      (process.env.NODE_ENV === "production" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      setEntering(false);
      return;
    }

    setEntering(true);
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = 0;
        setEntering(false);
      });
    });
  };

  const activeCard = activeCategory
    ? CATEGORY_CARDS.find((card) => card.id === activeCategory) ?? null
    : null;
  const activeBadges = activeCard ? (grouped.get(activeCard.category) ?? []) : [];

  const transitionClass =
    "origin-left transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

  return (
    <div
      aria-labelledby="leetcode-badges-heading"
      className="flex flex-col gap-2 pt-1"
    >
      <p
        id="leetcode-badges-heading"
        className="font-mono text-xs text-muted-foreground"
      >
        LeetCode Badges
      </p>

      {activeCard ? (
        <div
          key={`expanded-${activeCard.id}`}
          className={cn(
            transitionClass,
            entering ? "scale-x-[0.96] opacity-0" : "scale-x-100 opacity-100",
            "flex min-w-0 flex-col gap-3.5 rounded-lg bg-background p-4 ring-1 ring-inset ring-border",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <h4 className="text-xs font-medium tracking-tight text-foreground">
                {activeCard.title}
              </h4>
              <span className="font-mono text-[11px] text-muted-foreground">
                {activeBadges.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {CATEGORY_CARDS.filter((card) => card.id !== activeCard.id).map(
                (card) => {
                  const count = grouped.get(card.category)?.length ?? 0;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => selectCategory(card.id)}
                      className="font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {card.title} ({count})
                    </button>
                  );
                },
              )}
              <button
                type="button"
                onClick={() => selectCategory(null)}
                aria-expanded={true}
                className="font-mono text-[11px] font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Show less
              </button>
            </div>
          </div>

          {activeBadges.length > 0 ? (
            <ul className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2 md:grid-cols-3">
              {activeBadges.map((badge) => (
                <BadgeRow key={badge.id} badge={badge} />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">No badges yet.</p>
          )}
        </div>
      ) : (
        <div
          key="collapsed-grid"
          className={cn(
            transitionClass,
            entering ? "scale-x-[0.98] opacity-0" : "scale-x-100 opacity-100",
            "grid grid-cols-1 gap-3 md:grid-cols-3",
          )}
        >
          {CATEGORY_CARDS.map(({ id, category, title }) => {
            const list = grouped.get(category) ?? [];
            const preview = list.slice(0, PREVIEW_LIMIT);
            const hasMore = list.length > PREVIEW_LIMIT;

            return (
              <div
                key={id}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-lg bg-background p-3.5 ring-1 ring-inset ring-border"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-xs font-medium tracking-tight text-foreground">
                      {title}
                    </h4>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {list.length}
                    </span>
                  </div>

                  {preview.length > 0 ? (
                    <ul className="flex flex-col gap-2.5">
                      {preview.map((badge) => (
                        <BadgeRow key={badge.id} badge={badge} />
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No badges yet.
                    </p>
                  )}
                </div>

                {hasMore ? (
                  <button
                    type="button"
                    onClick={() => selectCategory(id)}
                    aria-expanded={false}
                    className="self-start font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    View all ({list.length})
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
