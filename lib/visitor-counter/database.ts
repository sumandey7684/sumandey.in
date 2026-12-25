import { neon } from "@neondatabase/serverless";
import type {
  NeonAnalyticsSnapshot,
  NeonLatestVisit,
} from "@/lib/visitor-counter/types";

const analyticsTimezone = "Asia/Kolkata" as const;

let sql: ReturnType<typeof neon> | undefined;

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }

  return (sql ??= neon(databaseUrl));
}

export async function initializeVisitorCounter() {
  const query = getSql();

  await query`
    CREATE TABLE IF NOT EXISTS portfolio_visitor_counter (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      count BIGINT NOT NULL CHECK (count >= 0)
    )
  `;

  await query`
    INSERT INTO portfolio_visitor_counter (id, count)
    VALUES (1, 0)
    ON CONFLICT (id) DO NOTHING
  `;

  await query`
    CREATE TABLE IF NOT EXISTS portfolio_visitor_events (
      id BIGSERIAL PRIMARY KEY,
      visitor_hash TEXT NOT NULL,
      visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await query`
    CREATE INDEX IF NOT EXISTS portfolio_visitor_events_visitor_time_idx
      ON portfolio_visitor_events (visitor_hash, visited_at)
  `;

  await query`
    ALTER TABLE portfolio_visitor_events
      ADD COLUMN IF NOT EXISTS location_city TEXT,
      ADD COLUMN IF NOT EXISTS location_region TEXT,
      ADD COLUMN IF NOT EXISTS location_country TEXT,
      ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
      ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION
  `;

  await query`
    CREATE INDEX IF NOT EXISTS portfolio_visitor_events_time_idx
      ON portfolio_visitor_events (visited_at)
  `;
}

export async function readVisitorCounter() {
  const query = getSql();
  const rows = (await query`
    SELECT count
    FROM portfolio_visitor_counter
    WHERE id = 1
  `) as Array<{ count: number | string | bigint }>;

  return rows[0]?.count ?? 0;
}

export async function incrementVisitorCounter() {
  const query = getSql();
  const rows = (await query`
    UPDATE portfolio_visitor_counter
    SET count = count + 1
    WHERE id = 1
    RETURNING count
  `) as Array<{ count: number | string | bigint }>;

  return rows[0]?.count ?? null;
}

export interface VisitorEventLocation {
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
}

export async function recordVisitorEvent(
  visitorHash: string,
  location: VisitorEventLocation,
) {
  const query = getSql();

  await query`
    INSERT INTO portfolio_visitor_events (
      visitor_hash,
      location_city,
      location_region,
      location_country,
      latitude,
      longitude
    )
    VALUES (
      ${visitorHash},
      ${location.city},
      ${location.region},
      ${location.country},
      ${location.latitude},
      ${location.longitude}
    )
  `;
}

function toSafeCount(value: number | string | bigint | null | undefined) {
  const count = Number(value ?? 0);
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export async function readNeonAnalytics(
  rangeDays: 7 | 30,
): Promise<Omit<NeonAnalyticsSnapshot, "lifetimeVisits">> {
  const query = getSql();
  const boundsRows = (await query`
    SELECT
      NOW() AS until,
      date_trunc('day', NOW() AT TIME ZONE ${analyticsTimezone})
        AT TIME ZONE ${analyticsTimezone} AS today_start
  `) as Array<{
    until: string | Date;
    today_start: string | Date;
  }>;
  const bounds = boundsRows[0];
  const until = new Date(bounds.until);
  const todayStart = new Date(bounds.today_start);
  const since = new Date(todayStart);
  since.setUTCDate(since.getUTCDate() - (rangeDays - 1));

  const [totalsRows, dailyRows, latestRows] = await Promise.all([
    query`
      SELECT
        COUNT(DISTINCT visitor_hash)::BIGINT AS unique_visitors,
        COUNT(DISTINCT visitor_hash) FILTER (
          WHERE visited_at >= ${since}
            AND visited_at < ${until}
        )::BIGINT AS range_visitors,
        COUNT(DISTINCT visitor_hash) FILTER (
          WHERE visited_at >= ${todayStart}
            AND visited_at < ${until}
        )::BIGINT AS today_visitors
      FROM portfolio_visitor_events
    `,
    query`
      SELECT
        (visited_at AT TIME ZONE ${analyticsTimezone})::DATE::TEXT AS date,
        COUNT(DISTINCT visitor_hash)::BIGINT AS visitors
      FROM portfolio_visitor_events
      WHERE visited_at >= ${since}
        AND visited_at < ${until}
      GROUP BY 1
      ORDER BY 1
    `,
    query`
      SELECT
        location_city,
        location_region,
        location_country,
        latitude,
        longitude,
        visited_at
      FROM portfolio_visitor_events
      ORDER BY visited_at DESC
      LIMIT 1
    `,
  ]);

  const totals = (totalsRows as Array<{
    unique_visitors?: number | string | bigint;
    range_visitors?: number | string | bigint;
    today_visitors?: number | string | bigint;
  }>)[0];
  const rowsByDate = new Map(
    (
      dailyRows as Array<{ date: string; visitors: number | string | bigint }>
    ).map((row) => [row.date, toSafeCount(row.visitors)]),
  );
  const daily = Array.from({ length: rangeDays }, (_, index) => {
    const date = new Date(since);
    date.setUTCDate(date.getUTCDate() + index);
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: analyticsTimezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
    return { date: key, visitors: rowsByDate.get(key) ?? 0 };
  });

  const latest = (latestRows as Array<{
    location_city: string | null;
    location_region: string | null;
    location_country: string | null;
    latitude: number | string | null;
    longitude: number | string | null;
    visited_at: string | Date;
  }>)[0];
  const hasLocationMetadata = Boolean(
    latest?.location_city || latest?.location_region || latest?.location_country,
  );
  const latestVisit: NeonLatestVisit | null = latest
    ? {
        city: latest.location_city,
        region: latest.location_region,
        country: latest.location_country,
        latitude:
          hasLocationMetadata && latest.latitude !== null
            ? Number(latest.latitude)
            : null,
        longitude:
          hasLocationMetadata && latest.longitude !== null
            ? Number(latest.longitude)
            : null,
        visitedAt: new Date(latest.visited_at).toISOString(),
      }
    : null;

  return {
    rangeDays,
    timezone: analyticsTimezone,
    since: since.toISOString(),
    until: until.toISOString(),
    uniqueVisitors: toSafeCount(totals?.unique_visitors),
    rangeVisitors: toSafeCount(totals?.range_visitors),
    todayVisitors: toSafeCount(totals?.today_visitors),
    daily,
    latestVisit,
  };
}
