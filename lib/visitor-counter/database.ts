import { neon } from "@neondatabase/serverless";
import type { NeonAnalyticsSnapshot } from "@/lib/visitor-counter/types";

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

export async function recordVisitorEvent(visitorHash: string) {
  const query = getSql();

  await query`
    INSERT INTO portfolio_visitor_events (visitor_hash)
    VALUES (${visitorHash})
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
  const now = new Date();
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const since = new Date(todayStart);
  since.setUTCDate(since.getUTCDate() - (rangeDays - 1));

  const [totalsRows, dailyRows] = await Promise.all([
    query`
      SELECT
        COUNT(DISTINCT visitor_hash)::BIGINT AS unique_visitors,
        COUNT(DISTINCT visitor_hash) FILTER (
          WHERE visited_at >= ${todayStart}
        )::BIGINT AS today_visitors
      FROM portfolio_visitor_events
      WHERE visited_at >= ${since}
        AND visited_at <= ${now}
    `,
    query`
      SELECT
        (visited_at AT TIME ZONE 'UTC')::DATE::TEXT AS date,
        COUNT(DISTINCT visitor_hash)::BIGINT AS visitors
      FROM portfolio_visitor_events
      WHERE visited_at >= ${since}
        AND visited_at <= ${now}
      GROUP BY 1
      ORDER BY 1
    `,
  ]);

  const totals = (totalsRows as Array<{
    unique_visitors?: number | string | bigint;
    today_visitors?: number | string | bigint;
  }>)[0];
  const rowsByDate = new Map(
    (dailyRows as Array<{ date: string; visitors: number | string | bigint }>).map(
      (row) => [row.date, toSafeCount(row.visitors)],
    ),
  );
  const daily = Array.from({ length: rangeDays }, (_, index) => {
    const date = new Date(since);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, visitors: rowsByDate.get(key) ?? 0 };
  });

  return {
    rangeDays,
    timezone: "UTC",
    since: since.toISOString(),
    until: now.toISOString(),
    uniqueVisitors: toSafeCount(totals?.unique_visitors),
    todayVisitors: toSafeCount(totals?.today_visitors),
    daily,
  };
}
