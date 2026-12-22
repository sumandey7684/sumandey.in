"use client";

import { useEffect, useState } from "react";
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
  timeZone: "UTC",
});

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

async function fetchAnalytics(signal: AbortSignal) {
  const response = await fetch("/api/analytics?range=30", {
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

  return (await response.json()) as NeonAnalyticsSnapshot;
}

function VisitorsChart({ data }: { data: NeonAnalyticsSnapshot["daily"] }) {
  const width = 720;
  const height = 188;
  const paddingX = 18;
  const paddingY = 22;
  const values = data.map((point) => point.visitors);
  const maxValue = Math.max(...values, 1);
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? width / 2
        : paddingX + (index / (data.length - 1)) * usableWidth;
    const y = height - paddingY - (point.visitors / maxValue) * usableHeight;
    return { x, y, point };
  });
  const linePath = points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const areaPath = `${linePath} L${points.at(-1)?.x ?? paddingX},${height - paddingY} L${paddingX},${height - paddingY} Z`;
  const labelIndexes = [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const labelSet = new Set(labelIndexes);
  const latest = points.at(-1);
  const peak = points.reduce(
    (highest, point) =>
      point.point.visitors > highest.point.visitors ? point : highest,
    points[0] ?? { x: paddingX, y: height - paddingY, point: { date: "", visitors: 0 } },
  );

  return (
    <div className="text-blue-600 dark:text-blue-300">
      <svg
        className="h-auto w-full overflow-visible"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Visitors per day for the last 30 UTC days"
      >
        <defs>
          <pattern id="analytics-widget-dots" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="currentColor" opacity="0.42" />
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
          strokeWidth="2.25"
        />
        {latest && (
          <circle
            cx={latest.x}
            cy={latest.y}
            r="4"
            fill="currentColor"
            stroke="var(--background)"
            strokeWidth="2"
          />
        )}
        {peak && (
          <text
            x={Math.min(Math.max(peak.x, 34), width - 34)}
            y={Math.max(peak.y - 12, 12)}
            fill="currentColor"
            fontSize="11"
            fontWeight="500"
            textAnchor={peak.x > width - 64 ? "end" : "middle"}
          >
            {formatNumber(peak.point.visitors)}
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

function Metric({
  label,
  value,
  unavailable = false,
}: {
  label: string;
  value: string;
  unavailable?: boolean;
}) {
  return (
    <div className="min-w-0 px-5 py-5 sm:px-7 sm:py-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={`mt-3 tabular-nums tracking-tight ${unavailable ? "text-sm text-muted-foreground" : "text-3xl font-medium text-foreground sm:text-4xl"}`}
        title={unavailable ? "The lifetime counter is unavailable" : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

export function AnalyticsWidget() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<LoadState>({
    status: "loading",
    data: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    fetchAnalytics(controller.signal).then(
      (data) => setState({ status: "ready", data }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          data: null,
          message:
            error instanceof Error
              ? error.message
              : "Analytics are unavailable right now.",
        });
      },
    );

    return () => controller.abort();
  }, [reloadKey]);

  return (
    <section
      aria-labelledby="analytics-widget-title"
      className="border-t border-dashed pt-6"
    >
      <h2
        id="analytics-widget-title"
        className="section-heading"
      >
        This site, last 30 days
      </h2>

      {state.status === "loading" && (
        <div className="space-y-4" aria-live="polite" aria-busy="true">
          <div className="h-24 rounded-xl border border-border bg-card" />
          <p className="text-xs text-muted-foreground">Loading traffic…</p>
        </div>
      )}

      {state.status === "error" && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-5" role="alert">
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
        <div className="mx-6 mt-4 overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="min-w-0 px-5 py-5 sm:border-r sm:border-border sm:px-7 sm:py-6">
              <p className="text-sm text-muted-foreground">Visitors</p>
              <div className="mt-3 flex items-baseline gap-3">
                <p className="text-3xl font-medium tracking-tight text-foreground tabular-nums sm:text-4xl">
                  {formatNumber(state.data.uniqueVisitors)}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatNumber(state.data.todayVisitors)} today
                </p>
              </div>
            </div>
            <Metric
              label="Views"
              value={
                state.data.lifetimeVisits === null
                  ? "Unavailable"
                  : formatNumber(state.data.lifetimeVisits)
              }
              unavailable={state.data.lifetimeVisits === null}
            />
          </div>

          <div className="border-t border-border px-4 py-5 sm:px-7 sm:py-6">
            <div className="mb-5 text-sm text-muted-foreground">Visitors per day</div>
            <VisitorsChart data={state.data.daily} />
          </div>
        </div>
      )}
    </section>
  );
}
