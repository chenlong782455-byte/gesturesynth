CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  google_sub TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('studio', 'studio-annual')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'active', 'cancelled', 'refunded', 'expired')),
  provider TEXT NOT NULL DEFAULT 'stripe',
  provider_order_id TEXT,
  provider_event_id TEXT,
  amount_usd INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS orders_user_email ON orders(user_email, state, updated_at);
CREATE UNIQUE INDEX IF NOT EXISTS orders_provider_event ON orders(provider_event_id) WHERE provider_event_id IS NOT NULL;
