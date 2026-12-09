"use client";

import { useState } from "react";
import Image from "next/image";
import { SiLeetcode } from "react-icons/si";
import type {
  LeetcodeBadge,
  LeetcodeBadgeCategory,
} from "@/lib/leetcode-activity";

const PREVIEW_LIMIT = 3;

const CATEGORY_CARDS: Array<{
  category: LeetcodeBadgeCategory;
  title: string;
}> = [
  { category: "ANNUAL", title: "Annual Medals" },
  { category: "DCC", title: "Daily Medals" },
  { category: "STUDY_PLAN", title: "Study Plan Medals" },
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

function BadgeCategoryCard({
  title,
  badges,
}: {
  title: string;
  badges: LeetcodeBadge[];
}) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = badges.length > PREVIEW_LIMIT;
  const visible = expanded ? badges : badges.slice(0, PREVIEW_LIMIT);

  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 rounded-lg bg-background p-3.5 ring-1 ring-inset ring-border">
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="text-xs font-medium tracking-tight text-foreground">
            {title}
          </h4>
          <span className="font-mono text-[11px] text-muted-foreground">
            {badges.length}
          </span>
        </div>

        {visible.length > 0 ? (
          <ul className="flex flex-col gap-2.5">
            {visible.map((badge) => (
              <li
                key={badge.id}
                className="flex min-w-0 items-center gap-2.5"
              >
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
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No badges yet.</p>
        )}
      </div>

      {hasMore ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="self-start font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded
            ? "Show less"
            : `View all (${badges.length})`}
        </button>
      ) : null}
    </div>
  );
}

export function LeetcodeBadges({ badges }: { badges: LeetcodeBadge[] }) {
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

  return (
    <div aria-labelledby="leetcode-badges-heading" className="flex flex-col gap-2 pt-1">
      <p
        id="leetcode-badges-heading"
        className="font-mono text-xs text-muted-foreground"
      >
        LeetCode Badges
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {CATEGORY_CARDS.map(({ category, title }) => (
          <BadgeCategoryCard
            key={category}
            title={title}
            badges={grouped.get(category) ?? []}
          />
        ))}
      </div>
    </div>
  );
}
