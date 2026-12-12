// One-off: load the demo data (html/assets/data/db.json) into D1, with dates moved so the demo's
// "today" is the day you run it. Writes an SQL file and prints the wrangler command to run it.
// Usage: node scripts/seed-d1.mjs <out.sql>   then   npx wrangler d1 execute 4smedia --remote --file <out.sql>
import { readFileSync, writeFileSync } from 'node:fs';

const out = process.argv[2];
if (!out) { console.error('Usage: node scripts/seed-d1.mjs <out.sql>'); process.exit(1); }
const db = JSON.parse(readFileSync(new URL('../html/assets/data/db.json', import.meta.url)));

const DAY = 86400000, ISO = /^\d{4}-\d{2}-\d{2}$/, DATE_KEYS = new Set(['matchDate', 'startDate', 'endDate', 'date']);
const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const shift = Math.round((Date.parse(today) - Date.parse(db.anchor)) / DAY);
const add = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
const move = v => Array.isArray(v) ? v.map(move) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, DATE_KEYS.has(k) && typeof x === 'string' && ISO.test(x) ? add(x, shift) : move(x)])) : v;
const d = move(db);

const q = v => v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const now = new Date().toISOString();
const sql = ['DELETE FROM events;', 'DELETE FROM matches;', 'DELETE FROM tournaments;', 'DELETE FROM items;'];
for (const t of d.tournaments) {
  const { D, ...rest } = t;
  const keep = D ? Object.fromEntries(Object.entries(D).filter(([k]) => k !== 'matches' && k !== 'events')) : undefined;
  sql.push(`INSERT INTO tournaments (id, sport, format, data, updated_at) VALUES (${t.id}, ${q(t.sport)}, ${q(t.format)}, ${q(JSON.stringify(keep ? { ...rest, D: keep } : rest))}, ${q(now)});`);
  for (const m of D?.matches || []) sql.push(`INSERT INTO matches (id, tournament_id, sport, match_date, data, updated_at) VALUES (${m.id}, ${t.id}, ${q(t.sport)}, ${q(m.matchDate)}, ${q(JSON.stringify({ ...m, tournamentId: t.id, sport: t.sport, friendly: false }))}, ${q(now)});`);
  for (const { id, ...e } of D?.events || []) sql.push(`INSERT INTO events (match_id, tournament_id, data) VALUES (${e.matchId}, ${t.id}, ${q(JSON.stringify(e))});`);
}
for (const m of d.friendlies) sql.push(`INSERT INTO matches (id, tournament_id, sport, match_date, data, updated_at) VALUES (${m.id}, NULL, ${q(m.sport)}, ${q(m.matchDate)}, ${q(JSON.stringify(m))}, ${q(now)});`);
const items = [['highlight', d.highlights, x => x.id], ['product', d.products, x => x.id], ['job', d.jobs, x => x.slug], ['banner', d.banners, x => x.id]];
for (const [kind, list, key] of items) list.forEach((x, i) => sql.push(`INSERT INTO items (kind, key, sort, data) VALUES (${q(kind)}, ${q(String(key(x)))}, ${i}, ${q(JSON.stringify(x))});`));
sql.push("UPDATE meta SET value = CAST(value AS INTEGER) + 1 WHERE key = 'version';");
writeFileSync(out, sql.join('\n') + '\n');
console.log(`${sql.length} statements → ${out} (dates moved ${shift} days to ${today})`);
