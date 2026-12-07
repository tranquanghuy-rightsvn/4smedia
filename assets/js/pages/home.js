// Home (/) and sport pages (/the-thao/{slug}).
import { html, str, icon, safe, dmyy } from '../html.js';
import { matchCard, matchSlider, crest, side } from '../ui/match.js';

const FILTERS = [['live', 'LIVE'], ['today', 'Hôm nay'], ['tomorrow', 'Ngày mai'], ['results', 'Kết quả'], ['friendly', 'Giao hữu'], ['all', 'Tất cả']];
const addDay = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

export function filterKeys(m, store) {
  const st = store.matchState(m), k = ['all'];
  if (st === 'live') k.push('live');
  if (m.matchDate === store.today) k.push('today');
  if (m.matchDate === addDay(store.today, 1)) k.push('tomorrow');
  if (st === 'finished') k.push('results');
  if (m.friendly) k.push('friendly');
  return k;
}

export function eventCard(t, store) {
  const st = t.live ? 'live' : t.endDate < store.today ? 'finished' : 'upcoming';
  return str(html`<article class="ev" data-state="${st}">
  <div class="ev-art">${t.cover ? html`<img src="${t.cover}" alt="" loading="lazy">` : icon('pickleball')}</div>
  <div class="ev-copy">
    <p class="ev-when">${st === 'live' ? html`<em class="live-dot">Live</em>` : ''}${dmyy(t.startDate)} – ${dmyy(t.endDate)} · ${t.venue}</p>
    <h3>${t.name}</h3>
    ${t.info ? html`<p class="ev-info">${t.info}</p>` : ''}
    <p class="ev-btns">${t.watchUrl ? html`<a class="btn btn-sm${st === 'live' ? ' btn-live' : ''}" href="${t.watchUrl}" target="_blank" rel="noopener">${icon('play')}${st === 'finished' ? 'Xem lại' : 'Xem trực tiếp'}</a>` : ''}${t.photosUrl ? html`<a class="btn btn-sm" href="${t.photosUrl}" target="_blank" rel="noopener">${icon('photo')}Ảnh giải đấu</a>` : ''}</p>
  </div>
</article>`);
}

function footballTable(t) {
  return [...(t.D?.teams || [])].sort((a, b) => (b.points - a.points) || ((b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)) || (b.goalsFor - a.goalsFor))
    .map(x => ({ team: x, played: x.played, a: (x.goalsFor - x.goalsAgainst), pts: x.points }));
}

export function rankPanel(store, sport) {
  const ts = store.tournaments(sport).filter(t => t.sport !== 'pickleball' && (t.D?.teams || []).length);
  if (!ts.length) return '';
  const first = ts.find(t => t.startDate <= store.today && t.endDate >= store.today) || ts[0];
  const table = t => {
    const sets = t.format === 'sets';
    const rows = sets ? store.standings(t.id).map(r => ({ team: r.team, played: r.played, a: r.diff, pts: r.won })) : footballTable(t);
    return html`<table class="mini-rank" data-rank-table="${t.id}"${t.id === first.id ? '' : html` hidden`}>
      <thead><tr><th>#</th><th>${sets ? 'VĐV / Đội' : 'Đội'}</th><th>Tr</th><th>${sets ? 'HS set' : 'HS'}</th><th>${sets ? 'Th' : 'Đ'}</th></tr></thead>
      <tbody>${rows.slice(0, 8).map((r, i) => html`<tr${i === 0 ? html` class="lead"` : ''}><td>${i + 1}</td><td><span class="mr-team">${crest(side({ tournamentId: t.id, homeTeamId: r.team.id }, 'home', store), 20)}${r.team.name}</span></td><td>${r.played}</td><td>${r.a > 0 ? '+' + r.a : r.a}</td><td><b>${r.pts}</b></td></tr>`)}</tbody></table>`;
  };
  return str(html`<section class="panel" aria-labelledby="rank-h">
  <header class="panel-head"><h2 id="rank-h">Bảng xếp hạng</h2><a href="/bang-xep-hang">Tất cả</a></header>
  <div class="mini-pick"><label class="sr-only" for="rank-pick">Chọn giải</label><select id="rank-pick" data-rank-pick>${ts.map(t => html`<option value="${t.id}"${t.id === first.id ? html` selected` : ''}>${t.short || t.name}${t.endDate < store.today ? ' (đã kết thúc)' : ''}</option>`)}</select></div>
  ${ts.map(table)}
  <p class="mini-more">${ts.map(t => html`<a href="/giai-dau/${t.id}/bang-xep-hang" data-rank-link="${t.id}"${t.id === first.id ? '' : html` hidden`}>Xem BXH đầy đủ</a>`)}</p>
</section>`);
}

function scorers(store, sport) {
  if (sport && sport !== 'bong-da') return '';
  const tally = new Map();
  for (const t of store.tournaments('bong-da')) for (const e of t.D?.events || []) {
    if (e.eventType !== 'goal' || !e.playerName) continue;
    const k = t.id + ':' + e.playerName, cur = tally.get(k) || { name: e.playerName, t, teamId: e.teamId, goals: 0 };
    cur.goals++; tally.set(k, cur);
  }
  const top = [...tally.values()].sort((a, b) => b.goals - a.goals).slice(0, 6);
  if (!top.length) return '';
  return str(html`<section class="panel" aria-labelledby="sc-h"><header class="panel-head"><h2 id="sc-h">Vua phá lưới</h2></header>
  <ol class="mini-list">${top.map((s, i) => html`<li${i === 0 ? html` class="lead"` : ''}><span class="ml-rank">${i + 1}</span><span class="ml-name"><b>${s.name}</b><small>${s.t.short}</small></span><strong>${s.goals}</strong></li>`)}</ol></section>`);
}

export function highlightsPanel(store, sport, n = 4) {
  const list = store.highlights(sport).slice(0, n);
  if (!list.length) return '';
  return str(html`<section class="panel" aria-labelledby="hl-h"><header class="panel-head"><h2 id="hl-h">Highlight</h2><a href="/highlight">Xem thêm</a></header>
  <ul class="mini-hl">${list.map(v => html`<li><a href="/highlight#v${v.id}"><img src="https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg" alt="" width="120" height="68" loading="lazy"><span><b>${v.title}</b><small>${dmyy(v.date)}</small></span></a></li>`)}</ul></section>`);
}

function tournamentList(store, sport) {
  const sports = store.sports.filter(s => !sport || s.slug === sport);
  return str(html`<section class="panel" aria-labelledby="tl-h"><header class="panel-head"><h2 id="tl-h">Giải đấu</h2><a href="/giai-dau">Tất cả</a></header>
  ${sports.map(s => {
    const ts = store.tournaments(s.slug);
    return ts.length ? html`<h3 class="tl-sport">${icon(s.slug)}${s.name}</h3><ul class="tl-list">${ts.map(t => html`<li><a href="/giai-dau/${t.id}">${t.logo ? html`<img src="${t.logo}" alt="" width="24" height="24" loading="lazy">` : html`<i class="tl-dot" aria-hidden="true"></i>`}<span>${t.short || t.name}</span>${t.endDate >= store.today && t.startDate <= store.today ? html`<em>Đang diễn ra</em>` : ''}</a></li>`)}</ul>` : '';
  })}</section>`);
}

export function view({ store, params = [] }) {
  const sport = params[0] === 'the-thao' ? params[1] : null;
  const sp = sport && store.sports.find(s => s.slug === sport);
  if (sport && !sp) return null;
  const all = store.matches({ sport: sport || undefined }).filter(m => store.matchState(m) !== 'unplayed');
  const live = all.filter(m => store.matchState(m) === 'live');
  const upcoming = all.filter(m => store.matchState(m) === 'upcoming');
  const counts = Object.fromEntries(FILTERS.map(([k]) => [k, all.filter(m => filterKeys(m, store).includes(k)).length]));
  const initial = counts.live ? 'live' : counts.today ? 'today' : 'all';

  const groups = new Map();
  for (const m of [...live, ...all.filter(m => store.matchState(m) !== 'live')]) {
    const key = m.friendly ? 'gh' : m.tournamentId;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  const events = store.tournaments('pickleball').filter(() => !sport || sport === 'pickleball');
  const chips = [...groups.keys()].map(k => [k, k === 'gh' ? 'Giao hữu' : (store.tournament(k)?.short || '')]);
  const title = sp ? sp.name : 'Lịch thi đấu & trực tiếp';

  const center = sport === 'pickleball'
    ? html`<div class="pt-col"><header class="page-title"><h1>Pickleball</h1><p>Mỗi giải có link xem và ảnh; không có tỉ số từng trận.</p></header><div class="ev-list">${events.map(t => safeEv(t, store))}</div></div>`
    : html`<div class="pt-col" data-board data-filter-active="${initial}">
      <header class="page-title"><h1>${title}</h1><p>${live.length ? html`<b class="live-count">${live.length}</b> trận đang trực tiếp` : `${counts.today} trận hôm nay`}</p></header>
      ${chips.length > 1 ? html`<div class="chips" role="group" aria-label="Lọc theo giải"><button type="button" class="chip is-on" data-chip="*" aria-pressed="true">Tất cả giải</button>${chips.map(([k, n]) => html`<button type="button" class="chip" data-chip="${k}" aria-pressed="false">${n}</button>`)}</div>` : ''}
      ${[...groups].map(([k, ms]) => html`<section class="mgroup" data-group="${k}"><h2 class="mgroup-head">${k === 'gh' ? html`${icon('shield')}<span>Giao hữu</span>` : html`<a href="/giai-dau/${k}">${store.tournament(k)?.logo ? html`<img src="${store.tournament(k).logo}" alt="" width="22" height="22" loading="lazy">` : icon(store.tournament(k)?.sport)}<span>${store.tournament(k)?.name}</span></a>`}</h2>
        <div class="mgroup-list">${ms.map(m => html`<div class="mrow" data-keys="${filterKeys(m, store).join(' ')}">${safeCard(m, store)}</div>`)}</div></section>`)}
      <p class="empty" data-empty hidden>Không có trận nào trong mục này.</p>
      ${!sport && events.length ? html`<section class="mgroup"><h2 class="mgroup-head"><a href="/the-thao/pickleball">${icon('pickleball')}<span>Pickleball</span></a></h2><div class="ev-list">${events.map(t => safeEv(t, store))}</div></section>` : ''}
    </div>`;

  const body = html`${safeRaw(matchSlider([...live, ...upcoming].slice(0, 14), store))}
<div class="pt-wrap pt-grid">
  <aside class="pt-col pt-left">
    ${sport === 'pickleball' ? '' : html`<nav class="panel filters" aria-label="Lọc trận"><ul>${FILTERS.map(([k, n]) => html`<li><button type="button" data-filter="${k}" aria-pressed="${k === initial}"${k === 'live' ? html` class="f-live"` : ''}><span>${n}</span><b>${counts[k]}</b></button></li>`)}</ul></nav>`}
    ${safeRaw(tournamentList(store, sport))}
  </aside>
  ${center}
  <aside class="pt-col pt-right">${safeRaw(rankPanel(store, sport))}${safeRaw(scorers(store, sport))}${safeRaw(highlightsPanel(store, sport))}</aside>
</div>`;
  return { body: str(body), active: sport ? '/the-thao/' + sport : '/', sport, title: sp ? `${sp.name} – lịch, tỉ số, trực tiếp` : null };
}

const safeRaw = s => safe(s);
const safeCard = (m, store) => safe(matchCard(m, store, { ctx: false }));
const safeEv = (t, store) => safe(eventCard(t, store));
