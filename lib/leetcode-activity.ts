import "server-only";

import { personalClientConfig } from "@/config/site-client";

export type LeetcodeActivity = {
  username: string;
  totalSolved: number;
  easy: number;
  medium: number;
  hard: number;
  currentStreak: number;
  longestStreak: number;
  days: { date: string; value: number }[];
};

const LEETCODE_GRAPHQL_API = "https://leetcode.com/graphql";
const PLACEHOLDER_USERNAME = "TODO_LEETCODE_USERNAME";
const DAY_MS = 86_400_000;

const STATS_QUERY = `
  query ($username: String!) {
    matchedUser(username: $username) {
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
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

type StatsResponse = {
  data?: {
    matchedUser?: {
      submitStatsGlobal?: {
        acSubmissionNum?: AcSubmissionNum[] | null;
      } | null;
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

function currentStreak(days: { date: string; value: number }[]): number {
  if (days.length === 0) return 0;

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);

  let index = days.length - 1;
  if (days[index].date === today && days[index].value <= 0) index -= 1;
  if (index < 0) return 0;
  if (days[index].date !== today && days[index].date !== yesterday) return 0;
  if (days[index].value <= 0) return 0;

  let streak = 0;
  for (; index >= 0; index -= 1) {
    if (days[index].value <= 0) break;
    streak += 1;
  }
  return streak;
}

function longestStreak(days: { date: string; value: number }[]): number {
  let best = 0;
  let run = 0;
  for (const day of days) {
    if (day.value > 0) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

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

function buildLast365Days(totals: Map<string, number>): {
  date: string;
  value: number;
}[] {
  const today = new Date();
  const end = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  const start = end - 364 * DAY_MS;
  const days: { date: string; value: number }[] = [];

  for (let time = start; time <= end; time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push({ date, value: totals.get(date) ?? 0 });
  }

  return days;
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

    return {
      username,
      totalSolved,
      easy,
      medium,
      hard,
      currentStreak: currentStreak(days),
      longestStreak: longestStreak(days),
      days,
    };
  } catch (error) {
    console.error(
      "LeetCode activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}
