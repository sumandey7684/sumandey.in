"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SiLeetcode } from "react-icons/si";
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
  const reducedMotion = useReducedMotion();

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

  const activeCard = activeCategory
    ? CATEGORY_CARDS.find((card) => card.id === activeCategory) ?? null
    : null;
  const activeBadges = activeCard ? (grouped.get(activeCard.category) ?? []) : [];

  const transition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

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

      <AnimatePresence mode="wait" initial={false}>
        {activeCard ? (
          <motion.div
            key={`expanded-${activeCard.id}`}
            initial={reducedMotion ? false : { opacity: 0, scaleX: 0.96 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scaleX: 0.96 }}
            transition={transition}
            style={{ transformOrigin: "left center" }}
            className="flex min-w-0 flex-col gap-3.5 rounded-lg bg-background p-4 ring-1 ring-inset ring-border"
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
                        onClick={() => setActiveCategory(card.id)}
                        className="font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {card.title} ({count})
                      </button>
                    );
                  },
                )}
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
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
          </motion.div>
        ) : (
          <motion.div
            key="collapsed-grid"
            initial={reducedMotion ? false : { opacity: 0, scaleX: 0.98 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scaleX: 0.98 }}
            transition={transition}
            className="grid grid-cols-1 gap-3 md:grid-cols-3"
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
                      onClick={() => setActiveCategory(id)}
                      aria-expanded={false}
                      className="self-start font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      View all ({list.length})
                    </button>
                  ) : null}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
