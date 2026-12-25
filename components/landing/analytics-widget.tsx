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


function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00+05:30`));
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

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) return "";

  let path = `M${points[0].x},${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const previous = points[index - 1] ?? current;
    const following = points[index + 2] ?? next;
    const controlOneX = current.x + (next.x - previous.x) / 6;
    const controlOneY = current.y + (next.y - previous.y) / 6;
    const controlTwoX = next.x - (following.x - current.x) / 6;
    const controlTwoY = next.y - (following.y - current.y) / 6;
    path += ` C${controlOneX},${controlOneY} ${controlTwoX},${controlTwoY} ${next.x},${next.y}`;
  }
  return path;
}

function VisitorsChart({ data }: { data: AnalyticsData["daily"] }) {
  const width = 620;
  const height = 270;
  const paddingX = 10;
  const chartTop = 34;
  const chartBottom = 238;
  const values = data.map((point) => point.visitors);
  const maxValue = Math.max(...values, 1);
  const usableWidth = width - paddingX * 2;
  const usableHeight = chartBottom - chartTop;
  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? width / 2
        : paddingX + (index / (data.length - 1)) * usableWidth;
    const y = chartBottom - (point.visitors / maxValue) * usableHeight;
    return { x, y, point };
  });
  const linePath = smoothPath(points);
  const areaPath = `${linePath} L${points.at(-1)?.x ?? paddingX},${chartBottom} L${paddingX},${chartBottom} Z`;
  const labelIndexes = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);
  const peak = points.reduce(
    (highest, point) => (point.point.visitors > highest.point.visitors ? point : highest),
    points[0] ?? { x: paddingX, y: chartBottom, point: { date: "", visitors: 0 } },
  );
  const latest = points.at(-1);

  return (
    <div className="text-blue-500 dark:text-blue-300">
      <svg
        className="h-[220px] w-full overflow-visible sm:h-[280px] lg:h-[180px]"
        preserveAspectRatio="none"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Daily unique visitors for the last 7 days"
      >
        <defs>
          <pattern id="analytics-widget-dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect x="1" y="1" width="2.2" height="2.2" rx="0.35" fill="currentColor" opacity="0.66" />
            <rect x="5" y="5" width="2.2" height="2.2" rx="0.35" fill="currentColor" opacity="0.38" />
          </pattern>
          <linearGradient id="analytics-widget-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.08" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.015" />
          </linearGradient>
        </defs>
        <line
          x1={paddingX}
          x2={width - paddingX}
          y1={chartTop}
          y2={chartTop}
          stroke="currentColor"
          strokeDasharray="1 7"
          strokeLinecap="round"
          strokeOpacity="0.18"
        />
        <path d={areaPath} fill="url(#analytics-widget-area)" />
        <path d={areaPath} fill="url(#analytics-widget-dots)" opacity="0.86" />
        <path
          d={linePath}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
        {points.map(({ x, y, point }) => (
          <circle
            key={point.date}
            cx={x}
            cy={y}
            r="3.1"
            fill="currentColor"
            stroke="var(--card)"
            strokeWidth="1.6"
          />
        ))}
        <text
          x={Math.min(Math.max(peak.x, 34), width - 34)}
          y={Math.max(peak.y - 12, 16)}
          fill="currentColor"
          fontSize="12"
          fontWeight="500"
          textAnchor={peak.x > width - 64 ? "end" : "middle"}
        >
          {formatNumber(peak.point.visitors)}
        </text>
        {latest && (
          <text
            x={Math.min(Math.max(latest.x - 5, 52), width - 12)}
            y={Math.min(latest.y - 12, chartBottom - 8)}
            fill="currentColor"
            fontSize="12"
            textAnchor="end"
          >
            {formatNumber(latest.point.visitors)} today
          </text>
        )}
        <line
          x1={paddingX}
          x2={width - paddingX}
          y1={chartBottom}
          y2={chartBottom}
          stroke="currentColor"
          strokeOpacity="0.1"
        />
      </svg>
      <div className="flex justify-between px-0.5 text-[10px] tabular-nums text-muted-foreground">
        {data.map((point, index) =>
          labelIndexes.has(index) ? (
            <span key={point.date}>{formatDate(point.date)}</span>
          ) : (
            <span key={point.date} aria-hidden="true" />
          ),
        )}
      </div>
    </div>
  );
}


function Metric({ label, value, unavailable = false }: { label: string; value: string; unavailable?: boolean }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5">
      <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
      <dd
        className={`mt-1 tabular-nums tracking-tight ${unavailable ? "text-xs text-muted-foreground" : "text-xl font-medium text-foreground sm:text-2xl"}`}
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
    return state.data.daily.reduce((total, point) => total + point.visitors, 0);
  }, [state]);

  return (
    <section
      aria-labelledby="analytics-widget-title"
      className="border-t border-dashed pt-6"
    >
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
        <>
          <dl className="mx-4 mt-4 grid grid-cols-3 sm:mx-6 divide-x divide-border rounded-xl border border-border bg-card">
            <Metric label="Visitors" value={formatNumber(state.data.uniqueVisitors)} />
            <Metric label="Today" value={formatNumber(state.data.todayVisitors)} />
            <Metric
              label="Total views"
              value={state.data.lifetimeVisits === null ? "Unavailable" : formatNumber(state.data.lifetimeVisits)}
              unavailable={state.data.lifetimeVisits === null}
            />
          </dl>

          <div className="mx-4 mt-3 overflow-hidden rounded-2xl sm:mx-6 border border-border bg-card lg:h-[321.75px]">
            <div className="min-w-0 px-5 py-5 sm:px-7 sm:py-6 lg:h-full lg:min-h-0 lg:py-[18px]">
              <p className="text-sm text-muted-foreground">Visitors, last 7 days</p>
              <p className="mt-2 text-3xl font-medium tracking-tight text-foreground tabular-nums sm:text-4xl">
                {formatNumber(totals)}
              </p>
              <div className="mt-4">
                <VisitorsChart data={state.data.daily} />
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
