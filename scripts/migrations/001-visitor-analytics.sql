CREATE TABLE IF NOT EXISTS portfolio_visitor_events (
  id BIGSERIAL PRIMARY KEY,
  visitor_hash TEXT NOT NULL,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS portfolio_visitor_events_visitor_time_idx
  ON portfolio_visitor_events (visitor_hash, visited_at);

CREATE INDEX IF NOT EXISTS portfolio_visitor_events_time_idx
  ON portfolio_visitor_events (visited_at);
