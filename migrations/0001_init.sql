-- 4S Media: tournaments, matches, per-player events, shop/jobs/highlights/banners, orders, admin sessions.
-- Rows keep the front-end shape as JSON in `data`; the indexed columns are copies used for lookups.
CREATE TABLE tournaments (
  id INTEGER PRIMARY KEY,
  sport TEXT NOT NULL,
  format TEXT NOT NULL,          -- cup | league | custom (bóng đá), sets (tennis, bóng chuyền), event (pickleball)
  data TEXT NOT NULL,            -- everything but matches/events: name, dates, D.tournament, D.teams, D.players, S, img…
  updated_at TEXT
);
CREATE TABLE matches (
  id INTEGER PRIMARY KEY,
  tournament_id INTEGER,         -- NULL = giao hữu
  sport TEXT NOT NULL,
  match_date TEXT,
  data TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX matches_tournament ON matches(tournament_id);
CREATE TABLE events (            -- bàn thắng / thẻ vàng / thẻ đỏ, nhập tay theo từng trận
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL,
  tournament_id INTEGER NOT NULL,
  data TEXT NOT NULL
);
CREATE INDEX events_match ON events(match_id);
CREATE TABLE items (             -- kind: highlight | product | job | banner
  kind TEXT NOT NULL,
  key TEXT NOT NULL,             -- id (highlight, product, banner) or slug (job)
  sort INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL,
  PRIMARY KEY (kind, key)
);
CREATE TABLE orders (
  code TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',   -- new | confirmed | shipping | done | cancelled
  phone TEXT,
  data TEXT NOT NULL
);
CREATE INDEX orders_created ON orders(created_at);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL,            -- root | admin | editor (from the Users sheet of the GAS CMS)
  expires_at INTEGER NOT NULL,
  checked_at INTEGER NOT NULL
);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO meta (key, value) VALUES ('version', '1');
CREATE TABLE audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  email TEXT,
  action TEXT NOT NULL,
  target TEXT
);
