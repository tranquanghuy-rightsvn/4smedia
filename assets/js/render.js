// 4S Media — shared renderer for tournament pages.
// Used by the static generator (Node) and by pages/tournament.js in the browser to re-render on interaction.

// ---------- tiny HTML builder ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = s => String(s).replace(/[&<>"]/g, c => ESC[c]);
const VOID = new Set(['img', 'input', 'br', 'meta', 'link', 'hr', 'source', 'path', 'stop', 'ellipse']);
const ATTR = { className: 'class', htmlFor: 'for', tabIndex: 'tabindex', viewBox: 'viewBox', strokeWidth: 'stroke-width', strokeLinecap: 'stroke-linecap', strokeLinejoin: 'stroke-linejoin', stopColor: 'stop-color', stopOpacity: 'stop-opacity' };
export const raw = html => ({ __html: html });
const kids = c => c == null || c === false || c === true ? '' : Array.isArray(c) ? c.map(kids).join('') : typeof c === 'object' && '__html' in c ? c.__html : esc(c);
export function h(tag, attrs, ...children) {
  let a = '';
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false && !k.startsWith('aria-')) continue;
    if (k === 'style') { a += ` style="${esc(Object.entries(v).map(([p, x]) => `${p.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}: ${x}`).join('; '))}"`; continue; }
    a += ` ${ATTR[k] || k}="${esc(v === true && !k.startsWith('aria-') ? '' : v)}"`;
  }
  return VOID.has(tag) && !children.length ? `<${tag}${a}>` : `<${tag}${a}>${kids(children)}</${tag}>`;
}
const H = (...a) => raw(h(...a));

// ---------- brand ----------
const IMG = {};
export const setImages = m => Object.assign(IMG, m);
export const img = u => IMG[u] || u;

export const BRAND = { name: '4S Media', logo: '/assets/img/4s-mark.webp', full: '/assets/img/4smedia-logo.webp', first: '4S ', strong: 'MEDIA', tag: 'Trọn vẹn từng khoảnh khắc' };

// ---------- icons ----------
const ICON = {
  'Lịch thi đấu': 'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16m-12 4h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  'Bảng xếp hạng': 'M3 21h18M6 17v-4h2v4zm5 0V8h2v9zm5 0V3h2v14z',
  'Vua phá lưới': 'M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 1h8',
  'Thẻ phạt': 'M6 3h12v18H6zM9 17h6',
  'Sơ đồ thi đấu': 'M3 4h5v5H3zm0 11h5v5H3zm13-5h5v5h-5zM8 6h4v11H8m4-5h4',
  'Đội bóng': 'M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 9v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2',
  'Thông tin giải đấu': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-8h.01',
  'Trang chủ': 'M3 10l9-7 9 7M5 9v12h5v-6h4v6h5V9',
  'Truyền thông': 'M3 5h18v14H3zm7 3 6 4-6 4z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8a8 6 0 0 1 16 0',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5l-7 7 7 7',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  ball: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 8l3.5 2.5-1.3 4h-4.4l-1.3-4zM12 8V3.5m3.5 7 4.8-1.6m-6.1 5.6 2.7 4m-7.1-4-2.7 4m1.4-7.6L3.7 8.9',
  pin: 'M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};
export const icon = name => H('svg', { 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.75', strokeLinecap: 'round', strokeLinejoin: 'round' }, H('path', { d: ICON[name] || ICON['Thông tin giải đấu'] }));

// ---------- routes ----------
export const TAB_SLUG = { 'Lịch thi đấu': 'lich-thi-dau', 'Bảng xếp hạng': 'bang-xep-hang', 'Vua phá lưới': 'vua-pha-luoi', 'Thẻ phạt': 'the-phat', 'Sơ đồ thi đấu': 'so-do-thi-dau', 'Đội bóng': 'doi-bong', 'Thông tin giải đấu': 'thong-tin' };
export const SLUG_TAB = Object.fromEntries(Object.entries(TAB_SLUG).map(([k, v]) => [v, k]));
export const url = (id, tab, sub, subId) => { const b = '/giai-dau/' + id; return sub ? `${b}/${sub}/${subId}` : tab ? `${b}/${TAB_SLUG[tab]}` : b; };

// ---------- helpers (same rules as the original site) ----------
export const record = t => t ? `${Number(t.won) || 0}T - ${Number(t.drawn) || 0}H - ${Number(t.lost) || 0}B` : '';
const isOG = n => String(n || '').trim().toLocaleUpperCase('vi') === 'OG';
export const roundShort = e => {
  if (/Tứ kết/i.test(e)) return 'Tứ kết';
  if (/Bán kết/i.test(e)) return 'Bán kết';
  if (/Tranh hạng Ba/i.test(e)) return 'Tranh hạng Ba';
  if (/Chung kết/i.test(e)) return 'Chung kết';
  const t = String(e || '').match(/(?:Lượt|Vòng)\s*(\d+)/i)?.[1];
  return t ? `Vòng ${t}` : e || 'Vòng đấu';
};
export const dayLabel = (e, withDay = true) => {
  const [y, m, d] = String(e || '').split('-').map(Number);
  if (!y || !m || !d) return 'Chưa xác định ngày';
  const dt = new Date(Date.UTC(y, m - 1, d)), s = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return withDay ? `${['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][dt.getUTCDay()]} · ${s}` : s;
};
export const stageTag = e => String(e || '').match(/(?:Bán kết|Tranh hạng Ba|Chung kết) Serie [AB]\d*|(?:Tứ kết|Bán kết)(?:\s*\d+)?|Tranh hạng Ba|Chung kết/i)?.[0].toUpperCase() || '';
const cardsByTeam = events => {
  const m = new Map();
  for (const e of events) {
    if (e.eventType !== 'yellow' && e.eventType !== 'red') continue;
    const c = m.get(e.teamId) || { yellowCards: 0, redCards: 0 };
    if (e.eventType === 'yellow') c.yellowCards++; if (e.eventType === 'red') c.redCards++;
    m.set(e.teamId, c);
  }
  return m;
};
const cardsText = c => `${c?.yellowCards || 0}V · ${c?.redCards || 0}Đ`;
const matchKey = e => `${e.matchDate || ''} ${e.matchTime || ''} ${String(e.id || 0).padStart(10, '0')}`;
function discipline(yellowIds, teamId, matches) {
  const cards = Array.from(new Set(yellowIds.filter(Boolean))).map(id => matches.find(m => m.id === id)).filter(Boolean).sort((a, b) => matchKey(a).localeCompare(matchKey(b)));
  const own = matches.filter(m => m.homeTeamId === teamId || m.awayTeamId === teamId).sort((a, b) => matchKey(a).localeCompare(matchKey(b)));
  const susp = [];
  for (let i = 1; i < cards.length; i += 2) { const next = own.find(m => matchKey(m) > matchKey(cards[i])); susp.push(next ? roundShort(next.round) : 'Vòng tiếp theo'); }
  return { cardRounds: cards.map(m => roundShort(m.round)), suspensions: susp };
}
const findPlayer = (players, s) => {
  const n = String(s.name || '').trim().toLocaleLowerCase('vi'), num = s.number === '—' ? null : Number(s.number);
  return players.find(p => p.teamId === s.teamId && p.memberType !== 'staff' && (p.id === s.playerId || num !== null && Number(p.number) === num || String(p.name || '').trim().toLocaleLowerCase('vi') === n));
};
export const fold = e => e.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim();
const tierSort = list => { const t = { diamond: 0, gold: 1, silver: 2, bronze: 3, companion: 4 }; return [...list].sort((a, b) => (t[a.tier] ?? 4) - (t[b.tier] ?? 4) || a.sortOrder - b.sortOrder || a.id - b.id); };
const lum = c => { const n = parseInt(c, 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, k) => a + v * [.2126, .7152, .0722][k], 0); };
// Team colours come from data; darken mid-tones until white initials reach 4.5:1, keep light colours with dark ink.
export const badgeTone = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return { background: c || '#24533f', color: '#fff' }; const L = lum(m[1]); if ((L + .05) / .0556 >= 4.6) return { background: '#' + m[1], color: '#06140d' }; let x = m[1], f = 1; while (1.05 / (lum(x) + .05) < 4.6 && f > .2) { f -= .05; const n = parseInt(m[1], 16); x = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join(''); } return { background: '#' + x, color: '#fff' }; };
export const inkOn = c => badgeTone(c).color;
const partnerOn = (p, tid, page) => p.active && (!p.tournamentIds?.length || p.tournamentIds.includes(tid)) && (!p.pages || p.pages.includes(page));

// ---------- model: everything derived from the API payload ----------
// Same rule as the home page: finished when flagged, all matches done or past the end date; otherwise by start date.
const T_STATE = { active: 'Đang diễn ra', upcoming: 'Sắp diễn ra', finished: 'Đã kết thúc' };
const todayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const tState = (V, ms) => { const t = todayVN(); return V.status === 'Đã kết thúc' || (ms.length && ms.every(m => m.status === 'Đã kết thúc')) || (V.endDate && V.endDate < t) ? 'finished' : V.startDate && V.startDate > t ? 'upcoming' : 'active'; };
export function model(D, S, st) {
  const V = D.tournament, teams = D.teams || [], players = D.players || [], matches = D.matches || [], events = D.events || [];
  const stage1 = matches.filter(m => V.format === 'league' || V.format === 'round_robin' ? /^League · Vòng \d+$/i.test(m.round) : m.round.includes('Giai đoạn 1'));
  const team = id => teams.find(t => t.id === id);
  const tname = (id, label) => team(id)?.name || label || 'Chưa xác định';
  const roundLabel = e => {
    if (/^Vòng xếp hạng$/i.test(e)) return 'Vòng xếp hạng';
    if (/Tứ kết/i.test(e)) return 'Tứ kết';
    if (/Bán kết/i.test(e)) return 'Bán kết';
    if (/Tranh hạng Ba/i.test(e)) return 'Tranh hạng ba';
    if (/Chung kết/i.test(e)) return 'Chung kết';
    const t = e.match(/(?:Lượt|Vòng)\s*(\d+)/i)?.[1];
    return t ? `Vòng ${t}` : e || 'Vòng đấu';
  };
  const groupOf = e => e.match(/Bảng\s*([A-Z])/i)?.[1]?.toUpperCase() || '—';
  const teamGroup = id => {
    const t = team(id); if (t?.groupName) return t.groupName;
    const m = matches.find(m => (m.homeTeamId === id || m.awayTeamId === id) && groupOf(m.round) !== '—');
    return m ? groupOf(m.round) : 'Xếp hạng';
  };
  const scorers = Array.from(events.reduce((acc, e) => {
    if (e.eventType === 'goal' && isOG(e.playerName)) return acc;
    const p = players.find(p => p.id === e.playerId), num = e.playerNumber ?? e.number ?? p?.number ?? '—', name = e.playerName || p?.name || 'Chưa cập nhật';
    const key = `${e.teamId}|${num}|${name.toLocaleLowerCase('vi')}`;
    const o = acc.get(key) || { name, teamId: e.teamId, number: num, playerId: p?.id || 0, photoKey: !!p?.photoKey, goals: 0, yellow: 0, red: 0, yellowMatchIds: [], cards: [] };
    if (e.eventType === 'goal') o.goals++;
    if (e.eventType === 'yellow') { o.yellow++; if (!o.yellowMatchIds.includes(e.matchId)) o.yellowMatchIds.push(e.matchId); }
    if (e.eventType === 'red') o.red++;
    if (e.eventType === 'red' || e.eventType === 'yellow') { const m = matches.find(m => m.id === e.matchId); o.cards.push({ type: e.eventType, round: m?.round || 'Chưa rõ vòng đấu' }); }
    acc.set(key, o); return acc;
  }, new Map()).values()).map(s => { const p = findPlayer(players, s); return { ...s, ...(p ? { playerId: p.id, photoKey: !!p.photoKey } : {}), discipline: discipline(s.yellowMatchIds, s.teamId, matches) }; });
  const rank = list => {
    const fair = new Map();
    for (const e of events) fair.set(e.teamId, (fair.get(e.teamId) || 0) + (e.eventType === 'red' ? 3 : +(e.eventType === 'yellow')));
    const byPts = new Map();
    for (const t of list) { const a = byPts.get(t.points) || []; a.push(t); byPts.set(t.points, a); }
    const h2h = new Map();
    for (const [pts, grp] of byPts) {
      const ids = new Set(grp.map(t => t.id)), s = new Map(grp.map(t => [t.id, 0]));
      for (const m of stage1) {
        if (m.status !== 'Đã kết thúc' || m.homeScore === null || m.awayScore === null || !ids.has(m.homeTeamId) || !ids.has(m.awayTeamId)) continue;
        if (m.homeScore > m.awayScore) s.set(m.homeTeamId, (s.get(m.homeTeamId) || 0) + 3);
        else if (m.awayScore > m.homeScore) s.set(m.awayTeamId, (s.get(m.awayTeamId) || 0) + 3);
        else { s.set(m.homeTeamId, (s.get(m.homeTeamId) || 0) + 1); s.set(m.awayTeamId, (s.get(m.awayTeamId) || 0) + 1); }
      }
      h2h.set(pts, s);
    }
    return [...list].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const s = h2h.get(a.points);
      if (V.rankingRule === 'goal_difference') {
        const d = b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst); if (d) return d;
        if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
        if ((byPts.get(a.points)?.length || 0) === 2) return (s.get(b.id) || 0) - (s.get(a.id) || 0);
      } else {
        const x = (s.get(b.id) || 0) - (s.get(a.id) || 0); if (x) return x;
        if (b.won !== a.won) return b.won - a.won;
        const d = b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst); if (d) return d;
        if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
        const f = (fair.get(a.id) || 0) - (fair.get(b.id) || 0); if (f) return f;
      }
      return a.name.localeCompare(b.name, 'vi');
    });
  };
  const mode = st.mode || 'round';
  const keys = Array.from(new Set(matches.map(m => mode === 'round' ? roundLabel(m.round) : m.matchDate || 'Chưa xác định ngày')));
  if (mode === 'date') keys.sort();
  const sections = keys.map(k => ({ key: k, label: mode === 'date' ? dayLabel(k) : k, matches: matches.filter(m => mode === 'round' ? roundLabel(m.round) === k : (m.matchDate || 'Chưa xác định ngày') === k) }));
  const groups = Array.from(new Set(teams.map(t => teamGroup(t.id)))).sort().map(g => ({ group: g, teams: rank(teams.filter(t => teamGroup(t.id) === g)) }));
  const tabs = ['Lịch thi đấu', 'Bảng xếp hạng', 'Vua phá lưới', 'Thẻ phạt', ...matches.some(m => /Tứ kết|Bán kết|Chung kết/i.test(m.round)) ? ['Sơ đồ thi đấu'] : [], ...D.teamListVisible ? ['Đội bóng'] : [], 'Thông tin giải đấu'];
  const page = { 'Lịch thi đấu': 'schedule', 'Bảng xếp hạng': 'standings', 'Vua phá lưới': 'scorers', 'Thẻ phạt': 'cards', 'Đội bóng': 'teams' }[st.tab] || 'schedule';
  const topSponsors = [...tierSort(S.sponsors.filter(s => s.active && s.positions.includes('top'))), ...S.partners.filter(p => p.positions.includes('top') && partnerOn(p, V.id, page))];
  const round = st.round === '*' || sections.some(s => s.key === st.round) ? st.round : sections[0]?.key;
  const shown = sections.filter(s => round === '*' || s.key === round);
  const groupKeys = [...new Set(shown.flatMap(s => s.matches.map(m => groupOf(m.round))).filter(g => g !== '—'))].sort();
  const grp = groupKeys.includes(st.group) ? st.group : '';
  const q = fold(st.query || '');
  const visible = shown.map(s => ({ ...s, matches: s.matches.filter(m => (!grp || groupOf(m.round) === grp) && (!q || fold(`${tname(m.homeTeamId, m.homeLabel)} ${tname(m.awayTeamId, m.awayLabel)} ${m.pitch || ''}`).includes(q))) })).filter(s => s.matches.length);
  const rankGroup = groups.some(g => g.group === st.rankGroup) ? st.rankGroup : groups[0]?.group;
  return { D, S, st, V, teams, players, matches, events, team, tname, roundLabel, groupOf, teamGroup, scorers, groups, tabs, page, topSponsors, sections, round, groupKeys, grp, visible, rankGroup, mode, cardTotals: cardsByTeam(events) };
}

// ---------- shared pieces ----------
const scorerKey = s => `${s.teamId}|${s.number}|${s.name}`;
const teamName = (M, id, label) => h('b', null, H('span', null, M.tname(id, label)), id ? H('small', { className: 'team-record' }, record(M.team(id))) : null);
export const teamBadge = (M, id) => {
  const t = M.team(id);
  return t?.logoKey ? h('img', { className: 'team-logo', src: img(`/api/team-logo/${id}`), alt: `Logo ${t.name}`, loading: 'lazy' })
    : h('i', { style: badgeTone(t?.color || '#526071') }, (t?.shortName || t?.name || '—').slice(0, 2).toUpperCase());
};

function infoPanel(M) {
  const FMT = { cup: 'Vòng bảng + loại trực tiếp', groups: 'Vòng bảng', league: 'League', round_robin: 'Vòng tròn', custom: 'Thể thức tùy chỉnh' };
  const pitches = [...new Set(M.matches.map(m => m.pitch).filter(Boolean))].join(', ');
  const row = (dt, dd) => H('div', null, H('dt', null, dt), H('dd', null, dd));
  return h('section', { className: 'op-panel op-info' }, H('header', null, H('h2', null, icon('Thông tin giải đấu'), ' Thông tin giải đấu')),
    H('dl', null, FMT[M.V.format] && row('Thể thức', FMT[M.V.format]), row('Số đội', `${M.teams.length} đội`),
      M.groups.some(g => g.group !== 'Xếp hạng') && row('Số bảng', `${M.groups.filter(g => g.group !== 'Xếp hạng').length} bảng`),
      pitches && row('Sân thi đấu', pitches), M.V.venue && row('Địa điểm', M.V.venue)));
}

function topScorers(M) {
  const top = M.scorers.filter(s => s.goals > 0).sort((a, b) => b.goals - a.goals).slice(0, 3);
  if (!top.length) return '';
  return h('section', { className: 'op-panel op-scorers' },
    H('header', null, H('h2', null, icon('Vua phá lưới'), ' Vua phá lưới'), H('button', { 'data-tab-go': 'Vua phá lưới' }, 'Xem đầy đủ', icon('arrow'))),
    top.map((s, i) => H('button', { className: 'op-leader', 'data-scorer': scorerKey(s) }, H('span', null, i + 1),
      raw(s.photoKey && s.playerId ? h('img', { src: img(`/api/player-photo/${s.playerId}`), loading: 'lazy', alt: '' }) : teamBadge(M, s.teamId)),
      H('span', null, H('b', null, s.name), H('small', null, M.tname(s.teamId))), H('strong', null, s.goals, ' bàn'))));
}

function schedulePanel(M) {
  const { mode } = M, done = m => m.status === 'Đã kết thúc';
  const fixture = m => H('article', { className: `op-fixture ${!m.youtubeUrl && m.broadcastType !== 'livestream' && !done(m) ? 'has-book-live' : ''}${done(m) ? ' public-result-clickable' : ''}`, role: done(m) ? 'button' : null, tabIndex: done(m) ? 0 : null, 'data-match': done(m) ? m.id : null },
    H('time', null, H('b', null, m.matchTime), H('span', null, m.matchDate.split('-').reverse().join('/'))),
    H('strong', { className: 'op-group' }, mode === 'date' ? `${stageTag(m.round) || M.roundLabel(m.round)}${M.groupOf(m.round) === '—' ? '' : ` · Bảng ${M.groupOf(m.round)}`}` : stageTag(m.round) || M.groupOf(m.round)),
    H('div', { className: 'op-versus' },
      H('div', { className: 'home' }, raw(teamName(M, m.homeTeamId, m.homeLabel)), raw(teamBadge(M, m.homeTeamId))),
      H('strong', { className: 'match-score-main' }, H('span', null, m.homeScore === null ? 'VS' : `${m.homeScore} – ${m.awayScore}`), m.homePenalty !== null && H('small', null, 'Luân lưu ', m.homePenalty, ' – ', m.awayPenalty)),
      H('div', { className: 'away' }, raw(teamBadge(M, m.awayTeamId)), raw(teamName(M, m.awayTeamId, m.awayLabel))),
      m.youtubeUrl || (done(m) && m.photosUrl) ? H('span', { className: 'op-links' }, m.youtubeUrl && H('a', { className: 'op-live', href: '/truc-tiep/' + m.id }, icon('Truyền thông'), done(m) ? 'Xem lại' : 'Xem live'), done(m) && m.photosUrl && H('a', { className: 'op-photos', href: m.photosUrl, target: '_blank', rel: 'noopener' }, 'Ảnh trận'))
        : m.broadcastType === 'livestream' ? H('span', { className: 'op-live' }, 'Livestream')
          : done(m) ? null : H('a', { className: 'op-book', href: 'https://zalo.me/0905056188', target: '_blank', rel: 'noopener noreferrer', title: 'Liên hệ Zalo 0905 056 188 để đặt livestream', 'aria-label': `Đặt livestream trận ${M.tname(m.homeTeamId, m.homeLabel)} gặp ${M.tname(m.awayTeamId, m.awayLabel)} qua Zalo 0905 056 188` }, 'Đặt Livestream')),
    H('span', { className: 'op-pitch' }, m.pitch),
    H('div', { className: 'op-result' }, H('span', { className: `op-status ${done(m) ? 'done' : /Đang|Trực tiếp/i.test(m.status) ? 'live' : ''}` }, m.status),
      H('a', { href: url(M.V.id, null, 'tran-dau', m.id) }, H('small', null, 'Xem chi tiết'))));
  return h('div', { className: 'op-panel op-schedule' },
    H('div', { className: 'public-schedule-toolbar' }, H('h2', null, icon('Lịch thi đấu'), ' Lịch thi đấu'),
      H('div', { className: 'schedule-group-toggle', role: 'group', 'aria-label': 'Cách hiển thị lịch thi đấu' },
        H('button', { type: 'button', className: mode === 'round' ? 'active' : '', 'data-mode': 'round' }, 'Theo vòng đấu'),
        H('button', { type: 'button', className: mode === 'date' ? 'active' : '', 'data-mode': 'date' }, 'Theo ngày'))),
    H('div', { className: 'op-filters', 'aria-label': mode === 'round' ? 'Chọn vòng đấu' : 'Chọn ngày thi đấu' },
      M.sections.map(s => H('button', { 'aria-pressed': String(s.key === M.round), 'data-round': s.key }, s.label)),
      M.sections.length > 1 && H('button', { 'aria-pressed': String(M.round === '*'), 'data-round': '*' }, 'Tất cả')),
    M.groupKeys.length > 1 && H('div', { className: 'op-filters', 'aria-label': 'Lọc theo bảng' },
      H('button', { 'aria-pressed': String(!M.grp), 'data-group': '' }, 'Tất cả bảng'),
      M.groupKeys.map(g => H('button', { 'aria-pressed': String(M.grp === g), 'data-group': g }, 'Bảng ', g))),
    M.visible.map(s => H('section', { className: 'op-round' },
      H('span', { className: 'op-round-title' }, mode === 'round' && s.matches[0]?.matchDate && s.matches.every(m => m.matchDate === s.matches[0].matchDate) ? `${s.label} · ${dayLabel(s.matches[0].matchDate)}` : s.label),
      H('div', { className: 'op-fixture-list' },
        H('div', { className: 'op-fixture-head' }, H('span', null, 'THỜI GIAN'), H('span', null, mode === 'date' ? 'VÒNG ĐẤU' : 'BẢNG'), H('span', null, 'TRẬN'), H('span', null, 'SÂN THI ĐẤU'), H('span', null, 'TRẠNG THÁI')),
        s.matches.map(fixture)))),
    !M.visible.length && H('div', { className: 'public-empty' }, 'Không có trận đấu phù hợp.'));
}

function rankingPanel(M) {
  const cards = M.V.showCardsInStandings;
  return h('section', { className: 'op-panel op-ranking' }, H('header', null, H('h2', null, icon('Bảng xếp hạng'), ' Bảng xếp hạng')),
    M.groups.length > 1 && H('div', { className: 'op-filters', 'aria-label': 'Chọn bảng xếp hạng' },
      M.groups.map(({ group: g }) => H('button', { 'aria-pressed': String(M.rankGroup === g), 'data-rank': g }, g === 'Xếp hạng' ? g : `Bảng ${g}`))),
    M.groups.filter(g => g.group === M.rankGroup).map(({ group: g, teams }) => H('div', { className: 'op-table-wrap' }, H('table', { className: 'op-table' },
      H('caption', null, g === 'Xếp hạng' ? 'Xếp hạng chung' : `Bảng ${g}`),
      H('thead', null, H('tr', null, H('th', { scope: 'col' }, '#'), H('th', { scope: 'col' }, 'Đội bóng'), H('th', { scope: 'col' }, 'Trận'),
        H('th', { scope: 'col', className: 'op-extra' }, 'T'), H('th', { scope: 'col', className: 'op-extra' }, 'H'), H('th', { scope: 'col', className: 'op-extra' }, 'B'),
        H('th', { scope: 'col', className: 'op-extra', title: 'Bàn thắng' }, 'BT'), H('th', { scope: 'col', className: 'op-extra', title: 'Bàn thua' }, 'BB'),
        H('th', { scope: 'col' }, 'HS'), cards && H('th', { scope: 'col' }, 'Thẻ'), H('th', { scope: 'col' }, 'Điểm'))),
      H('tbody', null, teams.map((t, i) => H('tr', null, H('td', null, H('span', { className: `op-place ${i < 2 ? 'leading' : ''}` }, i + 1)),
        H('th', { scope: 'row' }, H('span', { className: 'op-table-team' }, raw(teamBadge(M, t.id)), t.name)),
        H('td', null, t.played), H('td', { className: 'op-extra' }, t.won), H('td', { className: 'op-extra' }, t.drawn), H('td', { className: 'op-extra' }, t.lost),
        H('td', { className: 'op-extra' }, t.goalsFor), H('td', { className: 'op-extra' }, t.goalsAgainst),
        H('td', null, t.goalsFor - t.goalsAgainst > 0 ? '+' : '', t.goalsFor - t.goalsAgainst),
        cards && H('td', null, cardsText(M.cardTotals.get(t.id))), H('td', null, H('strong', { className: 'op-points' }, t.points)))))))),
    !M.groups.length && H('p', null, 'Chưa có dữ liệu xếp hạng.'),
    H('p', { className: 'op-rule' }, 'Xếp hạng: ', M.V.rankingRule === 'goal_difference' ? 'Hiệu số → Bàn thắng → Đối đầu (2 đội)' : 'Đối đầu → Số trận thắng → Hiệu số → Bàn thắng → Fair Play'));
}

// ---------- tab bodies ----------
const dataTable = (heads, rows) => h('div', { className: 'data-table-wrap' },
  H('table', null, H('thead', null, H('tr', null, heads.map(x => H('th', null, x)))),
    H('tbody', null, rows.map(r => H('tr', null, r.map((c, i) => H('td', { 'data-label': heads[i] }, c)))))),
  !rows.length && H('div', { className: 'empty-state' }, icon('ball'), H('p', { className: 'empty-title' }, 'Chưa có dữ liệu'), H('p', null, 'Hãy nhấn nút thêm mới để bắt đầu.')));

function scorersTab(M) {
  return dataTable(['#', 'Cầu thủ', 'Số áo', 'Đội bóng', 'Bàn thắng'], M.scorers.filter(s => s.goals).sort((a, b) => b.goals - a.goals).map((s, i) => [i + 1,
    H('button', { className: 'scorer-name-button', type: 'button', 'data-scorer': scorerKey(s) },
      s.photoKey && s.playerId ? H('img', { src: img(`/api/player-photo/${s.playerId}`), alt: s.name }) : H('i', null, s.name.split(' ').slice(-1)[0][0]),
      H('span', null, H('b', null, s.name), H('small', null, 'Xem các trận đã ghi bàn'))),
    s.number === '—' ? '—' : `Số ${s.number}`, M.tname(s.teamId), H('b', null, s.goals)]));
}

const cardCount = (n, kind) => H('span', { className: n ? `premium-card-count ${kind}` : 'premium-zero' }, n);
function cardsTab(M) {
  const f = M.st.cards || {}, all = M.scorers.filter(s => s.yellow || s.red);
  const rounds = [...new Set(all.flatMap(s => s.cards.map(c => c.round)))];
  const rows = all.flatMap(s => {
    if (f.team && String(s.teamId) !== f.team || !fold(s.name).includes(fold((f.q || '').trim()))) return [];
    const cards = s.cards.filter(c => !f.round || f.round === c.round), y = cards.filter(c => c.type === 'yellow').length, r = cards.filter(c => c.type === 'red').length;
    return (f.type === 'yellow' ? y : f.type === 'red' ? r : y + r) ? [{ ...s, cards, yellow: y, red: r }] : [];
  }).sort((a, b) => b.red * 3 + b.yellow - (a.red * 3 + a.yellow));
  const opt = (v, label, cur) => H('option', { value: v, selected: cur === v ? true : null }, label);
  const body = rows.length ? H('div', { className: 'premium-scroll' }, H('table', { className: 'premium-table premium-discipline' },
    H('thead', null, H('tr', null, ['STT', 'Cầu thủ', 'Số áo', 'Đội bóng', 'Thẻ vàng', 'Thẻ đỏ', 'Chi tiết thẻ và án phạt'].map(x => H('th', { scope: 'col' }, x)))),
    H('tbody', null, rows.map((s, i) => H('tr', null, H('td', { className: 'premium-order' }, i + 1), H('td', { className: 'premium-player' }, s.name),
      H('td', null, H('span', { className: 'premium-shirt', 'aria-label': `Số áo ${s.number}` }, s.number)),
      H('td', null, H('span', { className: 'premium-team-line' }, raw(teamBadge(M, s.teamId)), H('span', null, M.team(s.teamId)?.name || 'Chưa xác định'))),
      H('td', { className: 'premium-yellow', 'aria-label': `Thẻ vàng: ${s.yellow}` }, cardCount(s.yellow, 'yellow')),
      H('td', { className: 'premium-red', 'aria-label': `Thẻ đỏ: ${s.red}` }, cardCount(s.red, 'red')),
      H('td', { className: 'premium-detail' }, H('details', null, H('summary', null, 'Xem chi tiết'), H('ul', null, s.cards.map(c => H('li', null, c.type === 'yellow' ? 'Thẻ vàng' : 'Thẻ đỏ', ' · ', c.round))),
        s.discipline.suspensions.length > 0 && H('p', null, 'Án theo quy tắc tích lũy hiện có: ', s.discipline.suspensions.join(', ')))))))))
    : H('p', { className: 'premium-empty', role: 'status' }, all.length ? 'Không có cầu thủ phù hợp với bộ lọc.' : 'Chưa có dữ liệu thẻ phạt.');
  return h('section', { className: 'premium-panel' }, H('header', { className: 'premium-heading' }, H('div', null, H('h2', null, 'Thẻ phạt'))),
    H('dl', { className: 'premium-summary' }, H('div', null, H('dt', null, 'Tổng thẻ vàng'), H('dd', null, cardCount(all.reduce((a, s) => a + s.yellow, 0), 'yellow'))),
      H('div', null, H('dt', null, 'Tổng thẻ đỏ'), H('dd', null, cardCount(all.reduce((a, s) => a + s.red, 0), 'red'))), H('div', null, H('dt', null, 'Cầu thủ nhận thẻ'), H('dd', null, all.length))),
    H('div', { className: 'premium-filters' },
      H('label', null, 'Cầu thủ', H('input', { type: 'search', placeholder: 'Tìm theo tên…', value: f.q || '', 'data-card': 'q' })),
      H('label', null, 'Đội bóng', H('select', { 'data-card': 'team' }, opt('', 'Tất cả đội bóng', f.team || ''), M.teams.map(t => opt(String(t.id), t.name, f.team || '')))),
      H('label', null, 'Loại thẻ', H('select', { 'data-card': 'type' }, opt('', 'Tất cả thẻ', f.type || ''), opt('yellow', 'Thẻ vàng', f.type || ''), opt('red', 'Thẻ đỏ', f.type || ''))),
      H('label', null, 'Vòng đấu', H('select', { 'data-card': 'round' }, opt('', 'Tất cả vòng đấu', f.round || ''), rounds.map(r => opt(r, r, f.round || ''))))),
    body);
}

const TEAM_STATS = [['Cầu thủ', 'playerCount'], ['Trận', 'played'], ['Thắng', 'won'], ['Hòa', 'drawn'], ['Thua', 'lost'], ['Điểm', 'points']];
function teamsTab(M, teamId) {
  const view = teamId ? 'cards' : M.st.view || 'cards', list = M.teams.filter(t => !teamId || t.id === teamId);
  const actions = t => H('div', { className: 'premium-team-actions' }, teamId ? H('a', { href: url(M.V.id, 'Đội bóng') }, 'Về danh sách đội') : H('a', { href: url(M.V.id, null, 'doi-bong', t.id) }, 'Xem hồ sơ đội bóng'));
  const ident = t => H('div', { className: 'premium-identity' }, H('div', { className: 'premium-team-logo' }, raw(teamBadge(M, t.id))),
    H('div', null, H('h3', null, t.name), H('p', null, [t.shortName, t.groupName && `Bảng ${t.groupName}`].filter(Boolean).join(' · ') || 'Đội bóng tham dự')));
  return h('section', { className: 'premium-panel' }, H('header', { className: 'premium-heading' }, H('div', null, H('h2', null, teamId ? 'Thống kê đội bóng' : 'Đội bóng')),
    !teamId && H('div', { className: 'premium-view', role: 'group', 'aria-label': 'Chế độ hiển thị' }, [['cards', 'Dạng thẻ'], ['table', 'Dạng bảng']].map(([k, l]) => H('button', { type: 'button', 'aria-pressed': String(view === k), 'data-view': k }, l)))),
    list.length ? view === 'cards' ? H('div', { className: 'premium-grid' }, list.map(t => H('article', { className: 'premium-team-card' }, ident(t),
      H('dl', null, TEAM_STATS.map(([l, k]) => H('div', { className: k === 'points' ? 'premium-points' : '' }, H('dt', null, l), H('dd', null, t[k] ?? '—')))), actions(t))))
      : H('div', { className: 'premium-scroll', tabIndex: 0, 'aria-label': 'Bảng thống kê đội bóng' }, H('table', { className: 'premium-table' },
        H('thead', null, H('tr', null, ['Đội bóng', ...TEAM_STATS.map(([l]) => l), 'Hồ sơ'].map(x => H('th', { scope: 'col' }, x)))),
        H('tbody', null, list.map(t => H('tr', null, H('td', null, ident(t)), TEAM_STATS.map(([, k]) => H('td', { className: k === 'points' ? 'premium-points' : '' }, t[k] ?? '—')), H('td', null, actions(t)))))))
      : H('p', { className: 'premium-empty' }, 'Chưa có đội bóng.'));
}

function bracketTab(M) {
  const ms = M.matches, by = re => ms.filter(m => re.test(m.round)).sort((a, b) => a.round.localeCompare(b.round, 'vi'));
  const qf = by(/Tứ kết \d/i), sf = by(/Bán kết \d/i), fin = by(/Chung kết/i).find(m => !/Tranh/i.test(m.round)), third = by(/Tranh hạng/i)[0];
  const side = (m, s) => {
    const id = s === 'home' ? m.homeTeamId : m.awayTeamId, label = s === 'home' ? m.homeLabel : m.awayLabel, t = M.team(id), sc = s === 'home' ? m.homeScore : m.awayScore, pen = s === 'home' ? m.homePenalty : m.awayPenalty;
    return H('div', { className: 'bracket-team' }, t?.logoKey ? H('img', { src: img(`/api/team-logo/${id}`), alt: '' }) : H('i', { style: badgeTone(t?.color || '#dfe6ea') }, t?.shortName?.slice(0, 2) || '?'),
      H('b', null, label || M.tname(id)), sc != null && H('strong', null, sc, pen == null ? null : H('small', null, ' (', pen, ')')));
  };
  const match = (m, label) => H('article', { className: 'bracket-match' }, H('span', null, label), m ? [side(m, 'home'), side(m, 'away')] : H('div', { className: 'bracket-wait' }, 'Chưa có lịch'));
  if (ms.some(m => /Serie [AB]/i.test(m.round))) return h('div', null, ['A', 'B'].map(x => {
    const s = ms.filter(m => m.round.includes(`Serie ${x}`));
    return H('div', { className: 'bracket-board' }, H('header', null, H('h2', null, 'Serie ', x)), H('div', { className: 'bracket-tree' },
      H('section', { className: 'bracket-round' }, H('h3', null, 'BÁN KẾT'), [1, 2].map(i => match(s.find(m => m.round.endsWith(`Bán kết Serie ${x}${i}`)), `Bán kết Serie ${x}${i}`))),
      H('section', { className: 'bracket-round' }, H('h3', null, 'CHUNG KẾT'), match(s.find(m => m.round.endsWith(`Chung kết Serie ${x}`)), `Chung kết Serie ${x}`),
        H('h3', null, 'TRANH HẠNG BA'), match(s.find(m => m.round.endsWith(`Tranh hạng Ba Serie ${x}`)), `Tranh hạng Ba Serie ${x}`))));
  }));
  return h('div', { className: 'bracket-board' }, H('header', null, H('h2', null, 'Sơ đồ vòng loại trực tiếp'), H('p', null, qf.length ? 'Tứ kết · Bán kết · Chung kết' : 'Bán kết · Chung kết')),
    H('div', { className: 'bracket-tree' }, qf.length > 0 && H('section', { className: 'bracket-round quarter' }, H('h3', null, 'TỨ KẾT'), [0, 1, 2, 3].map(i => match(qf[i], `Tứ kết ${i + 1}`))),
      H('section', { className: 'bracket-round semi' }, H('h3', null, 'BÁN KẾT'), [0, 1].map(i => match(sf[i], `Bán kết ${i + 1}`))),
      H('section', { className: 'bracket-round final' }, H('h3', null, 'CHUNG KẾT'), match(fin, 'Chung kết'), H('h3', { className: 'third-title' }, 'TRANH HẠNG BA'), match(third, 'Tranh hạng Ba'))));
}

// ---------- custom format ("Vòng xếp hạng & phân hạng") ----------
const CRIT = { points: 'Điểm', goalDifference: 'Hiệu số', goalsFor: 'Bàn thắng', headToHead: 'Đối đầu nếu có', fairPlay: 'Ít thẻ phạt hơn', draw: 'BTC bốc thăm' };
const defaultCfg = (n = 5, per = 2) => ({ version: 1, matchesPerTeam: per, scheduleMode: 'auto', requirePenalties: true, points: { win: 3, penaltyWin: 2, penaltyLoss: 1, draw: 1, loss: 0 }, criteria: ['points', 'goalDifference', 'goalsFor', 'headToHead', 'fairPlay', 'draw'], yellowWeight: 1, redWeight: 3, placements: [{ key: 'final', name: 'Chung kết', homeRank: 1, awayRank: 2 }, ...n >= 4 ? [{ key: 'third', name: 'Tranh hạng ba', homeRank: 3, awayRank: 4 }] : []] });
const parseJSON = (v, d) => { try { return (typeof v === 'string' ? JSON.parse(v) : v) || d; } catch { return d; } };
const isRanking = m => m.customStage === 'ranking', played = m => m.status === 'Đã kết thúc' && Number.isInteger(m.homeScore) && Number.isInteger(m.awayScore);
const pts = (m, c) => m.homeScore > m.awayScore ? [c.points.win, c.points.loss] : m.homeScore < m.awayScore ? [c.points.loss, c.points.win]
  : Number.isInteger(m.homePenalty) && Number.isInteger(m.awayPenalty) && m.homePenalty !== m.awayPenalty ? m.homePenalty > m.awayPenalty ? [c.points.penaltyWin, c.points.penaltyLoss] : [c.points.penaltyLoss, c.points.penaltyWin] : [c.points.draw, c.points.draw];
const fingerprint = (teams, games, events, c) => JSON.stringify({ teams: teams.map(t => t.id).sort((a, b) => a - b), config: { matchesPerTeam: c.matchesPerTeam, points: c.points, criteria: c.criteria, requirePenalties: c.requirePenalties, yellowWeight: c.yellowWeight, redWeight: c.redWeight },
  games: games.filter(isRanking).map(m => [m.id, m.homeTeamId, m.awayTeamId, m.status, m.homeScore, m.awayScore, m.homePenalty, m.awayPenalty]).sort((a, b) => a[0] - b[0]),
  cards: events.filter(e => games.some(m => isRanking(m) && m.id === e.matchId) && ['yellow', 'red'].includes(e.eventType)).map(e => [e.matchId, e.teamId, e.eventType]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) });
function customStandings(teams, games, events, c, state) {
  const rg = games.filter(isRanking), fp = fingerprint(teams, games, events, c), ids = new Set(teams.map(t => t.id)), errors = [], count = new Map(teams.map(t => [t.id, 0])), pairs = new Set();
  const row = new Map(teams.map(t => [t.id, { ...t, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, penaltyWon: 0, penaltyLost: 0, yellowCards: 0, redCards: 0, fairPlay: 0, rank: null, rankLabel: '' }]));
  for (const m of rg) {
    const a = row.get(m.homeTeamId), b = row.get(m.awayTeamId);
    if (!a || !b || a.id === b.id) { errors.push('Có trận thiếu đội hoặc đội không thuộc giải'); continue; }
    const k = [a.id, b.id].sort((x, y) => x - y).join(':');
    if (pairs.has(k)) errors.push('Có cặp đấu lặp lại');
    pairs.add(k); count.set(a.id, count.get(a.id) + 1); count.set(b.id, count.get(b.id) + 1);
    if (!played(m)) continue;
    if (m.homeScore === m.awayScore && c.requirePenalties && (!Number.isInteger(m.homePenalty) || !Number.isInteger(m.awayPenalty) || m.homePenalty === m.awayPenalty)) { errors.push('Trận hòa chưa có kết quả luân lưu'); continue; }
    a.played++; b.played++; a.goalsFor += m.homeScore; a.goalsAgainst += m.awayScore; b.goalsFor += m.awayScore; b.goalsAgainst += m.homeScore;
    const [pa, pb] = pts(m, c); a.points += pa; b.points += pb;
    if (m.homeScore > m.awayScore) { a.won++; b.lost++; } else if (m.homeScore < m.awayScore) { b.won++; a.lost++; }
    else { a.drawn++; b.drawn++; if (Number.isInteger(m.homePenalty) && Number.isInteger(m.awayPenalty) && m.homePenalty !== m.awayPenalty) { (m.homePenalty > m.awayPenalty ? a : b).penaltyWon++; (m.homePenalty > m.awayPenalty ? b : a).penaltyLost++; } }
  }
  for (const e of events) { if (!rg.some(m => m.id === e.matchId) || !ids.has(e.teamId)) continue; const t = row.get(e.teamId); if (e.eventType === 'yellow') t.yellowCards++; if (e.eventType === 'red') t.redCards++; }
  for (const t of row.values()) t.fairPlay = t.yellowCards * c.yellowWeight + t.redCards * c.redWeight;
  const mismatches = teams.filter(t => count.get(t.id) !== c.matchesPerTeam).map(t => ({ id: t.id, name: t.name, count: count.get(t.id) || 0, target: c.matchesPerTeam })), unresolved = [], notes = [];
  const split = (list, i) => {
    if (list.length <= 1) return [list];
    const crit = c.criteria[i] || 'draw';
    if (crit === 'draw') {
      const d = state.draws.find(d => d.fingerprint === fp && d.ids.length === list.length && d.ids.every(id => list.some(t => t.id === id)) && new Set(d.order).size === list.length && d.order.every(id => list.some(t => t.id === id)));
      if (d) return d.order.map(id => [list.find(t => t.id === id)]);
      unresolved.push({ ids: list.map(t => t.id), names: list.map(t => t.name) }); return [list];
    }
    let val = t => crit === 'goalDifference' ? t.goalsFor - t.goalsAgainst : crit === 'fairPlay' ? -t.fairPlay : t[crit];
    if (crit === 'headToHead') {
      const hh = rg.filter(m => list.some(t => t.id === m.homeTeamId) && list.some(t => t.id === m.awayTeamId));
      if (hh.length !== list.length * (list.length - 1) / 2 || hh.some(m => !played(m))) { notes.push('Đối đầu chưa đủ giữa các đội đồng hạng; bỏ qua tiêu chí đối đầu nếu không có đủ trận'); return split(list, i + 1); }
      const s = new Map(list.map(t => [t.id, 0]));
      for (const m of hh) { const [a, b] = pts(m, c); s.set(m.homeTeamId, s.get(m.homeTeamId) + a); s.set(m.awayTeamId, s.get(m.awayTeamId) + b); }
      val = t => s.get(t.id);
    }
    const g = new Map();
    for (const t of list) { const v = val(t); g.set(v, [...g.get(v) || [], t]); }
    return [...g.entries()].sort((a, b) => b[0] - a[0]).flatMap(([, l]) => split(l, i + 1));
  };
  let rank = 1; const standings = [];
  for (const grp of split([...row.values()].sort((a, b) => a.id - b.id), 0)) {
    for (const t of grp) { t.rank = grp.length === 1 ? rank : null; t.rankLabel = grp.length === 1 ? String(rank) : `${rank}–${rank + grp.length - 1}`; standings.push(t); }
    rank += grp.length;
  }
  const complete = rg.length > 0 && teams.length > 1 && !mismatches.length && !errors.length && rg.every(played);
  return { standings, unresolved, notes: [...new Set(notes)], errors: [...new Set(errors)], mismatches, complete, fingerprint: fp, locked: state.locked, stale: state.locked && (state.stale || state.confirmedFingerprint !== fp), finished: rg.filter(played).length, total: rg.length };
}
function customTab(M) {
  const V = M.V, cfg = parseJSON(V.customConfig, defaultCfg(M.teams.length)), state = { locked: false, stale: false, draws: [], manualPairs: {}, ...parseJSON(V.customState, {}) };
  const d = customStandings(M.teams, M.matches, M.events, cfg, state), rg = M.matches.filter(isRanking).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id), pl = M.matches.filter(m => m.customStage === 'placement');
  const day = M.st.customDay || 'all', w = (id, l) => M.team(id)?.name || l || 'Chờ xác định';
  const detail = m => played(m) ? H('button', { type: 'button', 'data-match': m.id }, 'Chi tiết trận') : null;
  const score = m => [H('b', null, played(m) ? `${m.homeScore} – ${m.awayScore}` : 'VS'), m.homePenalty != null && H('small', null, 'LL ', m.homePenalty, ' – ', m.awayPenalty)];
  return h('div', { className: 'custom-workspace' },
    H('header', { className: 'custom-workspace-head' }, H('div', null, H('h2', null, 'Vòng xếp hạng & phân hạng'), H('p', null, M.teams.length, ' đội · ', cfg.matchesPerTeam, ' trận mỗi đội · ', d.finished, '/', d.total, ' trận hoàn thành')),
      H('div', { className: 'custom-actions' }, H('button', { type: 'button', 'data-export': 'schedule' }, 'Xuất lịch CSV'), H('button', { type: 'button', 'data-export': 'ranking' }, 'Xuất BXH CSV'), H('button', { type: 'button', 'data-print': '' }, 'In / lưu PDF'))),
    H('p', { className: 'custom-rule-note' }, cfg.criteria.map(k => CRIT[k]).join(' → '), H('br'), 'Thắng ', cfg.points.win, ' · Thắng LL ', cfg.points.penaltyWin, ' · Thua LL ', cfg.points.penaltyLoss, ' · Thua ', cfg.points.loss, '. Bàn luân lưu không tính vào bàn thắng và hiệu số.'),
    d.stale && H('div', { className: 'custom-warning', role: 'alert' }, H('b', null, 'Vòng xếp hạng đã thay đổi sau khi chốt cặp phân hạng.'), H('p', null, 'Các cặp đã chốt được giữ nguyên. BTC cần kiểm tra và xác nhận lại trước khi nhập kết quả phân hạng.')),
    H('section', { className: 'custom-section' }, H('div', { className: 'custom-section-head' }, H('h3', null, '1. Lịch thi đấu vòng xếp hạng'),
      H('div', { className: 'custom-actions' }, H('label', null, 'Lọc ngày', H('select', { 'data-custom-day': '' }, H('option', { value: 'all', selected: day === 'all' ? true : null }, 'Tất cả ngày'),
        [...new Set(rg.map(m => m.matchDate))].sort().map(x => H('option', { value: x, selected: day === x ? true : null }, x.split('-').reverse().join('/'))))))),
      d.mismatches.length > 0 && H('p', { className: 'custom-warning' }, 'Chưa đủ lịch: ', d.mismatches.map(x => `${x.name} ${x.count}/${x.target}`).join(' · ')),
      d.errors.map(e => H('p', { className: 'custom-error' }, e)),
      H('div', { className: 'custom-fixtures' }, rg.filter(m => day === 'all' || m.matchDate === day).map(m => H('article', { className: 'custom-fixture' },
        H('div', { className: 'custom-time' }, H('strong', null, m.matchTime), H('span', null, m.matchDate.split('-').reverse().join('/')), H('small', null, m.pitch)),
        H('div', { className: 'custom-versus' }, H('span', null, w(m.homeTeamId)), H('div', null, score(m)), H('span', null, w(m.awayTeamId))),
        H('div', { className: 'custom-match-controls' }, H('small', null, m.status, m.broadcastType === 'livestream' ? ' · LIVESTREAM' : ''), detail(m))))),
      !rg.length && H('p', null, 'Chưa có lịch vòng xếp hạng.')),
    H('section', { className: 'custom-section' }, H('div', { className: 'custom-section-head' }, H('h3', null, '2. Bảng xếp hạng trực tiếp'), H('span', null, d.complete ? d.unresolved.length ? 'Chờ BTC phân định' : 'Hoàn thành vòng xếp hạng' : 'Tạm tính')),
      H('div', { className: 'custom-table-scroll' }, H('table', { className: 'custom-ranking' },
        H('thead', null, H('tr', null, ['Hạng', 'Đội', 'Trận', 'T', 'H', 'B', 'Thắng LL', 'Thua LL', 'BT', 'BB', 'HS', 'Điểm', 'Vàng', 'Đỏ'].map(x => H('th', { scope: 'col' }, x)))),
        H('tbody', null, d.standings.map(t => H('tr', { className: t.rank === null ? 'custom-unresolved' : '' }, H('td', null, t.rankLabel, t.rank === null && H('small', null, 'Chờ phân định')),
          H('th', { scope: 'row' }, t.logoKey && H('img', { src: img(`/api/team-logo/${t.id}`), alt: '' }), t.name),
          [t.played, t.won, t.drawn, t.lost, t.penaltyWon, t.penaltyLost, t.goalsFor, t.goalsAgainst, t.goalsFor - t.goalsAgainst, t.points, t.yellowCards, t.redCards].map((v, i) => H('td', null, i === 9 ? H('b', null, v) : v))))))),
      d.notes.map(n => H('p', { className: 'custom-muted' }, n)),
      d.unresolved.length > 0 && H('p', { className: 'custom-warning' }, d.complete ? 'Các đội còn đồng hạng sau mọi tiêu chí. Chờ BTC bốc thăm và xác nhận, chưa tự chọn đội vào vòng phân hạng.' : 'Thứ hạng đang tạm tính; các đội bằng nhau chưa được phân định.')),
    H('section', { className: 'custom-section' }, H('div', { className: 'custom-section-head' }, H('h3', null, '3. Sơ đồ vòng phân hạng'), H('div', { className: 'custom-actions' }, H('span', null, state.locked ? 'Đã khóa cặp đấu' : 'Tự cập nhật theo BXH'))),
      H('div', { className: 'custom-bracket' }, cfg.placements.map(p => { const m = pl.find(x => x.placementKey === p.key);
        return H('article', null, H('header', null, H('b', null, p.name), H('span', null, 'Hạng ', p.homeRank, ' × Hạng ', p.awayRank)),
          H('div', { className: 'custom-bracket-team' }, m ? w(m.homeTeamId, m.homeLabel) : `Hạng ${p.homeRank}`, H('strong', null, m ? score(m) : 'VS'), m ? w(m.awayTeamId, m.awayLabel) : `Hạng ${p.awayRank}`),
          m ? [H('p', null, m.matchTime, ' · ', m.matchDate.split('-').reverse().join('/'), ' · ', m.pitch), detail(m)] : H('p', null, 'Chờ hoàn thành và phân định vòng xếp hạng.')); })),
      !cfg.placements.length && H('p', null, 'Giải kết thúc sau vòng xếp hạng.'),
      H('p', { className: 'custom-muted' }, d.complete && !d.unresolved.length ? d.standings.filter(t => !cfg.placements.some(p => [p.homeRank, p.awayRank].includes(t.rank))).map(t => `${t.name} (hạng ${t.rank}) kết thúc giải`).join(' · ') : 'Các vị trí không tham gia vòng phân hạng sẽ kết thúc giải sau vòng xếp hạng.')));
}
export const customCSV = (M, kind) => {
  const V = M.V, cfg = parseJSON(V.customConfig, defaultCfg(M.teams.length)), state = { locked: false, stale: false, draws: [], manualPairs: {}, ...parseJSON(V.customState, {}) };
  const d = customStandings(M.teams, M.matches, M.events, cfg, state), w = (id, l) => M.team(id)?.name || l || 'Chờ xác định';
  const rg = M.matches.filter(isRanking).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id), pl = M.matches.filter(m => m.customStage === 'placement');
  return kind === 'schedule' ? [`lich-thi-dau-giai-${V.id}.csv`, [[V.name], ['Giai đoạn', 'Thứ tự', 'Ngày', 'Giờ', 'Sân', 'Đội nhà', 'Đội khách', 'Bàn nhà', 'Bàn khách', 'LL nhà', 'LL khách', 'Trạng thái'],
    ...[...rg, ...pl].map(m => [m.customStage === 'ranking' ? 'Vòng xếp hạng' : m.round, m.sortOrder, m.matchDate, m.matchTime, m.pitch, w(m.homeTeamId, m.homeLabel), w(m.awayTeamId, m.awayLabel), m.homeScore, m.awayScore, m.homePenalty, m.awayPenalty, m.status])]]
    : [`bang-xep-hang-giai-${V.id}.csv`, [[V.name], ['Trạng thái', d.complete ? d.unresolved.length ? 'Chờ BTC phân định đồng hạng' : 'Đã hoàn thành vòng xếp hạng' : 'Tạm tính'], ['Hạng', 'Đội', 'Trận', 'Thắng', 'Hòa', 'Thua', 'Thắng LL', 'Thua LL', 'BT', 'BB', 'HS', 'Điểm', 'Vàng', 'Đỏ'],
      ...d.standings.map(t => [t.rankLabel + (t.rank === null ? ' (chưa phân định)' : ''), t.name, t.played, t.won, t.drawn, t.lost, t.penaltyWon, t.penaltyLost, t.goalsFor, t.goalsAgainst, t.goalsFor - t.goalsAgainst, t.points, t.yellowCards, t.redCards])]];
};

// ---------- sponsors ----------
const TIER = { diamond: 'Kim cương', gold: 'Vàng', silver: 'Bạc', bronze: 'Đồng', companion: 'Đồng hành' };
const sponsorCard = (s, vertical = false, logoOnly = false, dup = false) => {
  const src = logoOnly ? s.logo || s.horizontal || s.vertical : vertical ? s.vertical || s.horizontal || s.logo : s.horizontal || s.logo || s.vertical;
  const inner = [src && H('img', { src: img(src), alt: s.name, loading: 'lazy' }), H('span', null, H('b', null, s.name), s.tier && !logoOnly && H('small', null, 'Nhà tài trợ ', TIER[s.tier]))];
  const cls = `sponsor-card ${vertical ? 'vertical' : ''} ${logoOnly ? 'logo-only' : ''} ${s.tier === 'diamond' ? 'diamond' : ''}`;
  return s.link ? H('a', { className: cls, href: s.link, target: '_blank', rel: 'noopener noreferrer sponsored', tabIndex: dup ? -1 : null }, inner) : H('div', { className: cls }, inner);
};
const carousel = (items, label, vertical = false) => items.length ? H('section', { className: `sponsor-carousel ${vertical ? 'side-carousel' : ''}`, 'aria-label': label },
  H('h2', null, label), H('div', { className: 'sponsor-rail' }, items.map(s => H('div', { className: 'sponsor-slide' }, sponsorCard(s))))) : null;
const strip = items => items.length ? H('section', { className: `partner-strip ${items.length > 4 ? 'animated' : ''}`, 'aria-label': `Đối tác đồng hành ${BRAND.name}` },
  H('h2', null, `ĐỐI TÁC ĐỒNG HÀNH ${BRAND.name.toUpperCase()}`), H('div', { className: 'partner-window' }, H('div', { className: 'partner-track' },
    H('div', { className: 'partner-group' }, items.map(s => sponsorCard(s, false, true))), items.length > 4 && H('div', { className: 'partner-group', 'aria-hidden': 'true' }, items.map(s => sponsorCard(s, false, true, true)))))) : null;

// ---------- modals ----------
const evIcon = t => t === 'goal' ? H('span', { className: 'public-event-ball', 'aria-label': 'Bàn thắng' }, icon('ball')) : H('span', { className: `public-event-card ${t === 'red' ? 'red' : 'yellow'}`, 'aria-label': t === 'red' ? 'Thẻ đỏ' : 'Thẻ vàng' });
export function matchModal(M, m) {
  const ev = M.events.filter(e => e.matchId === m.id), side = id => {
    const l = ev.filter(e => e.teamId === id).sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999));
    return l.length ? l.map(e => H('li', null, evIcon(e.eventType), H('span', null, H('b', null, e.playerNumber == null ? '' : `Số ${e.playerNumber} · `), isOG(e.playerName) ? 'Phản lưới (OG)' : e.playerName || 'Chưa cập nhật', e.minute != null && H('small', null, e.minute, "'")))) : H('li', { className: 'public-result-empty' }, 'Chưa ghi nhận cầu thủ ghi bàn hoặc thẻ phạt.');
  };
  return h('div', { className: 'modal-backdrop', role: 'presentation', 'data-close': url(M.V.id, 'Lịch thi đấu') }, H('section', { className: 'modal public-result-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'public-result-title' },
    H('div', { className: 'modal-head' }, H('div', null, H('h2', { id: 'public-result-title' }, m.round)), H('button', { type: 'button', 'aria-label': 'Đóng chi tiết trận đấu', 'data-close-btn': '' }, icon('close'))),
    H('div', { className: 'public-result-body' },
      H('div', { className: 'public-result-score' }, H('div', null, raw(teamBadge(M, m.homeTeamId)), H('b', null, M.tname(m.homeTeamId, m.homeLabel))),
        H('strong', null, H('span', null, m.homeScore ?? '—'), H('i', null, '–'), H('span', null, m.awayScore ?? '—')), H('div', null, raw(teamBadge(M, m.awayTeamId)), H('b', null, M.tname(m.awayTeamId, m.awayLabel)))),
      m.homePenalty != null && H('p', { className: 'public-result-penalty' }, 'Luân lưu: ', m.homePenalty, ' – ', m.awayPenalty),
      H('div', { className: 'public-result-events' }, H('section', null, H('h3', null, M.tname(m.homeTeamId, m.homeLabel)), H('ul', null, side(m.homeTeamId))),
        H('section', null, H('h3', null, M.tname(m.awayTeamId, m.awayLabel)), H('ul', null, side(m.awayTeamId)))),
      H('footer', null, m.matchDate.split('-').reverse().join('/'), ' · ', m.matchTime, ' · ', m.pitch, ' · ', m.status, m.youtubeUrl && [' · ', H('a', { href: '/truc-tiep/' + m.id }, 'Xem trên YouTube')]))));
}
export function scorerModal(M, key) {
  const s = M.scorers.find(x => scorerKey(x) === key); if (!s) return '';
  const nm = String(s.name || '').trim().toLocaleLowerCase('vi'), num = s.number === '—' ? null : Number(s.number), team = M.team(s.teamId);
  const goals = M.events.filter(e => e.eventType === 'goal' && !isOG(e.playerName) && e.teamId === s.teamId && (e.playerId === s.playerId || num !== null && Number(e.playerNumber) === num || String(e.playerName || '').trim().toLocaleLowerCase('vi') === nm));
  const list = Array.from(goals.reduce((m, e) => (m.set(e.matchId, [...m.get(e.matchId) || [], e]), m), new Map()).entries()).map(([id, g]) => ({ match: M.matches.find(m => m.id === id), g })).filter(x => x.match)
    .sort((a, b) => `${a.match.matchDate} ${a.match.matchTime}`.localeCompare(`${b.match.matchDate} ${b.match.matchTime}`));
  return h('div', { className: 'modal-backdrop', role: 'presentation' }, H('section', { className: 'modal scorer-detail-modal', role: 'dialog', 'aria-modal': 'true' },
    H('div', { className: 'modal-head' }, H('div', null, H('h2', null, s.name)), H('button', { type: 'button', 'aria-label': 'Đóng', 'data-close-btn': '' }, icon('close'))),
    H('div', { className: 'scorer-detail-head' }, s.photoKey && s.playerId ? H('img', { src: img(`/api/player-photo/${s.playerId}`), alt: s.name }) : H('i', null, s.name.split(' ').slice(-1)[0]?.[0] || 'CT'),
      H('div', null, H('b', null, s.goals, ' bàn thắng'), H('span', null, num === null ? 'Chưa có số áo' : `Số áo ${num}`, ' · ', team?.name || 'Đội bóng'))),
    H('div', { className: 'scorer-match-list' }, list.map(({ match: m, g }) => { const opp = M.team(m.homeTeamId === s.teamId ? m.awayTeamId : m.homeTeamId), home = m.homeTeamId === s.teamId;
      return H('article', null, H('div', null, H('b', null, m.round), H('span', null, dayLabel(m.matchDate, false), ' · ', m.matchTime, ' · ', m.pitch)),
        H('strong', null, team?.name, ' ', H('em', null, home ? m.homeScore : m.awayScore, '–', home ? m.awayScore : m.homeScore), ' ', opp?.name || 'Chưa xác định'),
        H('p', null, g.length, ' bàn', g.some(e => e.minute) ? ` · Phút ${g.map(e => e.minute || '—').join(', ')}` : '')); }),
      !list.length && H('p', { className: 'scorer-detail-empty' }, 'Chưa tìm thấy chi tiết trận đấu.'))));
}

// ---------- tab content (re-rendered client-side) ----------
export function tabBody(M) {
  const { st, V } = M, t = st.tab;
  if (st.playerId) return '';
  if (t === 'Sơ đồ thi đấu') return bracketTab(M);
  if (V.format === 'custom' && t === 'Bảng xếp hạng') return customTab(M);
  if (t === 'Lịch thi đấu') return h('div', { className: 'op-dashboard' }, raw(schedulePanel(M)), H('aside', { className: 'op-side' }, V.format !== 'custom' && raw(rankingPanel(M)), H('div', { className: 'op-side-cards' }, raw(topScorers(M)), raw(infoPanel(M)))));
  if (t === 'Bảng xếp hạng') return rankingPanel(M);
  if (t === 'Thông tin giải đấu') return infoPanel(M);
  if (t === 'Vua phá lưới') return scorersTab(M);
  if (t === 'Thẻ phạt') return cardsTab(M);
  return teamsTab(M, st.teamId);
}
export { cardsTab };

// ---------- whole page (static generation) ----------
export function notFound(text, id) {
  return h('main', { className: 'public-detail media-detail' }, H('div', { className: 'public-detail-loading' }, text, id ? [' ', H('a', { href: url(id) }, 'Về giải đấu')] : H('button', { 'data-home': '' }, 'Quay lại trang chủ')));
}
export function tournamentBody(M) {
  const { V, st } = M, id = V.id, P = st.playerId ? M.players.find(p => p.id === st.playerId && p.approvalStatus === 'approved') : null, match = st.matchId ? M.matches.find(m => m.id === st.matchId) : null;
  if (st.tab === 'Đội bóng' && !M.D.teamListVisible || st.teamId && !M.team(st.teamId) || st.matchId && !match || st.playerId && !P)
    return notFound(st.matchId ? 'Không tìm thấy trận đấu.' : 'Danh sách đội bóng không khả dụng.', id);
  const sp = M.S.sponsors.filter(s => s.active), partners = M.S.partners.filter(p => partnerOn(p, id, M.page)), pos = k => [...tierSort(sp).filter(s => s.positions.includes(k)), ...partners.filter(p => p.positions.includes(k))];
  const left = pos('left'), right = pos('right'), roster = M.players.filter(p => p.teamId === st.teamId && p.approvalStatus === 'approved' && p.memberType !== 'staff');
  const date = s => s.split('-').reverse().join('/');
  return h('main', { className: 'public-detail media-detail op-detail' },
    H('header', { className: 'op-hero', id: 'top' }, H('div', { className: 'op-hero-inner' }, H('div', null,
      (() => { const k = tState(V, M.matches); return H('span', { className: `op-status ${k === 'finished' ? 'done' : k === 'active' ? 'on' : ''}` }, T_STATE[k]); })(), H('h1', null, V.name),
      H('div', { className: 'op-hero-meta' }, H('span', null, icon('Lịch thi đấu'), date(V.startDate), ' – ', date(V.endDate)), V.venue && H('span', null, icon('pin'), V.venue)))),
      M.topSponsors.length > 0 && H('div', { className: 'op-sponsor' }, carousel(M.topSponsors, 'NHÀ TÀI TRỢ CHÍNH'))),
    H('div', { className: `sponsor-layout ${left.length ? 'has-left' : ''} ${right.length ? 'has-right' : ''}` },
      left.length > 0 && H('aside', { className: 'sponsor-sidebar left' }, carousel(left, 'NHÀ TÀI TRỢ ĐỒNG HÀNH', true)),
      H('div', { className: 'sponsor-center' }, H('section', { className: 'public-league-body', id: 'op-tabs-area' },
        H('nav', { className: 'op-tabs', 'aria-label': 'Các mục của giải' }, M.tabs.map(n => H('a', { className: st.tab === n ? 'active' : '', 'data-tab': n, 'aria-current': st.tab === n ? 'page' : null, href: url(id, n) }, icon(n), H('span', null, n)))),
        P && H('section', { className: 'op-panel op-info' }, H('header', null, H('h2', null, P.name)), H('p', null, M.tname(P.teamId), P.number == null ? '' : ` · Số áo ${P.number}`, P.position ? ` · ${P.position}` : ''), H('a', { href: url(id, null, 'doi-bong', P.teamId) }, 'Xem đội bóng', icon('arrow'))),
        st.teamId > 0 && H('section', { className: 'op-panel op-info' }, H('header', null, H('h2', null, 'Cầu thủ · ', M.tname(st.teamId))),
          roster.length ? H('ul', null, roster.map(p => H('li', null, H('a', { href: url(id, null, 'cau-thu', p.id) }, p.name)))) : H('p', null, 'Chưa có danh sách cầu thủ công khai.')),
        raw(strip(M.S.partners.filter(p => p.positions.includes('strip') && partnerOn(p, id, M.page)))?.__html || ''),
        raw(tabBody(M)))),
      right.length > 0 && H('aside', { className: 'sponsor-sidebar right' }, carousel(right, 'NHÀ TÀI TRỢ ĐỒNG HÀNH', true))),
    match && raw(matchModal(M, match)), st.scorer && raw(scorerModal(M, st.scorer)));
}

export const page = tournamentBody;
