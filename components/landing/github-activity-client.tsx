"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { FaGithub } from "react-icons/fa6";
import { Heatmap } from "@/components/shared/heatmap";
import { SideNote } from "@/components/shared/side-note";
import { YearWrapButton } from "@/components/landing/year-wrap-button";
import type { GithubActivity, GithubActivityByYear, GithubActivityYear } from "@/lib/github-activity-data";

type MonthSummary = {
  label: string;
  contributions: number;
  activeDays: number;
  longestStreak: number;
};

const YEARS: GithubActivityYear[] = [2025, 2026, 2027];
const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

function getKolkataDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getEndDate(year: GithubActivityYear) {
  const yearEnd = `${year}-12-31`;
  if (year !== new Date().getFullYear()) return yearEnd;
  return getKolkataDate().slice(0, 4) === String(year) ? getKolkataDate() : yearEnd;
}

function getMonthSummaries(days: GithubActivity["days"], year: GithubActivityYear): MonthSummary[] {
  return Array.from({ length: 12 }, (_, monthIndex) => {
    const month = String(monthIndex + 1).padStart(2, "0");
    const monthDays = days.filter((day) => day.date.startsWith(`${year}-${month}-`));
    let longestStreak = 0;
    let currentStreak = 0;
    for (const day of monthDays) {
      if (day.value > 0) {
        currentStreak += 1;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }
    return {
      label: monthFormatter.format(new Date(Date.UTC(year, monthIndex, 1))),
      contributions: monthDays.reduce((sum, day) => sum + day.value, 0),
      activeDays: monthDays.filter((day) => day.value > 0).length,
      longestStreak,
    };
  });
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 px-3 py-2">
      <span className="font-mono text-xs text-muted-foreground">{label}</span>
      <span className="text-base font-medium tracking-tight text-foreground">
        {value.toLocaleString("en-US")}
      </span>
    </div>
  );
}

const githubAchievements = [
  { name: "Pull Shark", level: 1, image: "/images/github-achievements/pull-shark-default.png" },
  { name: "Pair Extraordinaire", level: 1, image: "/images/github-achievements/pair-extraordinaire-default.png" },
  { name: "YOLO", level: 1, image: "/images/github-achievements/yolo-default.png" },
  { name: "Quickdraw", level: 2, image: "/images/github-achievements/quickdraw-default.png" },
] as const;

function GithubAchievements() {
  return (
    <section aria-labelledby="github-achievements-heading" className="border-t border-dashed pt-5">
      <h4 id="github-achievements-heading" className="text-sm font-medium tracking-tight text-foreground">
        GitHub Achievements
      </h4>
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 sm:gap-x-6">
        {githubAchievements.map((achievement) => (
          <div key={achievement.name} className="flex min-w-0 flex-col items-center gap-2 text-center">
            <Image
              src={achievement.image}
              alt={`${achievement.name} achievement`}
              width={64}
              height={64}
              className="size-16 rounded-full object-contain"
            />
            <span className="text-xs font-medium text-muted-foreground">
              {achievement.name}{achievement.level > 1 ? ` X${achievement.level}` : ""}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function GithubActivityClient({ activities }: { activities: GithubActivityByYear }) {
  const [selectedYear, setSelectedYear] = useState<GithubActivityYear>(2027);
  const activity = activities[selectedYear];
  const monthSummaries = useMemo(
    () => getMonthSummaries(activity.days, selectedYear),
    [activity.days, selectedYear],
  );
  const currentKolkataDate = getKolkataDate();
  const currentKolkataYear = Number(currentKolkataDate.slice(0, 4));
  const visibleMonthCount =
    selectedYear === currentKolkataYear
      ? Number(currentKolkataDate.slice(5, 7))
      : 12;

  return (
    <>
      <h3
        id="github-activity-heading"
        className="flex items-center gap-1.5 px-6 pb-2 text-sm font-medium tracking-tight text-foreground"
      >
        <FaGithub className="size-4 shrink-0" aria-hidden="true" />
        <span>GitHub</span>
        {selectedYear === 2026 ? (
          <YearWrapButton
            imageAlt="GitHub 2026 year wrap"
            imageHeight={1536}
            imageScale={0.78}
            imageFrameInset={19}
            imageSrc="/year-wrap/github.png"
            imageWidth={882}
          />
        ) : null}
        <label className="sr-only" htmlFor="github-year-select">GitHub activity year</label>
        <select
          id="github-year-select"
          value={selectedYear}
          onChange={(event) => setSelectedYear(Number(event.target.value) as GithubActivityYear)}
          className="h-6 rounded-full border border-border bg-secondary px-2 text-[10px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
      </h3>

      <div className="flex flex-col gap-4 px-4 pb-4 sm:px-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border sm:grid-cols-5">
          <div className="bg-background"><Stat label="Contributions" value={activity.totalContributions} /></div>
          <div className="bg-background"><Stat label="Current streak" value={activity.currentStreak} /></div>
          <div className="bg-background"><Stat label="Longest streak" value={activity.longestStreak} /></div>
          <div className="bg-background"><Stat label="Public repos" value={activity.publicRepos} /></div>
          <div className="bg-background"><Stat label="Stars" value={activity.totalStars} /></div>
        </div>
        <div className="relative bg-background scroll-mt-20">
          <SideNote side="right">Commits and streaks, shipped in public</SideNote>
          <Heatmap
            days={activity.days}
            label={`GitHub contributions in ${selectedYear}`}
            layout="monthly"
            calendarYear={selectedYear}
            endDate={getEndDate(selectedYear)}
          />
        </div>
        <section aria-labelledby="github-monthly-heading" className="border-t border-dashed pt-4">
          <h4 id="github-monthly-heading" className="text-sm font-medium tracking-tight text-foreground">
            Monthly activity
          </h4>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {monthSummaries.slice(0, visibleMonthCount).map((month) => (
              <div key={month.label} className="rounded-md border border-border/70 bg-background px-2.5 py-2">
                <div className="font-mono text-[10px] text-muted-foreground">{month.label}</div>
                <div className="mt-1 text-xs font-medium text-foreground">
                  {month.contributions.toLocaleString("en-US")} contributions
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {month.activeDays} active days · {month.longestStreak}d streak
                </div>
              </div>
            ))}
          </div>
        </section>
        <GithubAchievements />
      </div>
    </>
  );
}
