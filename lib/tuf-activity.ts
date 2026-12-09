import "server-only";

import { personalClientConfig } from "@/config/site-client";
import {
  buildLast365Days,
  currentStreak,
  longestStreak,
  type ActivityDay,
} from "@/lib/activity-utils";

export type TufActivity = {
  username: string;
  totalSolved: number;
  totalDsa: number;
  totalSubmissions: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  days: ActivityDay[];
};

const TUF_API_BASE = "https://backend-go.takeuforward.org/api/v1";
const TUF_ORIGIN = "https://takeuforward.org";
const TUF_MIN_HEATMAP_YEAR = 2023;
const TUF_TIME_ZONE = "Asia/Kolkata";
const PLACEHOLDER_USERNAME = "TODO_TUF_USERNAME";

const TUF_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: TUF_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getTufToday(): string {
  return TUF_DATE_FORMATTER.format(new Date());
}

type TufDifficultyBucket = {
  total?: number;
  solved?: number;
};

type TufDsaProgressResponse = {
  success?: boolean;
  data?: {
    total_solved?: number;
    total_dsa?: number;
    easy?: TufDifficultyBucket;
    medium?: TufDifficultyBucket;
    hard?: TufDifficultyBucket;
  } | null;
};

type TufHeatmapDayEntry = {
  total?: number;
  [key: string]: unknown;
};

type TufHeatmapResponse = {
  success?: boolean;
  data?: {
    total?: number;
    months?: Record<string, Record<string, TufHeatmapDayEntry>> | null;
  } | null;
};

function safeNonNegativeInt(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return null;
  }
  return value;
}

function formatValidatedUtcDate(
  year: number,
  month: number,
  day: number,
): string | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utc.getTime()) ||
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }

  return utc.toISOString().slice(0, 10);
}

async function fetchTufJson<T>(path: string): Promise<T | null> {
  const response = await fetch(`${TUF_API_BASE}${path}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Origin: TUF_ORIGIN,
      Referer: `${TUF_ORIGIN}/`,
    },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    console.error("TakeUForward activity request failed:", response.status);
    return null;
  }

  return (await response.json()) as T;
}

function parseHeatmapYear(
  year: number,
  months: Record<string, Record<string, TufHeatmapDayEntry>>,
  totals: Map<string, number>,
): boolean {
  for (const [monthKey, monthEntries] of Object.entries(months)) {
    const month = Number(monthKey);
    if (!monthEntries || typeof monthEntries !== "object" || Array.isArray(monthEntries)) {
      return false;
    }

    for (const [dayKey, dayEntry] of Object.entries(monthEntries)) {
      const day = Number(dayKey);
      const date = formatValidatedUtcDate(year, month, day);
      if (!date || !dayEntry || typeof dayEntry !== "object" || Array.isArray(dayEntry)) {
        return false;
      }

      const explicitTotal = safeNonNegativeInt(dayEntry.total);
      let count = explicitTotal;

      if (count === null) {
        let sum = 0;
        for (const [field, raw] of Object.entries(dayEntry)) {
          if (field === "total") continue;
          const n = safeNonNegativeInt(raw);
          if (n !== null) sum += n;
        }
        count = sum;
      }

      totals.set(date, (totals.get(date) ?? 0) + count);
    }
  }

  return true;
}

export async function getTufActivity(): Promise<TufActivity | null> {
  const username = personalClientConfig.tufUsername?.trim();
  if (!username || username === PLACEHOLDER_USERNAME) return null;

  try {
    const tufToday = getTufToday();
    const currentYear = Number(tufToday.slice(0, 4));
    const years = Array.from(
      new Set([Math.max(TUF_MIN_HEATMAP_YEAR, currentYear - 1), currentYear]),
    );
    const encodedUsername = encodeURIComponent(username);

    const [progressJson, ...heatmapResults] = await Promise.all([
      fetchTufJson<TufDsaProgressResponse>(`/progress/dsa/${encodedUsername}`),
      ...years.map((year) =>
        fetchTufJson<TufHeatmapResponse>(
          `/streak/heatmap/${encodedUsername}?year=${year}`,
        ),
      ),
    ]);

    if (!progressJson?.success || !progressJson.data) {
      console.error("TakeUForward activity response missing DSA progress.");
      return null;
    }

    const totalSolved = safeNonNegativeInt(progressJson.data.total_solved);
    const totalDsa = safeNonNegativeInt(progressJson.data.total_dsa);
    if (totalSolved === null || totalDsa === null) {
      console.error("TakeUForward activity progress counts invalid.");
      return null;
    }

    const totals = new Map<string, number>();
    for (let index = 0; index < years.length; index += 1) {
      const year = years[index];
      const heatmapJson = heatmapResults[index];
      if (!heatmapJson?.success || !heatmapJson.data) {
        console.error("TakeUForward activity response missing heatmap.");
        return null;
      }

      const months = heatmapJson.data.months;
      if (months !== null && months !== undefined) {
        if (typeof months !== "object" || Array.isArray(months)) {
          console.error("TakeUForward activity heatmap months invalid.");
          return null;
        }
        if (!parseHeatmapYear(year, months, totals)) {
          console.error("TakeUForward activity heatmap parse failed.");
          return null;
        }
      }
    }

    const days = buildLast365Days(totals, tufToday);
    let totalSubmissions = 0;
    let activeDays = 0;
    for (const day of days) {
      if (day.value > 0) {
        totalSubmissions += day.value;
        activeDays += 1;
      }
    }

    return {
      username,
      totalSolved,
      totalDsa,
      totalSubmissions,
      activeDays,
      currentStreak: currentStreak(days, tufToday),
      longestStreak: longestStreak(days),
      days,
    };
  } catch (error) {
    console.error(
      "TakeUForward activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}
