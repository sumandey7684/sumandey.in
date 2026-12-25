"use client";

import { useEffect, useMemo, useState } from "react";
import type { NeonAnalyticsSnapshot } from "@/lib/visitor-counter/types";

type AnalyticsData = NeonAnalyticsSnapshot;

type LoadState =
  | { status: "loading"; data: AnalyticsData | null }
  | { status: "ready"; data: AnalyticsData }
  | { status: "error"; data: AnalyticsData | null; message: string };

const numberFormatter = new Intl.NumberFormat("en-US");
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Asia/Kolkata",
});
const relativeFormatter = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00+05:30`));
}

function formatRelativeTime(value: string) {
  const elapsedSeconds = (Date.now() - new Date(value).getTime()) / 1000;
  if (elapsedSeconds < 60) return relativeFormatter.format(-Math.max(1, Math.floor(elapsedSeconds)), "second");
  const elapsedMinutes = elapsedSeconds / 60;
  if (elapsedMinutes < 60) return relativeFormatter.format(-Math.floor(elapsedMinutes), "minute");
  const elapsedHours = elapsedMinutes / 60;
  if (elapsedHours < 24) return relativeFormatter.format(-Math.floor(elapsedHours), "hour");
  return relativeFormatter.format(-Math.floor(elapsedHours / 24), "day");
}

async function fetchAnalytics(signal: AbortSignal) {
  const response = await fetch("/api/analytics?range=7", {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    let message = "Analytics are unavailable right now.";
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string") message = payload.error;
    } catch {
      // Keep the generic message when the response is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as AnalyticsData;
}

const worldPaths = [
  "M5 30 10 27 14 28 17 25 22 26 25 30 30 31 33 36 31 40 27 39 25 43 21 42 18 38 14 38 11 34 7 34Z",
  "M27 43 32 42 35 45 37 51 35 56 32 59 30 55 31 50 28 47Z",
  "M47 27 52 25 57 27 61 25 67 27 70 30 75 29 80 32 88 31 95 35 93 40 88 39 84 42 79 40 75 44 71 43 69 47 64 46 61 42 57 42 54 38 49 38Z",
  "M55 47 61 46 65 49 67 55 64 58 63 64 59 69 56 66 57 60 53 56Z",
  "M76 66 81 65 85 68 88 72 86 78 82 77 79 73 75 71Z",
  "M42 22 45 20 48 22 47 25 44 25Z",
] as const;

function VisitorsChart({ data }: { data: AnalyticsData["daily"] }) {
  const width = 620;
  const height = 260;
  const paddingX = 12;
  const paddingY = 22;
  const values = data.map((point) => point.views);
  const maxValue = Math.max(...values, 1);
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? width / 2
        : paddingX + (index / (data.length - 1)) * usableWidth;
    const y = height - paddingY - (point.views / maxValue) * usableHeight;
    return { x, y, point };
  });
  const linePath = points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const areaPath = `${linePath} L${points.at(-1)?.x ?? paddingX},${height - paddingY} L${paddingX},${height - paddingY} Z`;
  const labelIndexes = [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const labelSet = new Set(labelIndexes);
  const peak = points.reduce(
    (highest, point) =>
      point.point.views > highest.point.views ? point : highest,
    points[0] ?? { x: paddingX, y: height - paddingY, point: { date: "", views: 0 } },
  );
  const latest = points.at(-1);

  return (
    <div className="text-blue-500 dark:text-blue-300">
      <svg
        className="h-auto w-full overflow-visible"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Daily page views for the last 7 days"
      >
        <defs>
          <pattern id="analytics-widget-dots" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="currentColor" opacity="0.48" />
          </pattern>
        </defs>
        <line
          x1={paddingX}
          x2={width - paddingX}
          y1={paddingY}
          y2={paddingY}
          stroke="currentColor"
          strokeDasharray="1 7"
          strokeLinecap="round"
          strokeOpacity="0.2"
        />
        <path d={areaPath} fill="currentColor" fillOpacity="0.045" />
        <path d={areaPath} fill="url(#analytics-widget-dots)" opacity="0.72" />
        <path
          d={linePath}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
        {latest && (
          <circle
            cx={latest.x}
            cy={latest.y}
            r="5"
            fill="currentColor"
            stroke="var(--card)"
            strokeWidth="2"
          />
        )}
        {peak && (
          <text
            x={Math.min(Math.max(peak.x, 34), width - 34)}
            y={Math.max(peak.y - 12, 12)}
            fill="currentColor"
            fontSize="12"
            fontWeight="500"
            textAnchor={peak.x > width - 64 ? "end" : "middle"}
          >
            {formatNumber(peak.point.views)}
          </text>
        )}
      </svg>
      <div className="flex justify-between px-1 text-[10px] tabular-nums text-muted-foreground">
        {data.map((point, index) =>
          labelSet.has(index) ? (
            <span key={point.date}>{formatDate(point.date)}</span>
          ) : (
            <span key={point.date} aria-hidden="true" />
          ),
        )}
      </div>
    </div>
  );
}

function LatestVisitMap({ visit }: { visit: AnalyticsData["latestVisit"] }) {
  const hasCoordinates =
    visit?.latitude !== null &&
    visit?.latitude !== undefined &&
    visit?.longitude !== null &&
    visit?.longitude !== undefined;
  const marker = hasCoordinates
    ? {
        x: 50 + (visit.longitude! / 180) * 44,
        y: 50 - (visit.latitude! / 90) * 40,
      }
    : null;
  const location = visit
    ? [visit.city, visit.region, visit.country].filter(Boolean).join(", ") || "Approximate location unavailable"
    : "No visit location available";

  return (
    <div className="flex min-h-full flex-col">
      <div className="relative mt-5 min-h-52 flex-1 overflow-hidden rounded-lg bg-background/20 px-1 py-5 sm:min-h-60">
        <svg
          className="h-full min-h-48 w-full text-foreground/25"
          viewBox="0 0 100 100"
          role="img"
          aria-label="Dotted world map showing the latest visit"
        >
          {worldPaths.map((path) => (
            <path
              key={path}
              d={path}
              fill="none"
              stroke="currentColor"
              strokeDasharray="0.8 2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
            />
          ))}
          {marker && (
            <g
              className="text-blue-500 dark:text-blue-300"
              transform={`translate(${marker.x} ${marker.y})`}
            >
              <circle r="3.4" fill="var(--card)" stroke="currentColor" strokeWidth="0.8" />
              <circle r="1.6" fill="currentColor" />
            </g>
          )}
        </svg>
      </div>
      <div className="mt-4 space-y-1">
        <p className="text-xl font-medium tracking-tight text-foreground">
          {location}
        </p>
        <p className="text-sm text-muted-foreground">
          {visit ? formatRelativeTime(visit.visitedAt) : "Awaiting location data"}
        </p>
      </div>
    </div>
  );
}

function Metric({ label, value, unavailable = false }: { label: string; value: string; unavailable?: boolean }) {
  return (
    <div className="min-w-0 px-5 py-4 sm:px-7 sm:py-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={`mt-2 tabular-nums tracking-tight ${unavailable ? "text-sm text-muted-foreground" : "text-2xl font-medium text-foreground sm:text-3xl"}`}
        title={unavailable ? "The lifetime counter is unavailable" : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

export function AnalyticsWidget() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading", data: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchAnalytics(controller.signal).then(
      (data) => setState({ status: "ready", data }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          data: null,
          message: error instanceof Error ? error.message : "Analytics are unavailable right now.",
        });
      },
    );
    return () => controller.abort();
  }, [reloadKey]);

  const totals = useMemo(() => {
    if (state.status !== "ready") return 0;
    return state.data.daily.reduce((total, point) => total + point.views, 0);
  }, [state]);

  return (
    <section aria-labelledby="analytics-widget-title" className="border-t border-dashed pt-6">
      <h2 id="analytics-widget-title" className="section-heading">
        Visitors
      </h2>

      {state.status === "loading" && (
        <div className="mx-6 mt-4 space-y-4" aria-live="polite" aria-busy="true">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-card" />
          <p className="text-xs text-muted-foreground">Loading traffic…</p>
        </div>
      )}

      {state.status === "error" && (
        <div className="mx-6 mt-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-5" role="alert">
          <p className="text-sm text-destructive">{state.message}</p>
          <button
            type="button"
            onClick={() => {
              setState((current) => ({ status: "loading", data: current.data }));
              setReloadKey((current) => current + 1);
            }}
            className="mt-3 rounded-md border border-border px-3 py-2 text-xs text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry analytics
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <div className="mx-6 mt-4 overflow-hidden rounded-2xl border border-border bg-card">
          <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Metric label="Visitors" value={formatNumber(state.data.uniqueVisitors)} />
            <Metric label="Today" value={formatNumber(state.data.todayVisitors)} />
            <Metric
              label="Total views"
              value={state.data.lifetimeVisits === null ? "Unavailable" : formatNumber(state.data.lifetimeVisits)}
              unavailable={state.data.lifetimeVisits === null}
            />
          </dl>

          <div className="grid grid-cols-1 border-t border-border lg:grid-cols-[1.05fr_0.95fr]">
            <div className="min-w-0 px-5 py-5 sm:px-7 sm:py-6">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Views, last 7 days</p>
                  <p className="mt-2 text-3xl font-medium tracking-tight text-foreground tabular-nums sm:text-4xl">
                    {formatNumber(totals)}
                  </p>
                </div>
              </div>
              <div className="mt-6">
                <VisitorsChart data={state.data.daily} />
              </div>
            </div>
            <div className="min-w-0 border-t border-border px-5 py-5 sm:px-7 sm:py-6 lg:border-l lg:border-t-0">
              <p className="text-sm text-muted-foreground">Latest visit</p>
              <LatestVisitMap visit={state.data.latestVisit} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
