import { neon } from "@neondatabase/serverless";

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
