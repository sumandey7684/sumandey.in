import "server-only";

import { personalClientConfig } from "@/config/site-client";
import {
  GITHUB_ACTIVITY_QUERY,
  GITHUB_ACTIVITY_YEARS_QUERY,
  GITHUB_ACTIVITY_REVALIDATE_SECONDS,
  parseGithubActivityResponse,
  parseGithubActivityYearsResponse,
  type GithubActivity,
  type GithubActivityByYear,
  type GithubActivityGraphQLResponse,
  type GithubActivityYearsGraphQLResponse,
} from "@/lib/github-activity-data";

export type { GithubActivity, GithubActivityByYear } from "@/lib/github-activity-data";
export {
  GITHUB_ACTIVITY_QUERY,
  GITHUB_ACTIVITY_REVALIDATE_SECONDS,
  buildHeatmapDays,
  currentStreak,
  longestStreak,
  parseGithubActivityResponse,
  resolveTotalContributions,
} from "@/lib/github-activity-data";

const GITHUB_GRAPHQL_API = "https://api.github.com/graphql";

async function fetchGithubActivity<T>(
  query: string,
): Promise<T | null> {
  const token = process.env.GITHUB_TOKEN;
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
      body: JSON.stringify({ query, variables: { login: username } }),
      next: { revalidate: GITHUB_ACTIVITY_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error("GitHub activity request failed:", response.status);
      return null;
    }

    return (await response.json()) as T;
  } catch (error) {
    console.error(
      "GitHub activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}

export async function getGithubActivity(): Promise<GithubActivity | null> {
  const username = personalClientConfig.githubUsername;
  const json = await fetchGithubActivity<GithubActivityGraphQLResponse>(GITHUB_ACTIVITY_QUERY);
  const activity = json && parseGithubActivityResponse(json, username);
  if (!activity) {
    if (json?.errors?.length) console.error("GitHub activity GraphQL errors.");
    return null;
  }
  return activity;
}

export async function getGithubActivityByYear(): Promise<GithubActivityByYear | null> {
  const username = personalClientConfig.githubUsername;
  const json = await fetchGithubActivity<GithubActivityYearsGraphQLResponse>(GITHUB_ACTIVITY_YEARS_QUERY);
  const activity = json && parseGithubActivityYearsResponse(json, username);
  if (!activity) {
    if (json?.errors?.length) console.error("GitHub activity GraphQL errors.");
    return null;
  }
  return activity;
}
