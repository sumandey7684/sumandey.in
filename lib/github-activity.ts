import "server-only";

import { personalClientConfig } from "@/config/site-client";
import {
  GITHUB_ACTIVITY_QUERY,
  GITHUB_ACTIVITY_REVALIDATE_SECONDS,
  parseGithubActivityResponse,
  type GithubActivity,
  type GithubActivityGraphQLResponse,
} from "@/lib/github-activity-data";

export type { GithubActivity } from "@/lib/github-activity-data";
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

export async function getGithubActivity(): Promise<GithubActivity | null> {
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
      body: JSON.stringify({
        query: GITHUB_ACTIVITY_QUERY,
        variables: { login: username },
      }),
      next: { revalidate: GITHUB_ACTIVITY_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error("GitHub activity request failed:", response.status);
      return null;
    }

    const json = (await response.json()) as GithubActivityGraphQLResponse;
    const activity = parseGithubActivityResponse(json, username);
    if (!activity) {
      console.error(
        json.errors?.length
          ? "GitHub activity GraphQL errors."
          : "GitHub activity response missing calendar or repositories.",
      );
      return null;
    }

    return activity;
  } catch (error) {
    console.error(
      "GitHub activity request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}
