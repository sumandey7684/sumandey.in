import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  GITHUB_ACTIVITY_QUERY,
  GITHUB_ACTIVITY_REVALIDATE_SECONDS,
  buildHeatmapDays,
  parseGithubActivityResponse,
  resolveTotalContributions,
  type GithubActivityGraphQLResponse,
} from "@/lib/github-activity-data";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const fetchModulePath = path.resolve(currentDir, "../github-activity.ts");

function weekWithDays(
  days: { date: string; contributionCount: number }[],
): { contributionDays: { date: string; contributionCount: number }[] } {
  return { contributionDays: days };
}

describe("GitHub activity contribution total", () => {
  it("uses a 15-minute revalidate and a stable query without from/to timestamps", () => {
    assert.equal(GITHUB_ACTIVITY_REVALIDATE_SECONDS, 900);

    const source = readFileSync(fetchModulePath, "utf8");
    assert.match(source, /revalidate:\s*GITHUB_ACTIVITY_REVALIDATE_SECONDS/);
    assert.doesNotMatch(source, /revalidate:\s*3600/);

    assert.match(GITHUB_ACTIVITY_QUERY, /contributionCalendar/);
    assert.match(GITHUB_ACTIVITY_QUERY, /totalContributions/);
    assert.doesNotMatch(GITHUB_ACTIVITY_QUERY, /\$from|\$to|from:|to:/);
    // Profile figure is calendar totalContributions, not commit-only.
    assert.doesNotMatch(GITHUB_ACTIVITY_QUERY, /totalCommitContributions/);
  });

  it("prefers contributionCalendar.totalContributions over summing day cells", () => {
    const days = [
      { date: "2026-12-12", value: 6 },
      { date: "2026-12-13", value: 35 },
      { date: "2026-12-14", value: 3 },
      { date: "2026-12-15", value: 3 },
    ];

    assert.equal(resolveTotalContributions(1840, days), 1840);
    assert.equal(resolveTotalContributions(1805, days), 1805);

    // Regression: a stale payload that omitted Dec 13's 35 contributions
    // produced 1805 while GitHub's live calendar total was 1840.
    assert.equal(1840 - 35, 1805);
    assert.equal(
      resolveTotalContributions(
        1840,
        days.filter((day) => day.date !== "2026-12-13"),
      ),
      1840,
    );
  });

  it("falls back to summing heatmap days when calendar total is missing or invalid", () => {
    const days = [
      { date: "2026-12-13", value: 35 },
      { date: "2026-12-14", value: 3 },
    ];
    assert.equal(resolveTotalContributions(undefined, days), 38);
    assert.equal(resolveTotalContributions(-1, days), 38);
    assert.equal(resolveTotalContributions(1.5, days), 38);
  });

  it("parses a full GraphQL payload using calendar totalContributions", () => {
    const payload: GithubActivityGraphQLResponse = {
      data: {
        user: {
          repositories: {
            totalCount: 2,
            nodes: [{ stargazerCount: 4 }, { stargazerCount: 1 }],
          },
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: 1840,
              weeks: [
                weekWithDays([
                  { date: "2025-12-14", contributionCount: 0 },
                  { date: "2025-12-15", contributionCount: 0 },
                ]),
                weekWithDays([
                  { date: "2026-12-09", contributionCount: 50 },
                  { date: "2026-12-10", contributionCount: 24 },
                  { date: "2026-12-11", contributionCount: 7 },
                  { date: "2026-12-12", contributionCount: 6 },
                  { date: "2026-12-13", contributionCount: 35 },
                  { date: "2026-12-14", contributionCount: 3 },
                  { date: "2026-12-15", contributionCount: 3 },
                ]),
              ],
            },
          },
        },
      },
    };

    const activity = parseGithubActivityResponse(payload, "sumandey7684");
    assert.ok(activity);
    assert.equal(activity.username, "sumandey7684");
    assert.equal(activity.totalContributions, 1840);
    assert.equal(activity.publicRepos, 2);
    assert.equal(activity.totalStars, 5);
    assert.equal(
      activity.days.find((day) => day.date === "2026-12-13")?.value,
      35,
    );
  });

  it("returns null for GraphQL errors or malformed payloads", () => {
    assert.equal(
      parseGithubActivityResponse(
        { errors: [{ message: "boom" }] },
        "sumandey7684",
      ),
      null,
    );
    assert.equal(
      parseGithubActivityResponse({ data: { user: null } }, "sumandey7684"),
      null,
    );
    assert.equal(
      parseGithubActivityResponse(
        {
          data: {
            user: {
              repositories: { totalCount: 1, nodes: [] },
              contributionsCollection: {
                contributionCalendar: { totalContributions: 10, weeks: [] },
              },
            },
          },
        },
        "sumandey7684",
      ),
      null,
    );
  });

  it("builds heatmap days without double-counting and keeps the trailing window", () => {
    const weeks = [
      weekWithDays([
        { date: "2025-12-13", contributionCount: 9 },
        { date: "2025-12-14", contributionCount: 1 },
      ]),
      weekWithDays([
        { date: "2026-12-14", contributionCount: 3 },
        { date: "2026-12-15", contributionCount: 3 },
      ]),
    ];

    const days = buildHeatmapDays(weeks, 3);
    assert.deepEqual(days, [
      { date: "2025-12-14", value: 1 },
      { date: "2026-12-14", value: 3 },
      { date: "2026-12-15", value: 3 },
    ]);
    assert.equal(
      days.reduce((sum, day) => sum + day.value, 0),
      7,
    );
  });
});
