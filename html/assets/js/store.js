// 4S Media demo data store: seed db + date shift + localStorage overrides, cart, orders, admin.
// No DOM use, so it also runs under Node for tests and the build.

const K = { over: '4s.overrides', cart: '4s.cart', orders: '4s.orders', admin: '4s.admin' };
const DATE_KEYS = new Set(['matchDate', 'startDate', 'endDate', 'date']);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const ADDED_BASE = 9000;

export const vnToday = now => new Date(now + 7 * 3600000).toISOString().slice(0, 10);

// Match state on the site follows the clock, not a status typed in admin (requirement.md):
// before kick-off = upcoming, kick-off .. +MATCH_MINUTES = live, after = finished.
// A match with a date but no time is upcoming through its day and finished from the next day.
export const MATCH_MINUTES = 120;
const STATUS_TXT = { upcoming: 'Sắp diễn ra', live: 'Đang diễn ra', finished: 'Đã kết thúc' };
export function clockState(m, now) {
  if (!m.matchDate) return 'upcoming';
  if (!/^\d{2}:\d{2}$/.test(m.matchTime || '')) return m.matchDate < vnToday(now) ? 'finished' : 'upcoming';
  const start = Date.parse(`${m.matchDate}T${m.matchTime}:00+07:00`);
  return now < start ? 'upcoming' : now < start + MATCH_MINUTES * 60000 ? 'live' : 'finished';
}
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

function shiftDates(v, n) {
  if (Array.isArray(v)) return v.map(x => shiftDates(x, n));
  if (!v || typeof v !== 'object') return v;
  const o = {};
  for (const [k, x] of Object.entries(v)) o[k] = DATE_KEYS.has(k) && typeof x === 'string' && ISO.test(x) ? addDays(x, n) : shiftDates(x, n);
  return o;
}

function readJSON(storage, key, fallback, ok) {
  try {
    const raw = storage?.getItem(key);
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    return ok(v) ? v : fallback;
  } catch { return fallback; }
}
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clampQty = q => { const n = Math.trunc(Number(q)); return Number.isFinite(n) ? Math.min(99, Math.max(1, n)) : 1; };

// Group/league matches count for the table; knockout rounds do not (checked against the seed data).
export const KNOCKOUT = /Tứ kết|Bán kết|Chung kết|Tranh hạng|phân hạng|1\/8|1\/16/i;
const EVENT_TYPES = new Set(['goal', 'yellow', 'red']);

// Team table rows rebuilt from finished matches, so scores typed in admin move the standings.
export function teamStats(teams, matches) {
  const st = new Map(teams.map(t => [t.id, { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]));
  for (const m of matches) {
    if (m.status !== 'Đã kết thúc' || m.homeScore == null || m.awayScore == null || KNOCKOUT.test(m.round || '')) continue;
    const h = st.get(m.homeTeamId), a = st.get(m.awayTeamId);
    if (!h || !a) continue;
    h.played++; a.played++;
    h.goalsFor += m.homeScore; h.goalsAgainst += m.awayScore; a.goalsFor += m.awayScore; a.goalsAgainst += m.homeScore;
    if (m.homeScore > m.awayScore) { h.won++; a.lost++; h.points += 3; }
    else if (m.homeScore < m.awayScore) { a.won++; h.lost++; a.points += 3; }
    else { h.drawn++; a.drawn++; h.points++; a.points++; }
  }
  return teams.map(t => ({ ...t, ...st.get(t.id) }));
}

// Yellow/red counts per side, from the per-player events typed for a match.
export function cardsFromEvents(m, events) {
  const mine = events.filter(e => e.matchId === m.id && (e.eventType === 'yellow' || e.eventType === 'red'));
  if (!mine.length) return null;
  const n = (team, type) => mine.filter(e => e.teamId === team && e.eventType === type).length;
  return { home: { y: n(m.homeTeamId, 'yellow'), r: n(m.homeTeamId, 'red') }, away: { y: n(m.awayTeamId, 'yellow'), r: n(m.awayTeamId, 'red') } };
}

// One typed event row → stored event (goal / yellow / red for a player of one side).
export function cleanEvent(e, m) {
  if (!isObj(e) || !EVENT_TYPES.has(e.eventType)) return null;
  const teamId = e.teamId === m.homeTeamId || e.side === 'home' ? m.homeTeamId : e.teamId === m.awayTeamId || e.side === 'away' ? m.awayTeamId : null;
  const name = String(e.playerName || '').trim().slice(0, 60);
  if (teamId == null || !name) return null;
  const num = e.playerNumber === '' || e.playerNumber == null ? null : Math.trunc(Number(e.playerNumber));
  const min = e.minute === '' || e.minute == null ? null : Math.trunc(Number(e.minute));
  return { matchId: m.id, teamId, playerId: 0, playerName: name, playerNumber: Number.isFinite(num) && num >= 0 ? num : null, eventType: e.eventType, minute: Number.isFinite(min) && min >= 0 ? min : null };
}

export function createStore(seed, { now: now0 = Date.now(), storage = globalThis.localStorage, news = seed.news || [], persistAdmin = true } = {}) {
  let now = now0;
  let today = vnToday(now);
  const db = shiftDates(seed, daysBetween(seed.anchor, today));
  // With a real backend the admin overrides must not come from (or go to) this browser.
  const adminStorage = persistAdmin ? storage : null;

  const over = readJSON(adminStorage, K.over, {}, isObj);
  const ov = {
    matches: isObj(over.matches) ? over.matches : {},
    added: Array.isArray(over.added) ? over.added.filter(m => isObj(m) && Number.isInteger(m.id)) : [],
    tournaments: isObj(over.tournaments) ? over.tournaments : {},
    banners: isObj(over.banners) ? over.banners : {},
    events: isObj(over.events) ? over.events : {},
  };
  const save = (key, v, st = storage) => { try { st?.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
  const saveOver = () => save(K.over, ov, adminStorage);

  // ---- tournaments & matches (merged views, rebuilt after each admin write) ----
  let T, M, E, byId;
  function rebuild() {
    T = db.tournaments.map(t => ({ ...t, ...(isObj(ov.tournaments[t.id]) ? ov.tournaments[t.id] : {}) }));
    M = [];
    for (const t of T) for (const m of t.D?.matches || []) M.push({ tournamentId: t.id, sport: t.sport, friendly: false, ...m });
    for (const m of db.friendlies) M.push({ ...m, friendly: true, tournamentId: null });
    M = M.map(m => (isObj(ov.matches[m.id]) ? { ...m, ...ov.matches[m.id], id: m.id } : m));
    for (const m of ov.added) M.push({ friendly: true, tournamentId: null, ...m, ...(isObj(ov.matches[m.id]) ? ov.matches[m.id] : {}), id: m.id });
    M = M.map(m => { const st = clockState(m, now); return { ...m, status: STATUS_TXT[st], live: st === 'live' }; });
    // Events (scorers, cards) per football tournament, with the matches edited in admin swapped in.
    E = new Map();
    for (const t of T) {
      if (t.sport !== 'bong-da' || !t.D) continue;
      const ids = new Set((t.D.matches || []).map(m => m.id));
      const base = (t.D.events || []).filter(e => !Array.isArray(ov.events[e.matchId]));
      const typed = Object.entries(ov.events).filter(([id, list]) => ids.has(Number(id)) && Array.isArray(list)).flatMap(([, list]) => list);
      E.set(t.id, [...base, ...typed]);
    }
    // Friendlies carry no cards; football tournament cards always follow the player events.
    M = M.map(m => (m.friendly ? { ...m, cards: null } : E.has(m.tournamentId) ? { ...m, cards: cardsFromEvents(m, E.get(m.tournamentId)) } : m));
    byId = new Map(M.map(m => [m.id, m]));
  }
  rebuild();

  const matchState = m => clockState(m, now);
  // Called every minute in the browser: returns true when some match changed state.
  function tick(t = Date.now()) {
    const before = M.map(m => m.status).join();
    now = t; today = vnToday(now); rebuild();
    return M.map(m => m.status).join() !== before;
  }
  const order = (a, b) => `${a.matchDate || ''} ${a.matchTime || ''}`.localeCompare(`${b.matchDate || ''} ${b.matchTime || ''}`) || a.id - b.id;

  function matches({ sport, tournamentId, friendly, state, date } = {}) {
    const out = M.filter(m => (sport == null || m.sport === sport)
      && (tournamentId == null || m.tournamentId === tournamentId)
      && (friendly == null || !!m.friendly === friendly)
      && (date == null || m.matchDate === date)
      && (state == null || matchState(m) === state));
    out.sort(order);
    return state === 'finished' ? out.reverse() : out;
  }

  function standings(tournamentId) {
    const t = T.find(x => x.id === tournamentId);
    if (!t || t.format !== 'sets') return [];
    const rows = new Map((t.D?.teams || []).map(team => [team.id, { team, played: 0, won: 0, lost: 0, setsFor: 0, setsAgainst: 0, diff: 0 }]));
    for (const m of matches({ tournamentId, state: 'finished' })) {
      if (m.friendly || !Array.isArray(m.sets)) continue;
      const h = rows.get(m.homeTeamId), a = rows.get(m.awayTeamId);
      if (!h || !a) continue;
      let hs = 0, as = 0;
      for (const [x, y] of m.sets) x > y ? hs++ : as++;
      h.played++; a.played++;
      h.setsFor += hs; h.setsAgainst += as; a.setsFor += as; a.setsAgainst += hs;
      (hs > as ? h : a).won++; (hs > as ? a : h).lost++;
    }
    const list = [...rows.values()];
    for (const r of list) r.diff = r.setsFor - r.setsAgainst;
    return list.sort((a, b) => b.won - a.won || b.diff - a.diff || b.setsFor - a.setsFor || a.team.name.localeCompare(b.team.name, 'vi'));
  }

  // ---- shop ----
  const products = sport => db.products.filter(p => sport == null || p.sport === sport);
  const productById = id => db.products.find(p => p.id === Number(id)) || null;
  const price = p => p.salePrice ?? p.price;
  let cartLines = readJSON(storage, K.cart, [], Array.isArray)
    .filter(l => isObj(l) && productById(l.id))
    .map(l => ({ id: Number(l.id), qty: clampQty(l.qty) }));
  const saveCart = () => save(K.cart, cartLines);
  const cart = () => cartLines.map(l => ({ product: productById(l.id), qty: l.qty }));
  function cartSet(id, qty) {
    if (!productById(id)) return;
    id = Number(id);
    const i = cartLines.findIndex(l => l.id === id);
    if (Number(qty) === 0) { if (i >= 0) cartLines.splice(i, 1); }
    else if (i >= 0) cartLines[i].qty = clampQty(qty);
    else cartLines.push({ id, qty: clampQty(qty) });
    saveCart();
  }
  function cartAdd(id, qty = 1) {
    const cur = cartLines.find(l => l.id === Number(id));
    cartSet(id, (cur ? cur.qty : 0) + clampQty(qty));
  }
  const cartClear = () => { cartLines = []; saveCart(); };
  const cartTotal = () => cart().reduce((s, l) => s + price(l.product) * l.qty, 0);

  let orderList = readJSON(storage, K.orders, [], Array.isArray).filter(isObj);
  // Order confirmed by the server (/api/orders): keep it for the success page, empty the cart.
  function recordOrder(o) {
    orderList = [o, ...orderList.filter(x => x.code !== o.code)].slice(0, 20);
    save(K.orders, orderList);
    cartClear();
    return o;
  }
  function placeOrder(form) {
    const o = {
      code: '4S' + String(Math.floor(now / 1000) % 1000000).padStart(6, '0'),
      date: today, form: { ...form },
      lines: cart().map(l => ({ id: l.product.id, name: l.product.name, price: price(l.product), qty: l.qty })),
      total: cartTotal(),
    };
    orderList = [o, ...orderList];
    save(K.orders, orderList);
    cartClear();
    return o;
  }

  // ---- admin ----
  function saveMatch(patch) {
    if (!patch || !byId.has(patch.id)) return false;
    const { events, ...rest } = patch;
    const m = byId.get(patch.id);
    if (m.friendly) { delete rest.cards; delete rest.events; }
    ov.matches[patch.id] = { ...(ov.matches[patch.id] || {}), ...rest };
    if (Array.isArray(events) && !m.friendly && E.has(m.tournamentId)) ov.events[patch.id] = events.map(e => cleanEvent(e, m)).filter(Boolean);
    saveOver(); rebuild(); return true;
  }
  const matchEvents = id => { const m = byId.get(Number(id)); return m && E.has(m.tournamentId) ? E.get(m.tournamentId).filter(e => e.matchId === m.id) : []; };
  function addFriendly(m) {
    const id = Math.max(ADDED_BASE - 1, ...ov.added.map(x => x.id)) + 1;
    ov.added.push({ status: 'Sắp diễn ra', live: false, homeScore: null, awayScore: null, sets: null, round: 'Giao hữu', ...m, id, friendly: true, tournamentId: null });
    saveOver(); rebuild(); return id;
  }
  function saveTournament(patch) {
    if (!patch || !db.tournaments.some(t => t.id === patch.id)) return false;
    ov.tournaments[patch.id] = { ...(ov.tournaments[patch.id] || {}), ...patch };
    saveOver(); rebuild(); return true;
  }
  function saveBanner(patch) {
    if (!patch || !db.banners.some(b => b.id === patch.id)) return false;
    ov.banners[patch.id] = { ...(ov.banners[patch.id] || {}), ...patch };
    saveOver(); return true;
  }
  function resetDemo() {
    ov.matches = {}; ov.added = []; ov.tournaments = {}; ov.banners = {}; ov.events = {};
    for (const k of [K.over, K.cart, K.orders]) { try { storage?.removeItem(k); } catch { /* ignore */ } }
    cartLines = []; orderList = []; rebuild();
  }
  let admin = readJSON(storage, K.admin, false, v => v === true);
  function adminLogin(user, pass) {
    admin = user === db.admin.user && pass === db.admin.pass;
    if (admin) save(K.admin, true); else { try { storage?.removeItem(K.admin); } catch { /* ignore */ } }
    return admin;
  }

  return {
    get today() { return today; },
    tick,
    sports: db.sports,
    admin: db.admin,
    tournaments: sport => T.filter(t => sport == null || t.sport === sport),
    tournament: id => T.find(t => t.id === Number(id)) || null,
    matches, match: id => byId.get(Number(id)) || null, matchState, standings, matchEvents,
    teamOf(m, side) {
      const t = T.find(x => x.id === m.tournamentId);
      return t?.D?.teams?.find(x => x.id === m[side + 'TeamId']) || null;
    },
    news: () => [...news].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    newsItem: slug => news.find(a => a.slug === slug) || null,
    highlights: sport => db.highlights.filter(h => sport == null || h.sport === sport).sort((a, b) => b.date.localeCompare(a.date)),
    products, product: slug => db.products.find(p => p.slug === slug) || null, price,
    jobs: () => db.jobs, job: slug => db.jobs.find(j => j.slug === slug) || null,
    banners: () => db.banners.map(b => ({ ...b, ...(isObj(ov.banners[b.id]) ? ov.banners[b.id] : {}) })),
    footballData(id) {
      const t = T.find(x => x.id === Number(id));
      if (!t || t.sport !== 'bong-da' || !t.D?.tournament) return null;
      const ms = new Map(matches({ tournamentId: t.id }).map(m => [m.id, m]));
      const list = t.D.matches.map(m => ms.get(m.id) || m);
      return { D: { ...t.D, tournament: { ...t.D.tournament, ...(ov.tournaments[t.id] || {}) }, matches: list, events: E.get(t.id) || [], teams: teamStats(t.D.teams || [], list) }, S: t.S, img: t.img };
    },
    cart, cartAdd, cartSet, cartClear, cartTotal,
    placeOrder, recordOrder, orders: () => orderList,
    saveMatch, addFriendly, saveTournament, saveBanner, resetDemo, adminLogin,
    isAdmin: () => admin,
    adminLogout() { admin = false; try { storage?.removeItem(K.admin); } catch { /* ignore */ } },
  };
}

// Browser data: /api/db (D1 through the Worker) when it answers, else the static demo db.json
// (local preview without the Worker, admin edits then stay in this browser). News list comes from
// the static build (CMS → data/news.json → assets/data/news.json).
// The returned object is a stable facade: reloadStore() swaps the data behind it after an admin write.
let pending, current, isApi = false;
const fetchJSON = u => fetch(u, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : Promise.reject(new Error(u + ' ' + r.status))));
async function fresh() {
  const news = fetchJSON('/assets/data/news.json').catch(() => []);
  let db;
  try { db = await fetchJSON('/api/db'); isApi = true; } catch { db = await fetchJSON('/assets/data/db.json'); isApi = false; }
  return createStore(db, { news: await news, persistAdmin: !isApi });
}
export const usesApi = () => isApi;
export function loadStore() {
  pending ||= fresh().then(s => {
    current = s;
    return new Proxy({}, { get: (_, k) => (k === 'api' ? isApi : current[k]), has: (_, k) => k in current });
  });
  return pending;
}
export async function reloadStore() { current = await fresh(); }
