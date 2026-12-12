// Home (/) and sport pages (/the-thao/{slug}) in the xoilac layout, fed by the 4S store.
// view() renders the markup; mount() wires the xoilac behaviours (tabs, filters, league picker,
// load more, slider and standings dropdown) on the same data.
import { esc, matchCard as xCard, asHead, standingBody } from '../tpl.js';
import { I } from '../ui/icons.js';
import { SPORTS, IMG, sportBySlug } from '../ui/layout.js';
import { toX, side, teamLogo } from '../ui/match.js';
import { titleArrow } from './home-copy.js';
import { albums } from './lists.js';
import { html, str, icon } from '../html.js';

const DEF_LEAGUE = '/assets/img/ts/football/competition/default-league.png';
const FILTERS = ['now', 'hot', 'commentator', 'today', 'tomorrow', 'all'];
const PAGE = 20;
const plus = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tLogo = t => t?.logo || DEF_LEAGUE;

// ---------- data ----------
function standingFor(store, t) {
  if (t.format === 'sets') {
    const rows = store.standings(t.id).map((r, i) => ({ t: r.team.id, n: r.team.name, logo: teamLogo({ name: r.team.name, color: r.team.color }), p: i === 0 ? 'q' : null, all: [i + 1, r.played, r.won, 0, r.lost, r.setsFor, r.setsAgainst, r.diff, r.won] }));
    return { promos: { q: ['Dẫn đầu bảng', 'rgb(47, 185, 37)'] }, tables: rows.length ? [{ g: '', rows }] : [] };
  }
  if (t.format === 'event') return null;
  const { D } = store.footballData(t.id);
  const teams = D.teams || [];
  const byGroup = new Map();
  for (const tm of teams) { const g = tm.groupName || ''; if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(tm); }
  const done = D.matches.filter(m => m.homeScore != null && m.awayScore != null && m.homeTeamId && m.awayTeamId)
    .sort((a, b) => (a.matchDate || '').localeCompare(b.matchDate || '') || (a.matchTime || '').localeCompare(b.matchTime || ''));
  const name = id => teams.find(x => x.id === id)?.name || '';
  const tables = [...byGroup].map(([g, list]) => {
    const ids = new Set(list.map(x => x.id));
    const rec = Object.fromEntries(list.map(x => [x.id, { all: [0, 0, 0, 0, 0, 0, 0], home: [0, 0, 0, 0, 0, 0, 0], away: [0, 0, 0, 0, 0, 0, 0], f: [], fh: [], fa: [] }]));
    for (const m of done) {
      if (!ids.has(m.homeTeamId) || !ids.has(m.awayTeamId)) continue;
      const ts = Math.floor(new Date(m.matchDate + 'T12:00:00Z').getTime() / 1000);
      const title = `${m.homeScore}:${m.awayScore} (${name(m.homeTeamId)} - ${name(m.awayTeamId)})`;
      for (const [id, gf, ga, where] of [[m.homeTeamId, m.homeScore, m.awayScore, 'home'], [m.awayTeamId, m.awayScore, m.homeScore, 'away']]) {
        const k = gf > ga ? 'w' : gf < ga ? 'l' : 'd';
        for (const key of ['all', where]) { const v = rec[id][key]; v[0]++; v[1] += k === 'w'; v[2] += k === 'd'; v[3] += k === 'l'; v[4] += gf; v[5] += ga; v[6] += k === 'w' ? 3 : k === 'd' ? 1 : 0; }
        rec[id].f.push([k, title, ts]); rec[id][where === 'home' ? 'fh' : 'fa'].push([k, title, ts]);
      }
    }
    // Teams whose seed record is ahead of the match list (imported tables) keep their seed numbers.
    for (const x of list) if (x.played > rec[x.id].all[0]) rec[x.id].all = [x.played, x.won, x.drawn, x.lost, x.goalsFor, x.goalsAgainst, x.points];
    const order = key => [...list].sort((a, b) => { const A = rec[a.id][key], B = rec[b.id][key]; return B[6] - A[6] || (B[4] - B[5]) - (A[4] - A[5]) || B[4] - A[4] || a.name.localeCompare(b.name); });
    const pos = key => new Map(order(key).map((x, i) => [x.id, i + 1]));
    const P = { all: pos('all'), home: pos('home'), away: pos('away') };
    const row = (x, key) => { const v = rec[x.id][key]; return [P[key].get(x.id), v[0], v[1], v[2], v[3], v[4], v[5], v[4] - v[5], v[6]]; };
    const logo = x => teamLogo(side({ homeTeamId: x.id, tournamentId: t.id }, 'home', store));
    return { g: g ? `Bảng ${g}` : '', rows: list.map(x => ({ t: x.id, n: x.shortName || x.name, logo: logo(x), p: P.all.get(x.id) === 1 ? 'q' : null, all: row(x, 'all'), home: row(x, 'home'), away: row(x, 'away'), f: rec[x.id].f.slice(-5), fh: rec[x.id].fh.slice(-5), fa: rec[x.id].fa.slice(-5) })) };
  });
  return { promos: { q: ['Dẫn đầu bảng', 'rgb(47, 185, 37)'] }, tables: tables.filter(x => x.rows.length) };
}


// Past + current tournaments that have a table, current ones first.
function rankable(store) {
  const list = store.tournaments().filter(t => t.format !== 'event');
  const st = t => (t.endDate && t.endDate < store.today ? 1 : 0);
  return list.sort((a, b) => st(a) - st(b) || (b.startDate || '').localeCompare(a.startDate || ''));
}

export function homeData(store) {
  const order = { live: 0, upcoming: 1, finished: 2 };
  const m = {}, lists = {}, counts = {}, leagues = {};
  const tomorrow = plus(store.today, 1);
  for (const s of SPORTS) {
    if (s.slug === 'pickleball') {
      const evs = store.tournaments('pickleball');
      for (const t of evs) m['e' + t.id] = { ev: 1, t: evStub(t, store) };
      const id = t => 'e' + t.id;
      const today = evs.filter(t => t.startDate <= store.today && store.today <= t.endDate), live = today;
      const tom = evs.filter(t => t.startDate <= tomorrow && tomorrow <= t.endDate);
      lists[s.key] = { now: live.map(id), hot: live.map(id), commentator: evs.filter(t => t.watchUrl).map(id), today: today.map(id), tomorrow: tom.map(id), all: evs.map(id) };
      leagues[s.key] = evs.map(t => [String(t.id), t.short || t.name, tLogo(t), 1]);
    } else {
      const all = store.matches({ sport: s.slug }).filter(x => order[store.matchState(x)] != null)
        .sort((a, b) => {
          // live → just finished (last 3 days, with replay + photo links) → upcoming → older results
          const recent = plus(store.today, -3);
          const rank = x => { const s = store.matchState(x); return s === 'live' ? 0 : s === 'upcoming' ? 2 : x.matchDate >= recent ? 1 : 3; };
          const A = rank(a), B = rank(b);
          if (A !== B) return A - B;
          const k = (a.matchDate + a.matchTime).localeCompare(b.matchDate + b.matchTime);
          return A === 1 || A === 3 ? -k : k;
        });
      for (const x of all) m[x.id] = { ...toX(x, store), tid: x.friendly ? 'gh' : String(x.tournamentId) };
      const st = x => store.matchState(x), id = x => x.id;
      lists[s.key] = {
        now: all.filter(x => st(x) === 'live').map(id),
        hot: all.filter(x => x.youtubeUrl && st(x) !== 'finished').map(id),
        commentator: all.filter(x => x.youtubeUrl).map(id),
        today: all.filter(x => x.matchDate === store.today).map(id),
        tomorrow: all.filter(x => x.matchDate === tomorrow).map(id),
        all: all.map(id),
      };
      const by = new Map();
      for (const x of all) { const k = x.friendly ? 'gh' : String(x.tournamentId); by.set(k, (by.get(k) || 0) + 1); }
      leagues[s.key] = [...by].map(([k, n]) => { const t = k === 'gh' ? null : store.tournament(+k); return [k, t ? t.short || t.name : 'Giao hữu', tLogo(t), n]; });
    }
    counts[s.key] = Object.fromEntries(FILTERS.map(f => [f, lists[s.key][f].length]));
  }
  const comps = rankable(store).map(t => [String(t.id), t.short || t.name, tLogo(t)]);
  return { m, lists, counts, leagues, comps };
}

function evStub(t, store) {
  // Pickleball events follow their dates: live on the event days (admin only enters the schedule).
  const state = t.startDate <= store.today && store.today <= t.endDate ? 'live' : t.endDate < store.today ? 'finished' : 'upcoming';
  return { id: t.id, name: t.name, short: t.short, venue: t.venue, info: t.info, start: t.startDate, end: t.endDate, state, watch: !!t.watchUrl, photos: t.photosUrl || '' };
}

// ---------- templates ----------
const dmy = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '';
export function eventCard({ t }) {
  const acts = [];
  if (t.watch) acts.push([`/giai-dau/${t.id}`, t.state === 'live' ? 'Xem live' : t.state === 'finished' ? 'Xem lại' : 'Xem live', t.state === 'live' ? 'live' : t.state === 'finished' ? 'replay' : 'watch']);
  if (t.photos && t.state !== 'upcoming') acts.push([t.photos, 'Ảnh giải', 'photo', 1]);
  const badge = t.state === 'live' ? 'Đang diễn ra' : t.state === 'finished' ? 'Đã kết thúc' : 'Sắp diễn ra';
  return `<div class="main-grid-match grid-matches__item match-pickleball-item x-event-item" id="match-child-e${t.id}" data-status="${t.state}"> <a class="redirectPopup" href="/giai-dau/${t.id}"></a> <div class="grid-match x-event"> <div class="gmd-tournament-header"> <div class="gmd-match-league"> <img src="${IMG}/sport-icons/badminton.svg" alt="" class="gmd-comp_logo"> <span class="text-ellipsis" data-attr="Pickleball">Pickleball</span> </div> <div class="gmd-elapsed-time"><span class="x-ev-state x-ev-${t.state}">${badge}</span></div> <div class="grid-match__date gmd-match-date"> <span>${dmy(t.start)} – ${dmy(t.end)}</span> </div> </div> <div class="x-event-body"> <p class="x-event-name">${esc(t.name)}</p> <p class="x-event-venue">${esc(t.venue || '')}</p> <p class="x-event-info">${esc(t.info || '')}</p> </div> <div class="gmd-match-footer"> <div class="gmd-match-footer__flag gmd-match-footer__flag-empty"></div> <div class="gmd-match-footer__odds"><div class="x-acts">${acts.map(([h, l, k, ext]) => `<a class="x-act x-act-${k}" href="${esc(h)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(l)}</a>`).join('')}</div></div> </div> </div> </div>`;
}
export const card = x => x ? (x.ev ? eventCard(x) : xCard(x)) : '';
const cardsOf = (ids, m) => ids.map(id => card(m[id])).join('');
const emptyPane = '<div class="x-empty">Chưa có trận đấu phù hợp.</div>';

function slider(store) {
  const live = store.matches({ state: 'live' });
  const up = store.matches({ state: 'upcoming' }).sort((a, b) => (a.matchDate + a.matchTime).localeCompare(b.matchDate + b.matchTime));
  const items = [...live, ...up].slice(0, 30);
  const when = x => (x.matchDate === store.today ? 'Hôm nay' : dmy(x.matchDate)) + ', ' + (x.matchTime || '');
  return `<div class="section-match-horizontals"> <div class="container"> <div class="match-horizontals-wrapper"> <div class="match-horizontals"> ${items.map(x => {
    const h = side(x, 'home', store), a = side(x, 'away', store), on = store.matchState(x) === 'live';
    return `<a href="/truc-tiep/${x.id}" class="match-horizontals-item${on ? ' match-horizontals-item-hot' : ''}" id="horizontal-item-${x.id}"> <div class="h-time">${on ? 'Đang diễn ra' : when(x)}</div> <div class="team-group"> ${[h, a].map(s => `<div class="h-team"> <div class="team-logo-group team-logo-group-home-logo"><img src="${esc(teamLogo(s))}" class="lazy team-logo-0" alt=""></div> <div class="h-team-name">${esc(s.name)}</div> </div>`).join(' ')} </div> </a>`;
  }).join(' ')} </div> <div class="horiMatchControls"> <button id="prevHoriMatchBtn" disabled="" aria-label="Trước"> ${I.arrow} </button> <button id="nextHoriMatchBtn" aria-label="Sau"> ${I.arrow} </button> </div> </div> </div> </div>`;
}


const opt = (s, [id, name, img, n], active) => `<div class="custom-dropdown-option${active ? ' active' : ''}" data-sport="${s}" data-value="${esc(id)}"> <div class="league-name"> <img src="${esc(img)}" alt="" loading="lazy"> <span>${esc(name)}</span> </div> <span class="count"> <span class="count-num">${n}</span> </span> </div>`;
const topRow = (s, D, on) => {
  const lg = D.leagues[s.key], total = D.counts[s.key].all;
  return `<div class="filter-row${on ? ' active' : ''}" id="filter-top-${s.key}"> <div class="home-filter-dropdown"> <div class="home-filter-hot-leagues"> ${[...lg].sort((a, b) => b[3] - a[3]).slice(0, 5).map(c => opt(s.key, c)).join(' ')} </div> <div class="matches__filter--leagues" id="matches__filter--leagues-${s.key}"> <div class="sl-leagues"> <div class="custom-dropdown-trigger" data-sport="${s.key}"> <img src="${IMG}/league.svg" alt=""> <span>Tất cả giải đấu</span> </div> <div class="custom-dropdown-content"> <div class="custom-dropdown-head"> <span>Chọn giải đấu</span> ${I.ddclose.replace('data-sport="football"', `data-sport="${s.key}"`)} </div> <div class="custom-dropdown-list"> <div class="custom-dropdown-option active" data-sport="${s.key}" data-value="all"> <div class="league-name"> <img src="${IMG}/league.svg" alt=""> <span>Tất cả giải đấu</span> </div> <span class="count"> <span class="count-num-all">${total}</span> </span> </div> ${lg.map(c => opt(s.key, c)).join(' ')} </div> </div> </div> </div> </div> </div>`;
};

const pane = (s, D, on) => {
  const ids = D.lists[s.key].all;
  const first = ids.slice(0, PAGE);
  return `<div class="tab-pane fade${on ? ' show active' : ''}" id="${s.key}" role="tabpanel" aria-labelledby="${s.key}-tab"> <div class="grid-matches_wrapper"> <div class="grid-matches" aria-live="polite"> ${first.length ? cardsOf(first, D.m) : emptyPane} </div> </div> ${ids.length > PAGE ? `<div class="clearfix mb-2 mt-4"> <a href="#" class="btn btn-loadmore btn-loadmore-${s.key}" data-sport="${s.key}" data-number="${PAGE}" data-page="1"> Xem thêm <i class="fa fa-refresh" aria-hidden="true"></i> </a> </div>` : ''} </div>`;
};

function right(store, D) {
  const c = D.comps[0], t = store.tournament(+c[0]);
  return `<div class="home-live-right"> <div class="features-app"><div class="api-sport api-sport-xoilac86"><div class="as-features-layout as-features-layout-xoilac86"><div class="as-features-layout__component as-features-layout__component-Standing"><div class="as-standing-page as-standing-page-xoilac86" data-sid="${c[0]}"><div class="as-standing-page__header"><span class="as-standing-page__header--title">Bảng xếp hạng</span><div class="as-standing-page__header--season"><div class="as-dropdown-toggle" data-dd="league"><div class="as-dropdown-toggle__select">${asHead(c[2], c[1], false, I)}<!----></div></div></div></div>${standingBody(standingFor(store, t), 'all', false, I)}</div></div></div></div></div> </div>`;
}

function left(store) {
  const ts = store.tournaments();
  return `<div class="home-live-left"> <div class="home-league"> <div class="title_box mb-3"> <h4> <a href="/giai-dau">GIẢI ĐẤU CHÍNH</a> </h4> </div> <div id="home-league-list" class="league-list"> ${ts.map(t => `<a href="/giai-dau/${t.id}" class="league-item" title="${esc(t.name)}"> <img src="${esc(tLogo(t))}" alt="" loading="lazy"> <span class="league-name">${esc(t.short || t.name)}</span> </a>`).join(' ')} </div> </div> </div>`;
}

function highlights(store) {
  const hl = store.highlights().slice(0, 4);
  return `<section class="highlights_box row"> <div class="col-md-12"> <div class="title_box mb-3"> <h4>Video Highlight</h4> ${titleArrow('/highlight')} </div> <div class="panel highlights_box-panel"> <div class="panel__body"> <div class="row highlights_box-items"> ${hl.map(h => { const img = `https://i.ytimg.com/vi/${h.youtubeId}/hqdefault.jpg`, href = `/highlight#hl-${h.id}`; return `<div class="col-lg-3 link highlights_box-item"> <div class="post-item-video"> <div class="post-item-image" style="background-image: url(${img});background-repeat: no-repeat;background-position: center;background-size: cover;"> <a href="${href}"> <img src="${img}" class="img-responsive img-post lazy" alt="${esc(h.title)}" style="opacity: 0;visibility: hidden;"> <div class="overlay"></div> </a> </div> <div class="caption"> <a href="${href}"> <span class="title_name">${esc(h.title)}</span> ${I.play} </a> </div> </div> </div>`; }).join(' ')} </div> </div> </div> </div> </section>`;
}

// Photo albums (Google Drive) in the same card layout as the highlights row.
function photos(store) {
  const list = albums(store).slice(0, 4);
  if (!list.length) return '';
  const cam = str(html`${icon('photo')}`);
  return `<section class="highlights_box row x-photos"> <div class="col-md-12"> <div class="title_box mb-3"> <h4>Ảnh trận đấu</h4> ${titleArrow('/anh')} </div> <div class="panel highlights_box-panel"> <div class="panel__body"> <div class="row highlights_box-items"> ${list.map(a => `<div class="col-lg-3 link highlights_box-item"> <div class="post-item-video"> <div class="post-item-image" style="background-image: url(${a.cover});background-repeat: no-repeat;background-position: center;background-size: cover;"> <a href="${esc(a.url)}" target="_blank" rel="noopener" aria-label="Xem ảnh ${esc(a.title)} trên Google Drive"> <img src="${a.cover}" class="img-responsive img-post lazy" alt="" style="opacity: 0;visibility: hidden;"> <div class="overlay"></div> <span class="x-ph-badge">${cam} Drive</span> </a> </div> <div class="caption"> <a href="${esc(a.url)}" target="_blank" rel="noopener"> <span class="title_name">${esc(a.title)}${a.score ? ' · ' + esc(a.score) : ''}</span> ${cam} </a> </div> </div> </div>`).join(' ')} </div> </div> </div> </div> </section>`;
}

export function view({ store, params = [] }) {
  const sub = params[0] === 'the-thao' ? params[1] : undefined;
  const slug = sub || 'bong-da';
  const s = sportBySlug(slug);
  if (!s) return null;
  const D = homeData(store);
  const body = `${slider(store)}
<div class="container main pt-0"> <div class="content_page" role="document"> <main id="view" tabindex="-1"> <section id="matches" class="matches-section matches"> <div class="events_box row-grid as-hide-popup-chat"> ${left(store)} <div class="home-live-center"> <div class="main-page"> <div class="page_bars-top"> ${SPORTS.map(x => topRow(x, D, x.slug === slug)).join(' ')} </div> <div class="panel"> <div class="panel__body"> <div class="tab-content"> ${SPORTS.map(x => pane(x, D, x.slug === slug)).join(' ')} </div> ${I.sprite} </div> </div> </div> </div> ${right(store, D)} </div> </section> ${highlights(store)} ${photos(store)} </main> </div> </div>`;
  const title = sub ? `${s.name} trực tiếp hôm nay` : null;
  return { body, home: true, sport: slug, active: sub ? `/the-thao/${slug}` : '/', title };
}

// ---------- behaviours ----------
export function mount(root, { store }) {
  const D = homeData(store);
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const later = ms => new Promise(r => setTimeout(r, ms));
  const ICONS = { ...I };

  // slider
  {
    const box = $('.match-horizontals'), prev = $('#prevHoriMatchBtn'), next = $('#nextHoriMatchBtn');
    const items = box ? $$('.match-horizontals-item', box) : []; const STEP = 7; let i = 0;
    const go = () => { const it = items[i]; if (it) box.scrollTo({ left: it.offsetLeft - box.offsetLeft, behavior: 'smooth' }); prev.disabled = i <= 0; next.disabled = i + STEP >= items.length; };
    if (next) next.disabled = items.length <= STEP;
    next?.addEventListener('click', () => { if (i + STEP < items.length) { i += STEP; go(); } });
    prev?.addEventListener('click', () => { i = Math.max(0, i - STEP); go(); });
  }

  // sport tabs
  const selectSport = async (key, scroll = true) => {
    await later(50);
    $$('.sports-bars .nav-link').forEach(b => { const on = b.getAttribute('aria-controls') === key; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
    $$('#matches .tab-pane').forEach(p => { p.classList.toggle('active', p.id === key); p.classList.toggle('show', p.id === key); });
    await later(150);
    $$('.filter-row').forEach(f => f.classList.toggle('active', f.id === `filter-${key}` || f.id === `filter-top-${key}`));
    await later(100);
    if (scroll) $('.match-horizontals-wrapper')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $$('.sports-bars button.nav-link').forEach(b => b.addEventListener('click', () => {
    const key = b.getAttribute('aria-controls'), slug = b.dataset.slug;
    history.replaceState(null, '', slug === 'bong-da' && location.pathname === '/' ? '/' : `/the-thao/${slug}`);
    selectSport(key);
  }));

  // lists
  const grid = key => $(`#${key} .grid-matches`);
  let observer = null;
  const renderChunks = (key, ids) => {
    const g = grid(key); observer?.disconnect(); $(`#${key} .grid-sentinel`)?.remove();
    const chunks = []; for (let k = 0; k < ids.length; k += 50) chunks.push(ids.slice(k, k + 50));
    g.innerHTML = chunks.length ? cardsOf(chunks.shift(), D.m) : emptyPane;
    $(`#${key} .btn-loadmore`)?.closest('.clearfix')?.remove();
    if (!chunks.length) return;
    const sentinel = document.createElement('div'); sentinel.className = 'grid-sentinel'; g.after(sentinel);
    observer = new IntersectionObserver(ents => {
      if (!ents[0].isIntersecting) return;
      const c = chunks.shift(); if (!c) { observer.disconnect(); sentinel.remove(); return; }
      const tmp = document.createElement('div'); tmp.innerHTML = cardsOf(c, D.m);
      [...tmp.children].forEach(el => { el.style.opacity = 0; el.style.transition = 'opacity .3s'; g.append(el); requestAnimationFrame(() => (el.style.opacity = 1)); });
      if (!chunks.length) { observer.disconnect(); sentinel.remove(); }
    }, { rootMargin: '200px' });
    observer.observe(sentinel);
  };
  $$('.btn-loadmore').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const key = b.dataset.sport, page = +b.dataset.page, n = +b.dataset.number, all = D.lists[key].all;
    grid(key).insertAdjacentHTML('beforeend', cardsOf(all.slice(page * n, (page + 1) * n), D.m));
    b.dataset.page = page + 1;
    if ((page + 1) * n >= all.length) b.closest('.clearfix').remove();
  }));

  // league chips + dropdown
  $$('.custom-dropdown-trigger').forEach(t => t.addEventListener('click', () => $(`#matches__filter--leagues-${t.dataset.sport} .custom-dropdown-content`).classList.toggle('show-dropdown')));
  $$('.custom-dropdown-close').forEach(c => c.addEventListener('click', () => $(`#matches__filter--leagues-${c.dataset.sport} .custom-dropdown-content`).classList.remove('show-dropdown')));
  document.addEventListener('mouseup', e => $$('.custom-dropdown-content.show-dropdown').forEach(d => { if (!d.closest('.sl-leagues').contains(e.target)) d.classList.remove('show-dropdown'); }));
  $$('.custom-dropdown-option').forEach(o => o.addEventListener('click', () => {
    const row = o.closest('.filter-row'), key = row.id.replace('filter-top-', ''), trig = $('.custom-dropdown-trigger', row);
    $('span', trig).textContent = $('.league-name span', o).textContent;
    $('img', trig).src = $('.league-name img', o)?.getAttribute('src') || `${IMG}/league.svg`;
    $('.custom-dropdown-content', row).classList.remove('show-dropdown');
    $$('.custom-dropdown-option', row).forEach(x => x.classList.toggle('active', x.dataset.value === o.dataset.value));
    const v = o.dataset.value;
    renderChunks(key, D.lists[key].all.filter(id => v === 'all' || (D.m[id].ev ? String(D.m[id].t.id) === v : D.m[id].tid === v)));
  }));

  document.addEventListener('click', e => { const t = e.target.closest('.toggle-btn'); if (t) t.closest('.gmd-match-footer__streamer')?.classList.toggle('active'); });

  // dropdown helper (as-dropdown)
  const closeAll = () => $$('.as-dropdown-toggle__select__as-body').forEach(b => { b.previousElementSibling.querySelector('svg').outerHTML = ICONS.chevDown; b.replaceWith(document.createComment('')); });
  function dropdown(dd, items, current, onPick) {
    const sel = $('.as-dropdown-toggle__select', dd), head = $('.as-dropdown-toggle__select__as-head', sel);
    const open = !$('.as-dropdown-toggle__select__as-body', sel);
    closeAll(); if (!open) return;
    head.querySelector('svg').outerHTML = ICONS.chevUp;
    const body = document.createElement('div'); body.className = 'as-dropdown-toggle__select__as-body';
    body.innerHTML = '<!---->' + items.map(([v, n, img]) => `<div class="as-item-dropdown${v === current ? ' as-active' : ''}" data-v="${esc(v)}">${img ? `<img src="${esc(img)}" alt="">` : '<!---->'}<span>${esc(n)}</span></div>`).join('');
    head.after(body);
    body.addEventListener('click', e => { const it = e.target.closest('.as-item-dropdown'); if (!it) return; e.stopPropagation(); body.replaceWith(document.createComment('')); onPick(it.dataset.v); });
  }
  document.addEventListener('click', e => { if (!e.target.closest('.as-dropdown-toggle')) closeAll(); });
  const setHead = (dd, img, name) => { $('.as-dropdown-toggle__select__as-head', dd).outerHTML = asHead(img, name, false, ICONS); };

  // standings
  const SP = $('.as-standing-page');
  if (SP) {
    const st = { sid: SP.dataset.sid, tab: 'all', full: false };
    const render = () => { const tmp = document.createElement('div'); tmp.innerHTML = standingBody(standingFor(store, store.tournament(+st.sid)), st.tab, st.full, ICONS); $('.as-standing-page__body', SP).replaceWith(tmp.firstElementChild); };
    SP.addEventListener('click', e => {
      const tab = e.target.closest('[data-st-tab]'); if (tab) { st.tab = tab.dataset.stTab; return render(); }
      if (e.target.closest('[data-st-menu]')) { st.full = !st.full; return render(); }
      if (!e.target.closest('.as-dropdown-toggle__select__as-head')) return;
      const dd = $('[data-dd="league"]', SP);
      dropdown(dd, D.comps, st.sid, sid => { const c = D.comps.find(x => x[0] === sid); st.sid = sid; st.tab = 'all'; SP.dataset.sid = sid; setHead(dd, c[2], c[1]); render(); });
    });
  }
}
