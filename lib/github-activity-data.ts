export type GithubActivity = {
  username: string;
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  publicRepos: number;
  totalStars: number;
  days: { date: string; value: number }[];
};

/**
 * Matches AGENTS.md: GitHub contributions use a 15-minute revalidation
 * interval with a stable GraphQL body (no per-render timestamps).
 */
export const GITHUB_ACTIVITY_REVALIDATE_SECONDS = 900;

/**
 * Profile-parity query: GitHub's "contributions in the last year" figure is
 * `contributionCalendar.totalContributions` for the default window (from/to
 * omitted). That total includes commits, issues, PRs, reviews, repo creates,
 * and opted-in private/restricted contributions. It is not
 * `totalCommitContributions`.
 */
export const GITHUB_ACTIVITY_QUERY = `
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

export type GithubActivityGraphQLResponse = {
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

export function currentStreak(days: { date: string; value: number }[]): number {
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

export function longestStreak(days: { date: string; value: number }[]): number {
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

/**
 * Builds heatmap days from the contribution calendar while preserving
 * chronological order. Keeps the trailing year window used by the UI.
 */
export function buildHeatmapDays(
  weeks: { contributionDays: ContributionDay[] }[],
  windowDays = 365,
): { date: string; value: number }[] {
  const flattened = weeks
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

  return flattened.slice(-windowDays).map((day) => ({
    date: day.date,
    value: day.contributionCount,
  }));
}

/**
 * Resolves the profile contribution total.
 *
 * Prefer GitHub's `contributionCalendar.totalContributions` (same metric as
 * the profile "contributions in the last year" label). Fall back to summing
 * heatmap days only when that field is missing or malformed.
 */
export function resolveTotalContributions(
  calendarTotal: unknown,
  days: { date: string; value: number }[],
): number {
  if (
    typeof calendarTotal === "number" &&
    Number.isSafeInteger(calendarTotal) &&
    calendarTotal >= 0
  ) {
    return calendarTotal;
  }
  return days.reduce((sum, day) => sum + day.value, 0);
}

export function parseGithubActivityResponse(
  json: GithubActivityGraphQLResponse,
  username: string,
): GithubActivity | null {
  if (json.errors?.length) {
    return null;
  }

  const user = json.data?.user;
  const calendar = user?.contributionsCollection?.contributionCalendar;
  const repositories = user?.repositories;
  if (!calendar?.weeks?.length || !repositories) {
    return null;
  }

  const days = buildHeatmapDays(calendar.weeks);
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

  return {
    username,
    totalContributions: resolveTotalContributions(
      calendar.totalContributions,
      days,
    ),
    currentStreak: currentStreak(days),
    longestStreak: longestStreak(days),
    publicRepos,
    totalStars,
    days,
  };
}
