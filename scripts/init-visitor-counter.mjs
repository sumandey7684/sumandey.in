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

const rows = await sql`
  SELECT count
  FROM portfolio_visitor_counter
  WHERE id = 1
`;

console.log(JSON.stringify({ status: "ok", initializedCount: String(rows[0]?.count ?? 0) }));
