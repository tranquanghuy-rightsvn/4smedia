// /giai-dau, /giai-dau/{id}/..., /cau-lac-bo on the portal layout.
import { model, tournamentBody, setImages, SLUG_TAB, url as tUrl, customCSV } from '../render.js';
import { html, str, safe, icon, dmyy } from '../html.js';
import { crest, matchCard } from '../ui/match.js';
import { ytId, notFound } from './live.js';

const STATE = { active: 'Đang diễn ra', upcoming: 'Sắp diễn ra', finished: 'Đã kết thúc' };
const sportName = (store, key) => store.sports.find(s => s.slug === key)?.name || '';

export function tState(t, store) {
  const today = store.today;
  if (t.endDate && t.endDate < today) return 'finished';
  if (t.startDate && t.startDate > today) return 'upcoming';
  if (t.format === 'sets' || t.sport === 'bong-da') {
    const ms = store.matches({ tournamentId: t.id });
    if (ms.length && ms.every(m => store.matchState(m) === 'finished')) return 'finished';
  }
  return 'active';
}

const teamCrest = (team, t) => crest({ name: team.name, color: team.color, logo: team.logoKey ? t.img?.[`/api/team-logo/${team.id}`] : null }, 28);

// Football route state, parsed from /giai-dau/{id}/{tab|tran-dau/m|doi-bong/t|cau-thu/p}
export function parse(path) {
  const [, , , a, b] = path.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/');
  const st = { tab: 'Lịch thi đấu', matchId: null, teamId: null, playerId: null };
  if (a === 'tran-dau') st.matchId = Number(b);
  else if (a === 'doi-bong' && b) Object.assign(st, { tab: 'Đội bóng', teamId: Number(b) });
  else if (a === 'cau-thu') Object.assign(st, { tab: 'Đội bóng', playerId: Number(b) });
  else if (a) st.tab = SLUG_TAB[a] || st.tab;
  return st;
}
const INIT = { mode: 'round', query: '', cards: {}, view: 'cards', customDay: 'all' };

function hero(t, store, extra = '') {
  const k = tState(t, store);
  return html`<header class="th"><div class="th-in">
    ${t.logo ? html`<img class="th-logo" src="${t.logo}" alt="" width="72" height="72">` : ''}
    <div class="th-copy"><p class="th-meta"><span class="chip-state ${k}">${STATE[k]}</span><span>${sportName(store, t.sport)}</span></p>
      <h1>${t.name}</h1>
      <p class="th-meta">${icon('Lịch thi đấu')}${dmyy(t.startDate)} – ${dmyy(t.endDate)}${t.venue ? html`<span>${icon('pin')}${t.venue}</span>` : ''}</p>${extra}</div>
  </div></header>`;
}

// ---- set sports (tennis, volleyball) ----
const SET_TABS = [['Lịch thi đấu', ''], ['Bảng xếp hạng', 'bang-xep-hang'], ['Thông tin', 'thong-tin']];
function setsPage(t, store, slug) {
  const tab = SET_TABS.find(x => x[1] === (slug || '')) || SET_TABS[0];
  const ms = store.matches({ tournamentId: t.id });
  let content;
  if (tab[1] === 'bang-xep-hang') {
    const rows = store.standings(t.id);
    content = html`<section class="panel"><header class="panel-head"><h2>Bảng xếp hạng</h2></header><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>#</th><th class="l">${t.sport === 'tennis' ? 'Vận động viên' : 'Đội'}</th><th>Trận</th><th>Thắng</th><th>Thua</th><th>Set thắng</th><th>Set thua</th><th>Hiệu số set</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr class="${i === 0 ? 'lead' : ''}"><td><b class="rk">${i + 1}</b></td><td class="l"><span class="tn">${teamCrest(r.team, t)}${r.team.name}</span></td><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.setsFor}</td><td>${r.setsAgainst}</td><td><b>${r.diff > 0 ? '+' + r.diff : r.diff}</b></td></tr>`)}</tbody>
    </table></div><p class="tbl-note">Xếp hạng: Số trận thắng → Hiệu số set → Số set thắng.</p></section>`;
  } else if (tab[1] === 'thong-tin') {
    content = html`<section class="panel"><header class="panel-head"><h2>Thông tin giải đấu</h2></header><dl class="info-dl">
      <div><dt>Môn</dt><dd>${sportName(store, t.sport)}</dd></div><div><dt>Thời gian</dt><dd>${dmyy(t.startDate)} – ${dmyy(t.endDate)}</dd></div>
      <div><dt>Địa điểm</dt><dd>${t.venue || '—'}</dd></div><div><dt>${t.sport === 'tennis' ? 'Vận động viên' : 'Số đội'}</dt><dd>${t.D.teams.length}</dd></div>
      <div><dt>Số trận</dt><dd>${ms.length}</dd></div><div><dt>Thể thức</dt><dd>Tính theo set, thắng/thua</dd></div></dl></section>`;
  } else {
    const days = [...new Set(ms.map(m => m.matchDate))];
    content = html`<section class="panel"><header class="panel-head"><h2>Lịch thi đấu</h2></header>${days.length ? days.map(d => html`<div class="mgroup"><h3 class="mgroup-head">${dmyy(d)}</h3>${ms.filter(m => m.matchDate === d).map(m => safe(matchCard(m, store)))}</div>`) : html`<p class="empty">Chưa có lịch thi đấu.</p>`}</section>`;
  }
  return html`${hero(t, store)}<div class="pt-wrap"><nav class="t-tabs" aria-label="Các mục của giải">${SET_TABS.map(([n, s]) => html`<a href="/giai-dau/${t.id}${s ? '/' + s : ''}"${n === tab[0] ? safe(' aria-current="page"') : ''}>${n}</a>`)}</nav>${content}</div>`;
}

// ---- pickleball: event page, no matches ----
function eventPage(t, store) {
  const id = ytId(t.watchUrl);
  const btns = html`<p class="th-btns">${t.watchUrl ? html`<a class="btn btn-live" href="${t.watchUrl}" target="_blank" rel="noopener">${icon('play')}${t.live ? 'Xem trực tiếp' : t.endDate < store.today ? 'Xem lại' : 'Xem trực tiếp'}</a>` : ''}${t.photosUrl ? html`<a class="btn btn-gold" href="${t.photosUrl}" target="_blank" rel="noopener">${icon('photo')}Xem ảnh</a>` : ''}</p>`;
  return html`${hero(t, store, btns)}<div class="pt-wrap ev-grid">
    ${id ? html`<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${t.name}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>` : ''}
    <section class="panel"><header class="panel-head"><h2>Thông tin giải</h2></header><p class="ev-info">${t.info || ''}</p></section></div>`;
}

// ---- list + clubs ----
function card(t, store) {
  const k = tState(t, store);
  return html`<a class="tc tc-${t.sport}" href="/giai-dau/${t.id}">
    ${t.cover ? html`<img class="tc-art" src="${t.cover}" alt="" loading="lazy">` : html`<span class="tc-art tc-noart">${icon(t.sport)}<b>${t.short || t.name}</b></span>`}
    <span class="tc-copy"><span class="th-meta"><span class="chip-state ${k}">${STATE[k]}</span><span>${sportName(store, t.sport)}</span></span><strong>${t.name}</strong><small>${dmyy(t.startDate)} – ${dmyy(t.endDate)}${t.venue ? ' · ' + t.venue : ''}</small></span></a>`;
}

function listPage(store, sport) {
  const list = store.tournaments(sport || undefined);
  const rank = { active: 0, upcoming: 1, finished: 2 };
  list.sort((a, b) => rank[tState(a, store)] - rank[tState(b, store)] || (b.startDate || '').localeCompare(a.startDate || ''));
  return html`<div class="pt-wrap"><header class="page-title"><h1>Giải đấu</h1><p>${list.length} giải${sport ? ' ' + sportName(store, sport).toLowerCase() : ''} do 4S Media phát sóng và cập nhật dữ liệu.</p></header>
    <nav class="chips" aria-label="Lọc theo môn"><a class="chip" href="/giai-dau"${!sport ? safe(' aria-current="page"') : ''}>Tất cả</a>${store.sports.map(s => html`<a class="chip" href="/giai-dau?mon=${s.slug}"${sport === s.slug ? safe(' aria-current="page"') : ''}>${s.name}</a>`)}</nav>
    <div class="tc-grid">${list.map(t => card(t, store))}</div></div>`;
}

function clubsPage(store) {
  const groups = store.tournaments().filter(t => t.D?.teams?.length && (t.format === 'sets' || t.D.teamListVisible !== false));
  return html`<div class="pt-wrap"><header class="page-title"><h1>Câu lạc bộ</h1><p>Đội bóng và vận động viên tham dự các giải của 4S Media.</p></header>
    <div class="club-groups">${groups.map(t => html`<section class="panel"><header class="panel-head"><h2>${t.short || t.name}</h2><a href="/giai-dau/${t.id}">Trang giải</a></header>
      <ul class="club-list">${t.D.teams.map(team => html`<li><a href="${t.format === 'sets' ? `/giai-dau/${t.id}` : `/giai-dau/${t.id}/doi-bong/${team.id}`}">${teamCrest(team, t)}<span>${team.name}</span>${icon('arrow')}</a></li>`)}</ul></section>`)}</div></div>`;
}

const queryOf = (path, query) => query || Object.fromEntries(new URLSearchParams((path || '').split('?')[1] || ''));

export function view({ store, path = '', params = [], query }) {
  if (params[0] === 'cau-lac-bo') return { body: str(clubsPage(store)), title: 'Câu lạc bộ', active: '/giai-dau' };
  if (!params[1]) {
    const sport = queryOf(path, query).mon;
    const ok = store.sports.some(s => s.slug === sport) ? sport : null;
    return { body: str(listPage(store, ok)), title: 'Giải đấu', active: '/giai-dau', sport: ok };
  }
  const t = store.tournament(params[1]);
  if (!t) return { body: notFound('Không tìm thấy giải đấu'), title: 'Không tìm thấy giải đấu', active: '/giai-dau' };
  const base = { title: t.name, active: '/giai-dau', sport: t.sport };
  if (t.format === 'event') return { ...base, body: str(eventPage(t, store)) };
  if (t.format === 'sets') return { ...base, body: str(setsPage(t, store, params[2])) };
  const { D, S, img } = store.footballData(t.id);
  setImages(img);
  const st = { ...parse(path), ...INIT };
  return { ...base, body: `<div class="t-app" data-tid="${t.id}">${tournamentBody(model(D, S, st))}</div>` };
}

// Client behaviour for football tournaments: rebuilds .t-app from data on every state change.
export function mount(root, { store }) {
  const app = root.querySelector('.t-app');
  if (!app) return;
  const id = Number(app.dataset.tid);
  const { D, S, img } = store.footballData(id);
  setImages(img);
  let st = { ...parse(location.pathname), ...INIT };
  const render = () => {
    const active = document.activeElement, sel = active?.dataset?.card ? `[data-card="${active.dataset.card}"]` : null, caret = active?.selectionStart;
    app.innerHTML = tournamentBody(model(D, S, st));
    const el = sel && app.querySelector(sel);
    if (el) { el.focus(); if (caret != null && el.setSelectionRange) try { el.setSelectionRange(caret, caret); } catch { /* not a text input */ } }
  };
  const set = patch => { st = { ...st, ...patch }; render(); };
  const go = path => { const y = scrollY; history.pushState(null, '', path); set({ ...parse(path), scorer: null }); scrollTo(0, y); };
  addEventListener('popstate', () => set({ ...parse(location.pathname), scorer: null }));
  app.addEventListener('click', e => {
    const t = e.target.closest('a,button,[data-match],.modal-backdrop');
    if (!t) return;
    const d = t.dataset;
    if (t.matches('.modal-backdrop') && e.target !== t) return;
    if (d.tab) { e.preventDefault(); return go(t.getAttribute('href')); }
    if (d.go) return void (location.href = d.go);
    if (d.home !== undefined) return void (location.href = '/');
    if (d.tabGo) return go(tUrl(id, d.tabGo));
    if (d.mode) return set({ mode: d.mode, round: undefined, group: '' });
    if (d.round) return set({ round: d.round, group: '' });
    if (d.group !== undefined) return set({ group: d.group });
    if (d.rank) return set({ rankGroup: d.rank });
    if (d.view) return set({ view: d.view });
    if (d.scorer) return set({ scorer: d.scorer });
    if (d.match) return go(tUrl(id, null, 'tran-dau', d.match));
    if (d.closeBtn !== undefined || d.close !== undefined) return st.scorer ? set({ scorer: null }) : go(tUrl(id, 'Lịch thi đấu'));
    if (d.export) {
      const [name, rows] = customCSV(model(D, S, st), d.export);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = name; a.click(); return;
    }
    if (d.print !== undefined) return print();
  });
  app.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-match][role=button]')) { e.preventDefault(); go(tUrl(id, null, 'tran-dau', e.target.dataset.match)); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (st.matchId || st.scorer)) st.scorer ? set({ scorer: null }) : go(tUrl(id, 'Lịch thi đấu'));
  });
  app.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.card) return set({ cards: { ...st.cards, [t.dataset.card]: t.value } });
    if (t.dataset.customDay !== undefined) return set({ customDay: t.value });
  });
}
