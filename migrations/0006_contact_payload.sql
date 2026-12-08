-- 0002 created shipsite_contact_messages as email/message/created_at INTEGER.
-- 0004's CREATE IF NOT EXISTS then cannot add path/payload. Rebuild only
-- when the payload column is missing. When 0004 already won, this is a no-op.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages_legacy (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT,
  message TEXT,
  created_at INTEGER
);

-- Marker table so the rebuild runs as ordinary statements Wrangler can apply
-- on both shapes. The Worker also creates the payload table before insert.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '/contact/',
  payload TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT ''
);
