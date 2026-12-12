// /api/admin/* — writes from /quan-tri. Roles (requirement.md):
//   editor: update matches (score, sets, scorers/cards, status, live & photo links) and pickleball links
//   admin:  everything else (tournaments, teams, matches, friendlies, shop, jobs, highlights, banners, orders, uploads)
//   root:   admin + account management (done in the GAS CMS, sheet Users)
import { json, fail, bad, body, HttpError, nowIso, isObj, str, optStr, int, date, time, url, color, slugify, randomHex } from './lib.js';
import { requireRole } from './auth.js';
import { bump, SPORT_SLUGS, ITEM_KINDS } from './data.js';

const STATUSES = ['Sắp diễn ra', 'Đang diễn ra', 'Đã kết thúc'];
const parse = r => (r ? JSON.parse(r.data) : null);
const audit = (env, s, action, target) => env.DB.prepare('INSERT INTO audit (at, email, action, target) VALUES (?, ?, ?, ?)').bind(nowIso(), s.email, action, String(target ?? ''));

async function getMatch(env, id) {
  const r = await env.DB.prepare('SELECT id, tournament_id, sport, data FROM matches WHERE id = ?').bind(id).first();
  if (!r) throw new HttpError(404, 'Không tìm thấy trận đấu');
  return { row: r, m: { ...parse(r), id: r.id } };
}
async function getTournament(env, id) {
  const r = await env.DB.prepare('SELECT id, sport, format, data FROM tournaments WHERE id = ?').bind(id).first();
  if (!r) throw new HttpError(404, 'Không tìm thấy giải đấu');
  return { ...parse(r), id: r.id };
}
const nextId = async (env, table, floor = 1) => {
  const r = await env.DB.prepare(`SELECT MAX(id) AS n FROM ${table}`).first();
  return Math.max(floor, (r?.n || 0) + 1);
};

// ---- match: fields an editor may change ----
function matchPatch(b, m, sets) {
  const p = {};
  if ('status' in b) { if (!STATUSES.includes(b.status)) throw bad('Trạng thái không hợp lệ'); p.status = b.status; }
  if ('live' in b) p.live = !!b.live;
  if ('pitch' in b) p.pitch = str(b.pitch, 80);
  if ('matchDate' in b) { const d = date(b.matchDate); if (!d) throw bad('Ngày không hợp lệ'); p.matchDate = d; }
  if ('matchTime' in b) p.matchTime = time(b.matchTime) || '';
  if ('youtubeUrl' in b) p.youtubeUrl = b.youtubeUrl ? url(b.youtubeUrl) : null;
  if ('photosUrl' in b) p.photosUrl = b.photosUrl ? url(b.photosUrl) : null;
  if (b.youtubeUrl && !p.youtubeUrl) throw bad('Link YouTube phải bắt đầu bằng https://');
  if (b.photosUrl && !p.photosUrl) throw bad('Link ảnh phải bắt đầu bằng https://');
  if (sets) {
    if ('sets' in b) {
      const list = Array.isArray(b.sets) ? b.sets.slice(0, 5).map(s => [int(s?.[0], { max: 99 }), int(s?.[1], { max: 99 })]).filter(([x, y]) => x != null && y != null) : [];
      p.sets = list.length ? list : null;
    }
  } else {
    if ('homeScore' in b) p.homeScore = int(b.homeScore, { max: 99 });
    if ('awayScore' in b) p.awayScore = int(b.awayScore, { max: 99 });
    if ('ht' in b) { const h = Array.isArray(b.ht) ? [int(b.ht[0], { max: 99 }), int(b.ht[1], { max: 99 })] : null; p.ht = h && h[0] != null && h[1] != null ? h : null; }
    if ('homePenalty' in b || 'awayPenalty' in b) {
      const hp = int(b.homePenalty, { max: 99 }), ap = int(b.awayPenalty, { max: 99 });
      p.homePenalty = hp != null && ap != null ? hp : null; p.awayPenalty = hp != null && ap != null ? ap : null;
    }
  }
  if (p.live) p.status = 'Đang diễn ra';
  if (p.status && p.status !== 'Đang diễn ra' && !('live' in b)) p.live = false;
  return p;
}

const EVENT_TYPES = new Set(['goal', 'yellow', 'red']);
function cleanEvents(list, m) {
  if (!Array.isArray(list)) return null;
  if (list.length > 60) throw bad('Quá nhiều dòng bàn thắng/thẻ');
  return list.map(e => {
    if (!isObj(e) || !EVENT_TYPES.has(e.eventType)) return null;
    const teamId = e.side === 'home' || e.teamId === m.homeTeamId ? m.homeTeamId : e.side === 'away' || e.teamId === m.awayTeamId ? m.awayTeamId : null;
    const name = str(e.playerName, 60);
    if (teamId == null || !name) return null;
    return { matchId: m.id, teamId, playerId: 0, playerName: name, playerNumber: int(e.playerNumber, { max: 999 }), eventType: e.eventType, minute: int(e.minute, { max: 200 }) };
  }).filter(Boolean);
}

async function updateMatch(env, s, id, b) {
  const { row, m } = await getMatch(env, id);
  const sets = Array.isArray(m.sets) || ['tennis', 'bong-chuyen'].includes(m.sport);
  const next = { ...m, ...matchPatch(b, m, sets), cards: null };
  const stmts = [env.DB.prepare('UPDATE matches SET data = ?, match_date = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(next), next.matchDate || null, nowIso(), id)];
  // Scorers and cards: football tournament matches only (friendlies carry none).
  const evs = row.tournament_id != null && m.sport === 'bong-da' ? cleanEvents(b.events, m) : null;
  if (evs) {
    stmts.push(env.DB.prepare('DELETE FROM events WHERE match_id = ?').bind(id));
    for (const e of evs) stmts.push(env.DB.prepare('INSERT INTO events (match_id, tournament_id, data) VALUES (?, ?, ?)').bind(id, row.tournament_id, JSON.stringify(e)));
  }
  stmts.push(audit(env, s, 'match.update', id), bump(env));
  await env.DB.batch(stmts);
  return json({ ok: true, match: next });
}

async function createMatch(env, s, b) {
  const tid = b.tournamentId ? int(b.tournamentId) : null;
  const d = date(b.matchDate);
  if (!d) throw bad('Chọn ngày thi đấu');
  const base = { status: 'Sắp diễn ra', live: false, homeScore: null, awayScore: null, sets: null, ht: null, cards: null, matchDate: d, matchTime: time(b.matchTime) || '', pitch: str(b.pitch, 80), youtubeUrl: b.youtubeUrl ? url(b.youtubeUrl) : null, photosUrl: null };
  let m, sport;
  if (tid) {
    const t = await getTournament(env, tid);
    if (t.format === 'event') throw bad('Giải pickleball không có từng trận');
    const teams = new Set((t.D?.teams || []).map(x => x.id));
    const h = int(b.homeTeamId), a = int(b.awayTeamId);
    if (!teams.has(h) || !teams.has(a) || h === a) throw bad('Chọn hai đội khác nhau của giải');
    sport = t.sport;
    m = { ...base, sport, tournamentId: tid, friendly: false, homeTeamId: h, awayTeamId: a, homeLabel: null, awayLabel: null, round: str(b.round, 80) || 'Vòng đấu' };
  } else {
    sport = SPORT_SLUGS.has(b.sport) && b.sport !== 'pickleball' ? b.sport : null;
    if (!sport) throw bad('Chọn môn');
    const hl = str(b.homeLabel, 80), al = str(b.awayLabel, 80);
    if (!hl || !al) throw bad('Nhập tên hai đội');
    m = { ...base, sport, tournamentId: null, friendly: true, homeTeamId: null, awayTeamId: null, homeLabel: hl, awayLabel: al, round: 'Giao hữu' };
  }
  const id = await nextId(env, 'matches', 9000);
  m.id = id;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO matches (id, tournament_id, sport, match_date, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, tid, sport, d, JSON.stringify(m), nowIso()),
    audit(env, s, 'match.create', id), bump(env),
  ]);
  return json({ ok: true, id, match: m });
}

// ---- tournaments ----
const FORMATS = { 'bong-da': ['cup', 'league'], tennis: ['sets'], 'bong-chuyen': ['sets'], pickleball: ['event'] };
function tournamentFields(b, t = {}) {
  const name = str(b.name ?? t.name, 200);
  if (!name) throw bad('Nhập tên giải');
  const startDate = date(b.startDate ?? t.startDate), endDate = date(b.endDate ?? t.endDate);
  if (!startDate || !endDate || endDate < startDate) throw bad('Ngày bắt đầu/kết thúc không hợp lệ');
  const img = k => (k in b ? (b[k] ? url(b[k], true) : null) : t[k] ?? null);
  return {
    name, short: str(b.short ?? t.short, 60) || name.slice(0, 40), venue: str(b.venue ?? t.venue, 120), startDate, endDate,
    cover: img('cover'), logo: img('logo'), info: str(b.info ?? t.info, 2000),
    watchUrl: 'watchUrl' in b ? (b.watchUrl ? url(b.watchUrl) : null) : t.watchUrl ?? null,
    photosUrl: 'photosUrl' in b ? (b.photosUrl ? url(b.photosUrl) : null) : t.photosUrl ?? null,
    live: 'live' in b ? !!b.live : !!t.live,
  };
}

async function saveTournament(env, s, id, b) {
  if (id) {
    const t = await getTournament(env, id);
    const f = tournamentFields(b, t);
    const next = { ...t, ...f };
    if (t.D?.tournament) next.D = { ...t.D, tournament: { ...t.D.tournament, name: f.name, venue: f.venue, startDate: f.startDate, endDate: f.endDate } };
    await env.DB.batch([
      env.DB.prepare('UPDATE tournaments SET data = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(strip(next)), nowIso(), id),
      audit(env, s, 'tournament.update', id), bump(env),
    ]);
    return json({ ok: true, id });
  }
  const sport = SPORT_SLUGS.has(b.sport) ? b.sport : null;
  if (!sport) throw bad('Chọn môn');
  const format = FORMATS[sport].includes(b.format) ? b.format : FORMATS[sport][0];
  const f = tournamentFields(b);
  const nid = await nextId(env, 'tournaments', 1000);
  const t = { id: nid, sport, format, ...f };
  if (sport === 'bong-da') {
    t.D = { tournament: { id: nid, name: f.name, venue: f.venue, startDate: f.startDate, endDate: f.endDate, status: 'Sắp diễn ra', format, rankingRule: b.rankingRule === 'goal_difference' ? 'goal_difference' : 'head_to_head', showCardsInStandings: true }, teams: [], players: [], teamListVisible: true };
    t.S = { sponsors: [], partners: [] }; t.img = {};
  } else if (format === 'sets') t.D = { teams: [] };
  await env.DB.batch([
    env.DB.prepare('INSERT INTO tournaments (id, sport, format, data, updated_at) VALUES (?, ?, ?, ?, ?)').bind(nid, sport, format, JSON.stringify(t), nowIso()),
    audit(env, s, 'tournament.create', nid), bump(env),
  ]);
  return json({ ok: true, id: nid });
}
// matches/events live in their own tables
const strip = t => (t.D ? { ...t, D: Object.fromEntries(Object.entries(t.D).filter(([k]) => k !== 'matches' && k !== 'events')) } : t);

async function tournamentLinks(env, s, id, b) {
  const t = await getTournament(env, id);
  const next = { ...t };
  for (const k of ['watchUrl', 'photosUrl']) if (k in b) { next[k] = b[k] ? url(b[k]) : null; if (b[k] && !next[k]) throw bad('Link phải bắt đầu bằng https://'); }
  if ('live' in b) next.live = !!b.live;
  await env.DB.batch([
    env.DB.prepare('UPDATE tournaments SET data = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(strip(next)), nowIso(), id),
    audit(env, s, 'tournament.links', id), bump(env),
  ]);
  return json({ ok: true });
}

async function saveTeams(env, s, id, b) {
  const t = await getTournament(env, id);
  if (t.format === 'event') throw bad('Giải pickleball không có danh sách đội');
  if (!Array.isArray(b.teams) || b.teams.length > 64) throw bad('Danh sách đội không hợp lệ');
  const old = new Map((t.D?.teams || []).map(x => [x.id, x]));
  // ids are unique across all tournaments (match cards look teams up by id inside their tournament)
  const all = await env.DB.prepare('SELECT data FROM tournaments').all();
  let next = Math.max(10000, ...all.results.flatMap(r => (JSON.parse(r.data).D?.teams || []).map(x => x.id))) + 1;
  const img = { ...(t.img || {}) };
  const teams = b.teams.map(x => {
    const name = str(x.name, 80);
    if (!name) return null;
    const prev = old.get(int(x.id));
    const id = prev ? prev.id : next++;
    const logo = x.logo ? url(x.logo, true) : null;
    if (logo) img[`/api/team-logo/${id}`] = logo; else delete img[`/api/team-logo/${id}`];
    return { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, ...(prev || {}), id, name, shortName: str(x.shortName, 30) || name, color: color(x.color) || prev?.color || '#24533f', groupName: optStr(x.groupName, 10), logoKey: !!logo };
  }).filter(Boolean);
  const used = await env.DB.prepare('SELECT data FROM matches WHERE tournament_id = ?').bind(id).all();
  const keep = new Set(teams.map(x => x.id));
  for (const r of used.results) {
    const m = JSON.parse(r.data);
    for (const k of ['homeTeamId', 'awayTeamId']) if (m[k] != null && !keep.has(m[k])) throw bad(`Không xoá được đội đang có trận (trận #${m.id})`);
  }
  const nt = { ...t, img, D: { ...t.D, teams } };
  await env.DB.batch([
    env.DB.prepare('UPDATE tournaments SET data = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(strip(nt)), nowIso(), id),
    audit(env, s, 'tournament.teams', id), bump(env),
  ]);
  return json({ ok: true, teams });
}

// ---- shop, jobs, highlights, banners ----
const ytId = u => /(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/.exec(u || '')?.[1] || (/^[\w-]{11}$/.test(u || '') ? u : null);
const CLEAN = {
  highlight: b => {
    const youtubeId = ytId(str(b.youtubeUrl || b.youtubeId, 300));
    if (!youtubeId) throw bad('Link YouTube không hợp lệ');
    const title = str(b.title, 200); if (!title) throw bad('Nhập tiêu đề');
    return { sport: SPORT_SLUGS.has(b.sport) ? b.sport : 'bong-da', youtubeId, title, date: date(b.date) || new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) };
  },
  product: b => {
    const name = str(b.name, 160); if (!name) throw bad('Nhập tên sản phẩm');
    const price = int(b.price, { max: 1e9 }); if (!price) throw bad('Nhập giá');
    const sale = int(b.salePrice, { max: 1e9 });
    return { name, slug: slugify(b.slug || name), sport: SPORT_SLUGS.has(b.sport) ? b.sport : 'bong-da', price, salePrice: sale && sale < price ? sale : null,
      image: url(b.image, true) || '/assets/brand/4s-mark.png', desc: str(b.desc, 2000), stock: int(b.stock, { max: 1e6 }) ?? 0 };
  },
  job: b => {
    const title = str(b.title, 160); if (!title) throw bad('Nhập vị trí tuyển dụng');
    const reqs = (Array.isArray(b.reqs) ? b.reqs : String(b.reqs || '').split('\n')).map(x => str(x, 200)).filter(Boolean).slice(0, 20);
    return { title, slug: slugify(b.slug || title), type: str(b.type, 60), place: str(b.place, 80), salary: str(b.salary, 80), desc: str(b.desc, 3000), reqs };
  },
  banner: b => {
    const title = str(b.title, 160); if (!title) throw bad('Nhập tiêu đề banner');
    const image = url(b.image, true); if (!image) throw bad('Chọn ảnh banner');
    return { title, sub: str(b.sub, 200), href: url(b.href, true) || '/shop', image, imageMb: url(b.imageMb, true) || image };
  },
};

async function saveItem(env, s, kind, key, b) {
  const clean = CLEAN[kind];
  if (!clean) throw new HttpError(404, 'Không tìm thấy');
  const v = clean(b);
  let k = key;
  if (kind === 'job') {
    if (key && key !== v.slug) v.slug = key; // the public URL never changes once created
    k = v.slug;
    if (!key && await env.DB.prepare("SELECT 1 FROM items WHERE kind = 'job' AND key = ?").bind(k).first()) throw bad('Đã có vị trí trùng đường dẫn, đổi tiêu đề');
  } else {
    if (!k) { const r = await env.DB.prepare('SELECT MAX(CAST(key AS INTEGER)) AS n FROM items WHERE kind = ?').bind(kind).first(); k = String((r?.n || 0) + 1); }
    v.id = Number(k);
    if (kind === 'product') {
      const same = await env.DB.prepare("SELECT key, data FROM items WHERE kind = 'product'").all();
      const prev = same.results.find(r => r.key === k);
      if (prev) v.slug = JSON.parse(prev.data).slug; // keep product URL stable
      else if (same.results.some(r => JSON.parse(r.data).slug === v.slug)) v.slug += '-' + k;
    }
  }
  await env.DB.batch([
    env.DB.prepare('INSERT INTO items (kind, key, sort, data) VALUES (?, ?, ?, ?) ON CONFLICT(kind, key) DO UPDATE SET data = excluded.data').bind(kind, k, int(b.sort) ?? 0, JSON.stringify(v)),
    audit(env, s, `${kind}.save`, k), bump(env),
  ]);
  return json({ ok: true, key: k, item: v });
}

// ---- uploads (R2) ----
const IMG_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
async function upload(req, env, s) {
  const type = (req.headers.get('content-type') || '').split(';')[0];
  const ext = IMG_TYPES[type];
  if (!ext) throw bad('Chỉ nhận ảnh JPG, PNG, WEBP, GIF, SVG');
  const buf = await req.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) throw bad('Ảnh tối đa 5 MB');
  const key = `img/${new Date().toISOString().slice(0, 7)}/${randomHex(8)}.${ext}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
  await audit(env, s, 'upload', key).run();
  return json({ ok: true, url: `/media/${key}` });
}

// ---- orders ----
const ORDER_STATUS = ['new', 'confirmed', 'shipping', 'done', 'cancelled'];

export async function adminRoute(req, env, path) {
  const seg = path.split('/').filter(Boolean).slice(2); // after /api/admin
  const [res, a, b2] = seg;
  const M = req.method;
  if (M !== 'GET' && req.headers.get('x-requested-with') !== '4s') return fail(403, 'Thiếu header bảo vệ');

  // editor
  if (res === 'matches' && a && M === 'PATCH') { const s = await requireRole(req, env, 'editor'); return updateMatch(env, s, int(a), await body(req)); }
  if (res === 'tournaments' && a && b2 === 'links' && M === 'PATCH') { const s = await requireRole(req, env, 'editor'); return tournamentLinks(env, s, int(a), await body(req)); }

  // admin
  const s = await requireRole(req, env, 'admin');
  if (res === 'matches' && !a && M === 'POST') return createMatch(env, s, await body(req));
  if (res === 'matches' && a && M === 'DELETE') {
    const id = int(a); await getMatch(env, id);
    await env.DB.batch([env.DB.prepare('DELETE FROM events WHERE match_id = ?').bind(id), env.DB.prepare('DELETE FROM matches WHERE id = ?').bind(id), audit(env, s, 'match.delete', id), bump(env)]);
    return json({ ok: true });
  }
  if (res === 'tournaments' && !a && M === 'POST') return saveTournament(env, s, null, await body(req));
  if (res === 'tournaments' && a && !b2 && M === 'PUT') return saveTournament(env, s, int(a), await body(req));
  if (res === 'tournaments' && a && b2 === 'teams' && M === 'PUT') return saveTeams(env, s, int(a), await body(req));
  if (res === 'tournaments' && a && !b2 && M === 'DELETE') {
    const id = int(a); await getTournament(env, id);
    await env.DB.batch([env.DB.prepare('DELETE FROM events WHERE tournament_id = ?').bind(id), env.DB.prepare('DELETE FROM matches WHERE tournament_id = ?').bind(id),
      env.DB.prepare('DELETE FROM tournaments WHERE id = ?').bind(id), audit(env, s, 'tournament.delete', id), bump(env)]);
    return json({ ok: true });
  }
  if (res === 'items' && ITEM_KINDS[a]) {
    if (M === 'POST' && !b2) return saveItem(env, s, a, null, await body(req));
    if (M === 'PUT' && b2) return saveItem(env, s, a, decodeURIComponent(b2), await body(req));
    if (M === 'DELETE' && b2) {
      await env.DB.batch([env.DB.prepare('DELETE FROM items WHERE kind = ? AND key = ?').bind(a, decodeURIComponent(b2)), audit(env, s, `${a}.delete`, b2), bump(env)]);
      return json({ ok: true });
    }
  }
  if (res === 'upload' && M === 'POST') return upload(req, env, s);
  if (res === 'orders' && M === 'GET') {
    const r = await env.DB.prepare('SELECT code, created_at, status, data FROM orders ORDER BY created_at DESC LIMIT 300').all();
    return json({ ok: true, orders: r.results.map(o => ({ ...JSON.parse(o.data), code: o.code, createdAt: o.created_at, status: o.status })) });
  }
  if (res === 'orders' && a && M === 'PATCH') {
    const st = (await body(req)).status;
    if (!ORDER_STATUS.includes(st)) throw bad('Trạng thái đơn không hợp lệ');
    await env.DB.batch([env.DB.prepare('UPDATE orders SET status = ? WHERE code = ?').bind(st, a), audit(env, s, 'order.status', `${a}:${st}`)]);
    return json({ ok: true });
  }
  return fail(404, 'Không tìm thấy');
}

// ---- public: place an order (prices come from D1, never from the browser) ----
const FREE_SHIP = 500000, SHIP_FEE = 30000; // same as html/assets/js/pages/shop.js
export async function placeOrder(req, env) {
  const b = await body(req, 20000);
  if (b._hp) return json({ ok: true, code: 'OK' }); // honeypot
  const name = str(b.name, 80), phone = String(b.phone || '').replace(/\s/g, ''), address = str(b.address, 300), note = str(b.note, 500);
  if (!name) throw bad('Vui lòng nhập họ tên.');
  if (!/^0\d{9}$/.test(phone)) throw bad('Số điện thoại cần 10 số, bắt đầu bằng 0.');
  if (!address) throw bad('Vui lòng nhập địa chỉ nhận hàng.');
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 30) throw bad('Giỏ hàng trống');
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE phone = ? AND created_at > ?').bind(phone, new Date(Date.now() - 600000).toISOString()).first();
  if (recent?.n >= 5) throw new HttpError(429, 'Bạn đặt quá nhiều đơn, vui lòng gọi 0905 056 188.');
  const rows = await env.DB.prepare("SELECT key, data FROM items WHERE kind = 'product'").all();
  const byId = new Map(rows.results.map(r => [Number(r.key), JSON.parse(r.data)]));
  const lines = b.lines.map(l => {
    const p = byId.get(int(l.id)); const qty = int(l.qty, { min: 1, max: 99 });
    return p && qty ? { id: p.id, name: p.name, price: p.salePrice ?? p.price, qty } : null;
  }).filter(Boolean);
  if (!lines.length) throw bad('Sản phẩm không còn bán');
  const sub = lines.reduce((s, l) => s + l.price * l.qty, 0), ship = sub >= FREE_SHIP ? 0 : SHIP_FEE;
  const code = '4S' + Date.now().toString(36).toUpperCase().slice(-6) + randomHex(1).toUpperCase();
  const created = nowIso();
  const o = { code, date: created.slice(0, 10), form: { name, phone, address, note, pay: 'cod' }, lines, sub, ship, total: sub + ship };
  await env.DB.prepare('INSERT INTO orders (code, created_at, status, phone, data) VALUES (?, ?, ?, ?, ?)').bind(code, created, 'new', phone, JSON.stringify(o)).run();
  return json({ ok: true, order: o });
}
