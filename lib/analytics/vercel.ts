const VERCEL_ANALYTICS_BASE_URL =
  "https://api.vercel.com/v1/query/web-analytics";
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 60_000;

export type AnalyticsRangeDays = 7 | 30;

export interface AnalyticsMetricPoint {
  date: string;
  visitors: number;
  pageviews: number;
}

export interface AnalyticsSnapshot {
  rangeDays: AnalyticsRangeDays;
  timezone: "UTC";
  since: string;
  until: string;
  totals: {
    visitors: number;
    pageviews: number;
  };
  today: {
    visitors: number;
    pageviews: number;
  };
  daily: AnalyticsMetricPoint[];
}

export class AnalyticsConfigurationError extends Error {
  constructor() {
    super("Vercel Analytics is not configured.");
    this.name = "AnalyticsConfigurationError";
  }
}

export class VercelAnalyticsError extends Error {
  readonly status: number;
  readonly retryAfter?: string;

  constructor(status: number, retryAfter?: string) {
    super("Vercel Analytics request failed.");
    this.name = "VercelAnalyticsError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

type CacheEntry = {
  expiresAt: number;
  value?: AnalyticsSnapshot;
  pending?: Promise<AnalyticsSnapshot>;
};

const cache = new Map<AnalyticsRangeDays, CacheEntry>();

function isPlaceholder(value: string) {
  return value.startsWith("your_") || value === "your-token";
}

function getConfig() {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;

  if (
    !token ||
    !projectId ||
    isPlaceholder(token) ||
    isPlaceholder(projectId)
  ) {
    throw new AnalyticsConfigurationError();
  }

  return { token, projectId };
}

function getRangeDates(rangeDays: AnalyticsRangeDays) {
  const untilDate = new Date();
  const todayStart = new Date(
    Date.UTC(
      untilDate.getUTCFullYear(),
      untilDate.getUTCMonth(),
      untilDate.getUTCDate(),
    ),
  );
  const sinceDate = new Date(todayStart);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - (rangeDays - 1));

  return {
    since: sinceDate.toISOString(),
    until: untilDate.toISOString(),
    sinceDate,
    todayDate: todayStart,
  };
}

function buildQuery(
  config: { projectId: string },
  dates: { since: string; until: string },
  extra: Record<string, string>,
) {
  const query = new URLSearchParams({
    projectId: config.projectId,
    since: dates.since,
    until: dates.until,
    ...extra,
  });

  return query.toString();
}

async function fetchVercel<T>(
  path: "visits/count" | "visits/aggregate",
  query: string,
  token: string,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${VERCEL_ANALYTICS_BASE_URL}/${path}?${query}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new VercelAnalyticsError(
        response.status,
        response.headers.get("retry-after") ?? undefined,
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof VercelAnalyticsError) throw error;
    throw new VercelAnalyticsError(503);
  } finally {
    clearTimeout(timeout);
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new VercelAnalyticsError(502);
  }
  return value as Record<string, unknown>;
}

function asNonNegativeInteger(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new VercelAnalyticsError(502);
  }
  return value;
}

function parseTotals(payload: unknown) {
  const root = asRecord(payload);
  const data = asRecord(root.data);

  return {
    visitors: asNonNegativeInteger(data.visitors),
    pageviews: asNonNegativeInteger(data.pageviews),
  };
}

function parseAggregateRows(payload: unknown) {
  const root = asRecord(payload);
  if (!Array.isArray(root.data)) throw new VercelAnalyticsError(502);

  return root.data.map((row) => {
    const data = asRecord(row);
    const timestamp = data.timestamp;
    if (typeof timestamp !== "string" || Number.isNaN(Date.parse(timestamp))) {
      throw new VercelAnalyticsError(502);
    }

    return {
      date: new Date(timestamp).toISOString().slice(0, 10),
      visitors: asNonNegativeInteger(data.visitors),
      pageviews: asNonNegativeInteger(data.pageviews),
    };
  });
}

function getDateKeys(sinceDate: Date, rangeDays: AnalyticsRangeDays) {
  return Array.from({ length: rangeDays }, (_, index) => {
    const date = new Date(sinceDate);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

async function fetchSnapshot(
  rangeDays: AnalyticsRangeDays,
): Promise<AnalyticsSnapshot> {
  const config = getConfig();
  const dates = getRangeDates(rangeDays);
  const countQuery = buildQuery(config, dates, {});
  const aggregateQuery = buildQuery(config, dates, { by: "day" });

  const [countPayload, aggregatePayload] = await Promise.all([
    fetchVercel("visits/count", countQuery, config.token),
    fetchVercel("visits/aggregate", aggregateQuery, config.token),
  ]);

  const totals = parseTotals(countPayload);
  const aggregateRows = parseAggregateRows(aggregatePayload);
  const rowsByDate = new Map(aggregateRows.map((row) => [row.date, row]));
  const daily = getDateKeys(dates.sinceDate, rangeDays).map((date) => {
    const row = rowsByDate.get(date);
    return {
      date,
      visitors: row?.visitors ?? 0,
      pageviews: row?.pageviews ?? 0,
    };
  });
  const todayKey = dates.todayDate.toISOString().slice(0, 10);
  const today = daily.find((row) => row.date === todayKey) ?? {
    date: todayKey,
    visitors: 0,
    pageviews: 0,
  };

  return {
    rangeDays,
    timezone: "UTC",
    since: dates.since,
    until: dates.until,
    totals,
    today: {
      visitors: today.visitors,
      pageviews: today.pageviews,
    },
    daily,
  };
}

export function isAnalyticsRange(value: string): value is `${AnalyticsRangeDays}` {
  return value === "7" || value === "30";
}

export async function getAnalyticsSnapshot(rangeDays: AnalyticsRangeDays) {
  const now = Date.now();
  const cached = cache.get(rangeDays);
  if (cached?.value && cached.expiresAt > now) return cached.value;
  if (cached?.pending) return cached.pending;

  const pending = fetchSnapshot(rangeDays)
    .then((value) => {
      cache.set(rangeDays, { value, expiresAt: Date.now() + CACHE_TTL_MS });
      return value;
    })
    .catch((error) => {
      cache.delete(rangeDays);
      throw error;
    });

  cache.set(rangeDays, { expiresAt: now + CACHE_TTL_MS, pending });
  return pending;
}
