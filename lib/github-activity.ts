import "server-only";

import { personalClientConfig } from "@/config/site-client";

export type GithubActivity = {
  username: string;
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  publicRepos: number;
  totalStars: number;
  days: { date: string; value: number }[];
};

const GITHUB_GRAPHQL_API = "https://api.github.com/graphql";

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      repositories(
        privacy: PUBLIC
        ownerAffiliations: OWNER
        first: 100
        isFork: false
      ) {
        totalCount
        nodes {
          stargazerCount
        }
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

type ContributionDay = {
  date: string;
  contributionCount: number;
};

type GraphQLResponse = {
  errors?: unknown[];
  data?: {
    user?: {
      repositories?: {
        totalCount: number;
        nodes: ({ stargazerCount: number } | null)[] | null;
      } | null;
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions: number;
          weeks: { contributionDays: ContributionDay[] }[];
        } | null;
      } | null;
    } | null;
  };
};

function currentStreak(days: { date: string; value: number }[]): number {
  if (days.length === 0) return 0;

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000)
    .toISOString()
    .slice(0, 10);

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

export async function getGithubActivity(): Promise<GithubActivity | null> {
  const token = process.env.GITHUB_TOKEN;
  console.info("[github-activity] token presence", {
    present: Boolean(token),
    runtime: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
  });
  if (!token) return null;

  const username = personalClientConfig.githubUsername;

  try {
    const response = await fetch(GITHUB_GRAPHQL_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { login: username },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(15000),
    });

    console.info("[github-activity] response received", {
      status: response.status,
      contentType: response.headers.get("content-type") ?? "unknown",
    });

    if (!response.ok) {
      console.error("[github-activity] HTTP failure", { status: response.status });
      return null;
    }

    const json = (await response.json()) as GraphQLResponse;
    if (json.errors?.length) {
      console.error("[github-activity] GraphQL failure", {
        errors: json.errors,
      });
      return null;
    }

    const user = json.data?.user;
    const calendar = user?.contributionsCollection?.contributionCalendar;
    const repositories = user?.repositories;
    console.info("[github-activity] response shape", {
      user: Boolean(user),
      calendar: Boolean(calendar),
      weeks: calendar?.weeks?.length ?? 0,
      repositories: Boolean(repositories),
    });
    if (!calendar?.weeks?.length || !repositories) {
      console.error("[github-activity] response missing calendar or repositories.");
      return null;
    }

    const flattened = calendar.weeks
      .flatMap((week) => week.contributionDays ?? [])
      .filter(
        (day) =>
          typeof day?.date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
          typeof day.contributionCount === "number" &&
          Number.isSafeInteger(day.contributionCount) &&
          day.contributionCount >= 0,
      )
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    const days = flattened.slice(-365).map((day) => ({
      date: day.date,
      value: day.contributionCount,
    }));

    const totalStars = (repositories.nodes ?? []).reduce((sum, node) => {
      if (
        !node ||
        typeof node.stargazerCount !== "number" ||
        !Number.isSafeInteger(node.stargazerCount) ||
        node.stargazerCount < 0
      ) {
        return sum;
      }
      return sum + node.stargazerCount;
    }, 0);

    const publicRepos =
      typeof repositories.totalCount === "number" &&
      Number.isSafeInteger(repositories.totalCount) &&
      repositories.totalCount >= 0
        ? repositories.totalCount
        : 0;

    const totalContributions =
      typeof calendar.totalContributions === "number" &&
      Number.isSafeInteger(calendar.totalContributions) &&
      calendar.totalContributions >= 0
        ? calendar.totalContributions
        : days.reduce((sum, day) => sum + day.value, 0);

    return {
      username,
      totalContributions,
      currentStreak: currentStreak(days),
      longestStreak: longestStreak(days),
      publicRepos,
      totalStars,
      days,
    };
  } catch (error) {
    console.error(
      "GitHub activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}
