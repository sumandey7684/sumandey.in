import "server-only";

import { personalClientConfig } from "@/config/site-client";
import {
  buildLast365Days,
  currentStreak,
  longestStreak,
  type ActivityDay,
} from "@/lib/activity-utils";

export type LeetcodeBadgeCategory = "ANNUAL" | "DCC" | "STUDY_PLAN";

export type LeetcodeBadge = {
  id: string;
  displayName: string;
  icon: string;
  creationDate: string;
  category: LeetcodeBadgeCategory;
};

export type LeetcodeActivity = {
  username: string;
  totalSolved: number;
  easy: number;
  medium: number;
  hard: number;
  currentStreak: number;
  longestStreak: number;
  days: ActivityDay[];
  badges: LeetcodeBadge[];
};

const LEETCODE_GRAPHQL_API = "https://leetcode.com/graphql";
const PLACEHOLDER_USERNAME = "TODO_LEETCODE_USERNAME";

const STATS_QUERY = `
  query ($username: String!) {
    matchedUser(username: $username) {
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      badges {
        id
        displayName
        icon
        creationDate
        category
      }
    }
  }
`;

const CALENDAR_QUERY = `
  query userProfileCalendar($username: String!, $year: Int!) {
    matchedUser(username: $username) {
      userCalendar(year: $year) {
        submissionCalendar
      }
    }
  }
`;

type AcSubmissionNum = {
  difficulty: string;
  count: number;
};

type RawBadge = {
  id?: string | null;
  displayName?: string | null;
  icon?: string | null;
  creationDate?: string | null;
  category?: string | null;
};

type StatsResponse = {
  data?: {
    matchedUser?: {
      submitStatsGlobal?: {
        acSubmissionNum?: AcSubmissionNum[] | null;
      } | null;
      badges?: RawBadge[] | null;
    } | null;
  };
};

type CalendarResponse = {
  data?: {
    matchedUser?: {
      userCalendar?: {
        submissionCalendar?: string | null;
      } | null;
    } | null;
  };
};

function formatUtcDate(timestampSeconds: number): string | null {
  if (!Number.isFinite(timestampSeconds) || timestampSeconds < 0) return null;
  const date = new Date(timestampSeconds * 1000);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function countByDifficulty(
  entries: AcSubmissionNum[],
  difficulty: string,
): number {
  const match = entries.find(
    (entry) => entry.difficulty.toLowerCase() === difficulty.toLowerCase(),
  );
  if (
    !match ||
    typeof match.count !== "number" ||
    !Number.isSafeInteger(match.count) ||
    match.count < 0
  ) {
    return 0;
  }
  return match.count;
}

async function fetchLeetcodeGraphql<T>(
  query: string,
  variables: Record<string, string | number>,
): Promise<T | null> {
  const response = await fetch(LEETCODE_GRAPHQL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: "https://leetcode.com",
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    console.error("LeetCode activity request failed:", response.status);
    return null;
  }

  return (await response.json()) as T;
}

function parseSubmissionCalendar(
  raw: string,
  totals: Map<string, number>,
): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return false;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return false;
  }

  for (const [key, value] of Object.entries(parsed)) {
    const timestamp = Number(key);
    const count = typeof value === "number" ? value : Number(value);
    const date = formatUtcDate(timestamp);
    if (
      !date ||
      !Number.isFinite(count) ||
      !Number.isSafeInteger(count) ||
      count < 0
    ) {
      return false;
    }
    totals.set(date, (totals.get(date) ?? 0) + count);
  }

  return true;
}

const BADGE_CATEGORIES = new Set<LeetcodeBadgeCategory>([
  "ANNUAL",
  "DCC",
  "STUDY_PLAN",
]);

function normalizeBadgeIcon(icon: string): string | null {
  const trimmed = icon.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return `https://leetcode.com${trimmed}`;
  if (trimmed.startsWith("https://")) return trimmed;
  return null;
}

function parseBadges(rawBadges: RawBadge[] | null | undefined): LeetcodeBadge[] {
  if (!Array.isArray(rawBadges)) return [];

  const badges: LeetcodeBadge[] = [];
  for (const raw of rawBadges) {
    if (!raw) continue;
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    const displayName =
      typeof raw.displayName === "string" ? raw.displayName.trim() : "";
    const creationDate =
      typeof raw.creationDate === "string" ? raw.creationDate.trim() : "";
    const category = raw.category as LeetcodeBadgeCategory;
    const icon =
      typeof raw.icon === "string" ? normalizeBadgeIcon(raw.icon) : null;

    if (
      !id ||
      !displayName ||
      !icon ||
      !/^\d{4}-\d{2}-\d{2}$/.test(creationDate) ||
      !BADGE_CATEGORIES.has(category)
    ) {
      continue;
    }

    badges.push({ id, displayName, icon, creationDate, category });
  }

  return badges.sort((a, b) => b.creationDate.localeCompare(a.creationDate));
}

export async function getLeetcodeActivity(): Promise<LeetcodeActivity | null> {
  const username = personalClientConfig.leetcodeUsername?.trim();
  if (!username || username === PLACEHOLDER_USERNAME) return null;

  try {
    const currentYear = new Date().getUTCFullYear();
    const years = [currentYear - 1, currentYear];

    const [statsJson, ...calendarResults] = await Promise.all([
      fetchLeetcodeGraphql<StatsResponse>(STATS_QUERY, { username }),
      ...years.map((year) =>
        fetchLeetcodeGraphql<CalendarResponse>(CALENDAR_QUERY, {
          username,
          year,
        }),
      ),
    ]);

    if (!statsJson) return null;

    const matchedUser = statsJson.data?.matchedUser;
    const acSubmissionNum =
      matchedUser?.submitStatsGlobal?.acSubmissionNum ?? null;
    if (!matchedUser || !Array.isArray(acSubmissionNum)) {
      console.error("LeetCode activity response missing submit stats.");
      return null;
    }

    const easy = countByDifficulty(acSubmissionNum, "Easy");
    const medium = countByDifficulty(acSubmissionNum, "Medium");
    const hard = countByDifficulty(acSubmissionNum, "Hard");
    const all = countByDifficulty(acSubmissionNum, "All");
    const totalSolved = all > 0 ? all : easy + medium + hard;

    const totals = new Map<string, number>();
    for (const calendarJson of calendarResults) {
      if (!calendarJson) return null;
      const calendarUser = calendarJson.data?.matchedUser;
      const submissionCalendar =
        calendarUser?.userCalendar?.submissionCalendar ?? null;
      if (!calendarUser || typeof submissionCalendar !== "string") {
        console.error("LeetCode activity response missing calendar.");
        return null;
      }
      if (!parseSubmissionCalendar(submissionCalendar, totals)) {
        console.error("LeetCode activity calendar parse failed.");
        return null;
      }
    }

    const days = buildLast365Days(totals);
    const badges = parseBadges(matchedUser.badges);

    return {
      username,
      totalSolved,
      easy,
      medium,
      hard,
      currentStreak: currentStreak(days),
      longestStreak: longestStreak(days),
      days,
      badges,
    };
  } catch (error) {
    console.error(
      "LeetCode activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}
