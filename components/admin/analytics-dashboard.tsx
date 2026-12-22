"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AnalyticsBreakdownDimension,
  AnalyticsBreakdownRow,
  AnalyticsSnapshot,
} from "@/lib/analytics/vercel";

type RangeDays = 7 | 30;
type MetricKey = "visitors" | "pageviews";

type LoadState =
  | { status: "loading"; snapshot: AnalyticsSnapshot | null }
  | { status: "ready"; snapshot: AnalyticsSnapshot }
  | { status: "error"; snapshot: AnalyticsSnapshot | null; message: string };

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

function getMetricLabel(metric: MetricKey) {
  return metric === "visitors" ? "visitors" : "page views";
}

async function fetchAnalytics(range: RangeDays, signal: AbortSignal) {
  const response = await fetch(`/api/admin/analytics?range=${range}`, {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    let message = "Unable to load analytics right now.";
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string") message = payload.error;
    } catch {
      // Keep the generic message when the response is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as AnalyticsSnapshot;
}

function TrendChart({
  data,
  metric,
}: {
  data: AnalyticsSnapshot["daily"];
  metric: MetricKey;
}) {
  const width = 640;
  const height = 190;
  const paddingX = 18;
  const paddingY = 20;
  const values = data.map((point) => point[metric]);
  const maxValue = Math.max(...values, 1);
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const points = data.map((point, index) => {
    const x =
      data.length === 1
        ? width / 2
        : paddingX + (index / (data.length - 1)) * usableWidth;
    const y = height - paddingY - (point[metric] / maxValue) * usableHeight;
    return { x, y, point };
  });
  const linePath = points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const areaPath = `${linePath} L${points.at(-1)?.x ?? paddingX},${height - paddingY} L${paddingX},${height - paddingY} Z`;
  const labelIndexes = [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const labelSet = new Set(labelIndexes);

  return (
    <div className="space-y-3">
      <svg
        className="h-auto w-full overflow-visible"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${metric === "visitors" ? "Daily visitors" : "Daily page views"} trend for the selected UTC range`}
      >
        <line
          x1={paddingX}
          x2={width - paddingX}
          y1={height - paddingY}
          y2={height - paddingY}
          stroke="currentColor"
          strokeOpacity="0.16"
        />
        <path d={areaPath} fill="currentColor" fillOpacity="0.08" />
        <path
          d={linePath}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        {points.map(({ x, y, point }) => (
          <circle
            key={point.date}
            cx={x}
            cy={y}
            r="3"
            fill="currentColor"
            className="motion-reduce:hidden"
          />
        ))}
      </svg>
      <div className="flex justify-between px-1 text-[10px] text-slate-400">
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

function TrendPanel({
  data,
  metric,
  title,
}: {
  data: AnalyticsSnapshot["daily"];
  metric: MetricKey;
  title: string;
}) {
  const hasTraffic = data.some((point) => point[metric] > 0);

  return (
    <section className="border border-white/10 bg-white/2.5 p-4 sm:p-5">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-slate-100">{title}</h2>
        <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          UTC
        </span>
      </div>
      {hasTraffic ? (
        <div className="text-blue-300">
          <TrendChart data={data} metric={metric} />
        </div>
      ) : (
        <div className="flex min-h-[190px] items-center justify-center border border-dashed border-white/10 text-sm text-slate-500">
          No {getMetricLabel(metric)} recorded in this range.
        </div>
      )}
    </section>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6" aria-live="polite" aria-busy="true">
      <div className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-3 bg-[#11161d] p-4 sm:p-5">
            <div className="h-3 w-24 bg-white/10" />
            <div className="h-8 w-20 bg-white/10" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-[280px] border border-white/10 bg-white/2.5" />
        <div className="h-[280px] border border-white/10 bg-white/2.5" />
      </div>
      <p className="text-sm text-slate-400">Loading portfolio traffic…</p>
    </div>
  );
}

function SummaryMetrics({ snapshot }: { snapshot: AnalyticsSnapshot }) {
  const metrics = [
    ["Total Visitors", snapshot.totals.visitors],
    ["Page Views", snapshot.totals.pageviews],
    ["Today’s Visitors", snapshot.today.visitors],
    ["Today’s Page Views", snapshot.today.pageviews],
  ] as const;

  return (
    <dl className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([label, value]) => (
        <div key={label} className="bg-[#11161d] p-4 sm:p-5">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            {label}
          </dt>
          <dd className="mt-2 text-2xl font-medium tracking-tight text-slate-100">
            {formatNumber(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BreakdownPanel<D extends AnalyticsBreakdownDimension>({
  dimension,
  rows,
  title,
}: {
  dimension: D;
  rows: AnalyticsBreakdownRow<D>[];
  title: string;
}) {
  const hasRows = rows.length > 0;

  return (
    <section className="bg-[#11161d] p-4 sm:p-5" aria-labelledby={`${dimension}-heading`}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 id={`${dimension}-heading`} className="text-sm font-medium text-slate-100">
          {title}
        </h3>
        <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Top 10
        </span>
      </div>
      {hasRows ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[280px] border-collapse text-left text-sm">
            <caption className="sr-only">
              {title} with visitors and page views
            </caption>
            <thead className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
              <tr className="border-b border-white/10">
                <th scope="col" className="pb-3 pr-3 font-medium">
                  Label
                </th>
                <th scope="col" className="pb-3 text-right font-medium">
                  Visitors
                </th>
                <th scope="col" className="pb-3 pl-3 text-right font-medium">
                  Page views
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const label = row[dimension];
                return (
                  <tr key={`${label}-${index}`} className="border-b border-white/5 last:border-0">
                    <th
                      scope="row"
                      className="max-w-[180px] truncate py-3 pr-3 font-normal text-slate-300"
                      title={label}
                    >
                      {label}
                    </th>
                    <td className="py-3 text-right tabular-nums text-slate-400">
                      {formatNumber(row.visitors)}
                    </td>
                    <td className="py-3 pl-3 text-right tabular-nums text-slate-400">
                      {formatNumber(row.pageviews)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-4 text-sm text-slate-500">
          No {title.toLowerCase()} recorded in this range.
        </p>
      )}
    </section>
  );
}

function BreakdownSections({
  breakdowns,
}: {
  breakdowns: AnalyticsSnapshot["breakdowns"];
}) {
  return (
    <section className="border border-white/10" aria-labelledby="traffic-breakdowns-heading">
      <div className="border-b border-white/10 px-4 py-4 sm:px-5">
        <h2 id="traffic-breakdowns-heading" className="text-sm font-medium text-slate-100">
          Traffic breakdowns
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          The most common pages, sources, devices and countries in the selected UTC range.
        </p>
      </div>
      <div className="grid gap-px bg-white/10 sm:grid-cols-2">
        <BreakdownPanel dimension="requestPath" rows={breakdowns.pages} title="Top pages" />
        <BreakdownPanel
          dimension="referrerHostname"
          rows={breakdowns.referrers}
          title="Referrers"
        />
        <BreakdownPanel dimension="deviceType" rows={breakdowns.devices} title="Devices" />
        <BreakdownPanel dimension="country" rows={breakdowns.countries} title="Countries" />
      </div>
    </section>
  );
}

function DailyBreakdown({ data }: { data: AnalyticsSnapshot["daily"] }) {
  const hasTraffic = data.some(
    (point) => point.visitors > 0 || point.pageviews > 0,
  );

  return (
    <section className="border border-white/10 bg-white/2.5">
      <div className="border-b border-white/10 px-4 py-4 sm:px-5">
        <h2 className="text-sm font-medium text-slate-100">Daily breakdown</h2>
        <p className="mt-1 text-xs text-slate-500">
          Production traffic grouped by UTC day.
        </p>
      </div>
      {hasTraffic ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[360px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Daily visitors and page views for the selected range
            </caption>
            <thead className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
              <tr className="border-b border-white/10">
                <th scope="col" className="px-4 py-3 font-medium sm:px-5">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium sm:px-5">
                  Visitors
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium sm:px-5">
                  Page views
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((point) => (
                <tr key={point.date} className="border-b border-white/5 last:border-0">
                  <th scope="row" className="px-4 py-3 font-normal text-slate-300 sm:px-5">
                    {formatDate(point.date)}
                  </th>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-400 sm:px-5">
                    {formatNumber(point.visitors)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-400 sm:px-5">
                    {formatNumber(point.pageviews)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-4 py-8 text-sm text-slate-500 sm:px-5">
          No production traffic is available for this range.
        </p>
      )}
    </section>
  );
}

export function AnalyticsDashboard() {
  const [range, setRange] = useState<RangeDays>(7);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<LoadState>({
    status: "loading",
    snapshot: null,
  });
  const cacheRef = useRef(new Map<RangeDays, AnalyticsSnapshot>());
  const inFlightRef = useRef(new Map<RangeDays, Promise<AnalyticsSnapshot>>());

  useEffect(() => {
    const cached = cacheRef.current.get(range);
    if (cached) {
      setState({ status: "ready", snapshot: cached });
      return;
    }

    let active = true;
    let request = inFlightRef.current.get(range);

    if (!request) {
      request = fetchAnalytics(range, new AbortController().signal);
      inFlightRef.current.set(range, request);
      void request.then(
        () => {
          if (inFlightRef.current.get(range) === request) {
            inFlightRef.current.delete(range);
          }
        },
        () => {
          if (inFlightRef.current.get(range) === request) {
            inFlightRef.current.delete(range);
          }
        },
      );
    }

    setState((current) => ({ status: "loading", snapshot: current.snapshot }));

    request
      .then((snapshot) => {
        if (!active) return;
        cacheRef.current.set(range, snapshot);
        setState({ status: "ready", snapshot });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          snapshot: null,
          message:
            error instanceof Error
              ? error.message
              : "Unable to load analytics right now.",
        });
      });

    return () => {
      active = false;
    };
  }, [range, reloadKey]);

  const rangeLabel = useMemo(
    () => (range === 7 ? "last 7 days" : "last 30 days"),
    [range],
  );

  return (
    <main className="min-h-screen bg-[#11161d] px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-blue-300/80">
              Private / portfolio
            </p>
            <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
              Analytics
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              A quiet view of portfolio traffic.
            </p>
          </div>
          <label className="flex items-center gap-3 text-xs text-slate-400">
            <span>Range</span>
            <select
              value={range}
              onChange={(event) => setRange(Number(event.target.value) as RangeDays)}
              className="h-9 rounded-md border border-white/15 bg-white/6 px-3 text-sm text-slate-100 outline-none transition-colors hover:border-blue-300/60 focus-visible:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-300/40"
              aria-label="Analytics date range"
            >
              <option value="7" className="bg-[#11161d]">
                7 Days
              </option>
              <option value="30" className="bg-[#11161d]">
                30 Days
              </option>
            </select>
          </label>
        </header>

        <div className="mt-7">
          {state.status === "loading" && <LoadingState />}
          {state.status === "error" && (
            <section
              className="border border-red-300/20 bg-red-300/6 p-5"
              role="alert"
            >
              <h2 className="text-sm font-medium text-red-100">
                Analytics unavailable
              </h2>
              <p className="mt-2 max-w-xl text-sm text-red-100/70">
                {state.message}
              </p>
              <button
                type="button"
                onClick={() => {
                  cacheRef.current.delete(range);
                  setReloadKey((current) => current + 1);
                }}
                className="mt-4 rounded-md border border-red-200/30 px-3 py-2 text-xs font-medium text-red-50 transition-colors hover:bg-red-100/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/70"
              >
                Retry {rangeLabel}
              </button>
            </section>
          )}
          {state.status === "ready" && (
            <div className="space-y-6">
              <SummaryMetrics snapshot={state.snapshot} />
              <div className="grid gap-4 lg:grid-cols-2">
                <TrendPanel
                  data={state.snapshot.daily}
                  metric="visitors"
                  title="Daily visitors"
                />
                <TrendPanel
                  data={state.snapshot.daily}
                  metric="pageviews"
                  title="Daily page views"
                />
              </div>
              <BreakdownSections breakdowns={state.snapshot.breakdowns} />
              <DailyBreakdown data={state.snapshot.daily} />
              <p className="text-xs text-slate-500">
                Data window: {formatDate(state.snapshot.since.slice(0, 10))} — {formatDate(state.snapshot.until.slice(0, 10))} UTC
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
