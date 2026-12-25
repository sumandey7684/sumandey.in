import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
import path from "node:path";

const envPath = path.join(process.cwd(), ".env.local");
try {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['\"]|['\"]$/g, "");
  }
} catch {
  // The process environment is used when .env.local is unavailable.
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured");
}

const sql = neon(databaseUrl);

await sql`
  CREATE TABLE IF NOT EXISTS portfolio_visitor_counter (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    count BIGINT NOT NULL CHECK (count >= 0)
  )
`;

await sql`
  INSERT INTO portfolio_visitor_counter (id, count)
  VALUES (1, 0)
  ON CONFLICT (id) DO NOTHING
`;

await sql`
  CREATE TABLE IF NOT EXISTS portfolio_visitor_events (
    id BIGSERIAL PRIMARY KEY,
    visitor_hash TEXT NOT NULL,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

await sql`
  ALTER TABLE portfolio_visitor_events
    ADD COLUMN IF NOT EXISTS location_city TEXT,
    ADD COLUMN IF NOT EXISTS location_region TEXT,
    ADD COLUMN IF NOT EXISTS location_country TEXT,
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION
`;

await sql`
  CREATE INDEX IF NOT EXISTS portfolio_visitor_events_visitor_time_idx
    ON portfolio_visitor_events (visitor_hash, visited_at)
`;

await sql`
  CREATE INDEX IF NOT EXISTS portfolio_visitor_events_time_idx
    ON portfolio_visitor_events (visited_at)
`;

const rows = await sql`
  SELECT count
  FROM portfolio_visitor_counter
  WHERE id = 1
`;

console.log(JSON.stringify({ status: "ok", initializedCount: String(rows[0]?.count ?? 0) }));
