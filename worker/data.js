// Reads D1 into the same shape as html/assets/data/db.json, so the front-end store works unchanged.
import { vnToday } from './lib.js';

export const SPORTS = [
  { key: 'football', slug: 'bong-da', name: 'Bóng đá' },
  { key: 'pickleball', slug: 'pickleball', name: 'Pickleball' },
  { key: 'tennis', slug: 'tennis', name: 'Tennis' },
  { key: 'volleyball', slug: 'bong-chuyen', name: 'Bóng chuyền' },
];
export const SPORT_SLUGS = new Set(SPORTS.map(s => s.slug));
export const ITEM_KINDS = { highlight: 'highlights', product: 'products', job: 'jobs', banner: 'banners' };

const parse = r => JSON.parse(r.data);

export async function version(env) {
  const r = await env.DB.prepare("SELECT value FROM meta WHERE key = 'version'").first();
  return r ? r.value : '0';
}
export const bump = env => env.DB.prepare("UPDATE meta SET value = CAST(value AS INTEGER) + 1 WHERE key = 'version'");

export async function buildDb(env) {
  const [ts, ms, evs, items] = await env.DB.batch([
    env.DB.prepare('SELECT id, data FROM tournaments ORDER BY id'),
    env.DB.prepare('SELECT id, tournament_id, data FROM matches ORDER BY match_date, id'),
    env.DB.prepare('SELECT id, match_id, tournament_id, data FROM events ORDER BY id'),
    env.DB.prepare('SELECT kind, key, data FROM items ORDER BY kind, sort, key'),
  ]);
  const byT = new Map();
  const friendlies = [];
  for (const r of ms.results) {
    const m = { ...parse(r), id: r.id };
    if (r.tournament_id == null) friendlies.push(m);
    else (byT.get(r.tournament_id) || byT.set(r.tournament_id, []).get(r.tournament_id)).push(m);
  }
  const evByT = new Map();
  for (const r of evs.results) {
    const e = { ...parse(r), id: r.id, matchId: r.match_id };
    (evByT.get(r.tournament_id) || evByT.set(r.tournament_id, []).get(r.tournament_id)).push(e);
  }
  const tournaments = ts.results.map(r => {
    const t = { ...parse(r), id: r.id };
    if (t.format !== 'event') t.D = { ...(t.D || {}), matches: byT.get(r.id) || [], ...(t.sport === 'bong-da' ? { events: evByT.get(r.id) || [] } : {}) };
    return t;
  }).sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  const out = { anchor: vnToday(), sports: SPORTS, tournaments, friendlies, highlights: [], products: [], jobs: [], banners: [] };
  for (const r of items.results) out[ITEM_KINDS[r.kind]]?.push(parse(r));
  return out;
}

// /api/db, cached per data version (every admin write bumps meta.version).
export async function dbResponse(env, ctx) {
  const v = await version(env);
  const cache = caches.default;
  const key = new Request(`https://4smedia-cache/api/db?v=${v}&d=${vnToday()}`);
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = new Response(JSON.stringify(await buildDb(env)), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', 'x-data-version': v },
  });
  const stored = res.clone();
  stored.headers.set('cache-control', 'public, max-age=3600');
  ctx.waitUntil(cache.put(key, stored));
  return res;
}
