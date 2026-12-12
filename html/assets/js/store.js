// 4S Media demo data store: seed db + date shift + localStorage overrides, cart, orders, admin.
// No DOM use, so it also runs under Node for tests and the build.

const K = { over: '4s.overrides', cart: '4s.cart', orders: '4s.orders', admin: '4s.admin' };
const DATE_KEYS = new Set(['matchDate', 'startDate', 'endDate', 'date']);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const ADDED_BASE = 9000;

export const vnToday = now => new Date(now + 7 * 3600000).toISOString().slice(0, 10);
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

export function createStore(seed, { now = Date.now(), storage = globalThis.localStorage } = {}) {
  const today = vnToday(now);
  const db = shiftDates(seed, daysBetween(seed.anchor, today));

  const over = readJSON(storage, K.over, {}, isObj);
  const ov = {
    matches: isObj(over.matches) ? over.matches : {},
    added: Array.isArray(over.added) ? over.added.filter(m => isObj(m) && Number.isInteger(m.id)) : [],
    tournaments: isObj(over.tournaments) ? over.tournaments : {},
    banners: isObj(over.banners) ? over.banners : {},
  };
  const save = (key, v) => { try { storage?.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
  const saveOver = () => save(K.over, ov);

  // ---- tournaments & matches (merged views, rebuilt after each admin write) ----
  let T, M, byId;
  function rebuild() {
    T = db.tournaments.map(t => ({ ...t, ...(isObj(ov.tournaments[t.id]) ? ov.tournaments[t.id] : {}) }));
    M = [];
    for (const t of T) for (const m of t.D?.matches || []) M.push({ tournamentId: t.id, sport: t.sport, friendly: false, ...m });
    for (const m of db.friendlies) M.push({ ...m, friendly: true, tournamentId: null });
    M = M.map(m => (isObj(ov.matches[m.id]) ? { ...m, ...ov.matches[m.id], id: m.id } : m));
    for (const m of ov.added) M.push({ friendly: true, tournamentId: null, ...m, ...(isObj(ov.matches[m.id]) ? ov.matches[m.id] : {}), id: m.id });
    byId = new Map(M.map(m => [m.id, m]));
  }
  rebuild();

  const hasScore = m => (m.homeScore != null && m.awayScore != null) || (Array.isArray(m.sets) && m.sets.length > 0);
  function matchState(m) {
    if (m.live || m.status === 'Đang diễn ra') return 'live';
    if (m.status === 'Sắp diễn ra') return m.matchDate && m.matchDate < today ? 'unplayed' : 'upcoming';
    if (hasScore(m) || m.status === 'Đã kết thúc') return 'finished';
    return m.matchDate && m.matchDate < today ? 'unplayed' : 'upcoming';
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
    ov.matches[patch.id] = { ...(ov.matches[patch.id] || {}), ...patch };
    saveOver(); rebuild(); return true;
  }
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
    ov.matches = {}; ov.added = []; ov.tournaments = {}; ov.banners = {};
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
    today,
    sports: db.sports,
    admin: db.admin,
    tournaments: sport => T.filter(t => sport == null || t.sport === sport),
    tournament: id => T.find(t => t.id === Number(id)) || null,
    matches, match: id => byId.get(Number(id)) || null, matchState, standings,
    teamOf(m, side) {
      const t = T.find(x => x.id === m.tournamentId);
      return t?.D?.teams?.find(x => x.id === m[side + 'TeamId']) || null;
    },
    highlights: sport => db.highlights.filter(h => sport == null || h.sport === sport).sort((a, b) => b.date.localeCompare(a.date)),
    products, product: slug => db.products.find(p => p.slug === slug) || null, price,
    jobs: () => db.jobs, job: slug => db.jobs.find(j => j.slug === slug) || null,
    banners: () => db.banners.map(b => ({ ...b, ...(isObj(ov.banners[b.id]) ? ov.banners[b.id] : {}) })),
    footballData(id) {
      const t = T.find(x => x.id === Number(id));
      if (!t || t.sport !== 'bong-da' || !t.D?.tournament) return null;
      const ms = new Map(matches({ tournamentId: t.id }).map(m => [m.id, m]));
      return { D: { ...t.D, tournament: { ...t.D.tournament, ...(ov.tournaments[t.id] || {}) }, matches: t.D.matches.map(m => ms.get(m.id) || m) }, S: t.S, img: t.img };
    },
    cart, cartAdd, cartSet, cartClear, cartTotal,
    placeOrder, orders: () => orderList,
    saveMatch, addFriendly, saveTournament, saveBanner, resetDemo, adminLogin,
    isAdmin: () => admin,
    adminLogout() { admin = false; try { storage?.removeItem(K.admin); } catch { /* ignore */ } },
  };
}

let pending;
export function loadStore() {
  pending ||= fetch('/assets/data/db.json').then(r => r.json()).then(db => createStore(db));
  return pending;
}
