// /lich-thi-dau (incl. results + friendlies), /bang-xep-hang, /highlight, /anh, /truyen-thong
import { model, setImages, img as teamImg, fold } from '../render.js';
import { html, str, safe, icon, dmyy } from '../html.js';
import { crest, matchCard, side, scoreOf, contextLabel } from '../ui/match.js';
import { ytId } from './live.js';

const queryOf = (path, query) => query || Object.fromEntries(new URLSearchParams((path || '').split('?')[1] || ''));
const sportOk = (store, s) => store.sports.some(x => x.slug === s) ? s : null;
const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const dayName = (iso, today) => iso === today ? 'Hôm nay' : `${WD[new Date(iso + 'T00:00:00Z').getUTCDay()]}`;

function title(h1, lead) {
  return html`<header class="page-title"><h1>${h1}</h1>${lead ? html`<p>${lead}</p>` : ''}</header>`;
}

// Sport chips as links that keep the other query params.
function sportChips(store, base, q, withPickle = false) {
  const link = slug => { const p = new URLSearchParams(q); slug ? p.set('mon', slug) : p.delete('mon'); const s = p.toString(); return base + (s ? '?' + s : ''); };
  const cur = sportOk(store, q.mon);
  return html`<nav class="chips" aria-label="Lọc theo môn"><a class="chip" href="${link(null)}"${!cur ? safe(' aria-current="page"') : ''}>Tất cả</a>${store.sports.filter(s => withPickle || s.slug !== 'pickleball').map(s => html`<a class="chip" href="${link(s.slug)}"${cur === s.slug ? safe(' aria-current="page"') : ''}>${icon(s.slug)}${s.name}</a>`)}</nav>`;
}

function byDate(list, store, newestFirst) {
  const days = [...new Set(list.map(m => m.matchDate))];
  if (newestFirst) days.reverse();
  return days.map(d => html`<section class="mgroup"><h2 class="mgroup-head">${dayName(d, store.today)} · ${dmyy(d)}<small>${list.filter(m => m.matchDate === d).length} trận</small></h2>${(newestFirst ? list.filter(m => m.matchDate === d).reverse() : list.filter(m => m.matchDate === d)).map(m => safe(matchCard(m, store)))}</section>`);
}

const empty = text => html`<p class="empty">${text}</p>`;

// /lich-thi-dau: one page for fixtures and results (tab "Đã đá"), tournament matches and friendlies (loai).
const KINDS = [['', 'Tất cả'], ['giai-dau', 'Trận thuộc giải'], ['giao-huu', 'Giao hữu']];
const friendlyOf = q => (q.loai === 'giao-huu' ? true : q.loai === 'giai-dau' ? false : undefined);

function scheduleTools(store, q, done) {
  const tabs = html`<nav class="x-tabs" aria-label="Lịch hoặc kết quả"><a href="${navUrl('/lich-thi-dau', { ...q, all: undefined }, 'tab', null)}"${!done ? safe(' aria-current="page"') : ''}>Sắp &amp; đang đá</a><a href="${navUrl('/lich-thi-dau', { ...q, all: undefined }, 'tab', 'da-da')}"${done ? safe(' aria-current="page"') : ''}>Đã đá (kết quả)</a></nav>`;
  const kinds = html`<nav class="chips" aria-label="Loại trận">${KINDS.map(([k, n]) => html`<a class="chip" href="${navUrl('/lich-thi-dau', q, 'loai', k || null)}"${(q.loai || '') === k ? safe(' aria-current="page"') : ''}>${n}</a>`)}</nav>`;
  return html`${tabs}<div class="list-tools">${sportChips(store, '/lich-thi-dau', q)}${kinds}</div>`;
}

function schedule(store, q) {
  const sport = sportOk(store, q.mon) || undefined;
  const friendly = friendlyOf(q);
  const needle = fold(q.q || '');
  if (needle) {
    const hit = store.matches({ sport, friendly }).filter(m => store.matchState(m) !== 'unplayed'
      && fold(`${side(m, 'home', store).name} ${side(m, 'away', store).name} ${store.tournament(m.tournamentId)?.name || ''} ${m.pitch || ''}`).includes(needle));
    return html`<div class="pt-wrap list-page">${title(`Kết quả tìm “${q.q}”`, `${hit.length} trận khớp với tên đội, giải đấu hoặc sân.`)}
    <div class="list-board">${hit.length ? byDate(hit, store) : empty('Không tìm thấy trận phù hợp.')}</div></div>`;
  }
  if (q.tab === 'da-da') return results(store, q, sport, friendly);
  const list = [...store.matches({ sport, friendly, state: 'live' }), ...store.matches({ sport, friendly, state: 'upcoming' })];
  return html`<div class="pt-wrap list-page">${title('Lịch thi đấu', 'Trận đang diễn ra và sắp tới. Bấm Xem live để xem ngay trên web, không cần mở YouTube.')}
    ${scheduleTools(store, q, false)}<div class="list-board">${list.length ? byDate(list, store) : empty('Chưa có trận nào sắp diễn ra.')}</div></div>`;
}

function results(store, q, sport, friendly) {
  const ts = friendly ? [] : store.tournaments(sport).filter(t => t.format !== 'event');
  const tid = ts.some(t => String(t.id) === q.giai) ? Number(q.giai) : undefined;
  let list = store.matches({ sport, friendly, state: 'finished' });
  if (tid) list = list.filter(m => m.tournamentId === tid);
  const days = [...new Set(list.map(m => m.matchDate))].sort().reverse();
  const more = !tid && !q.all && days.length > 7;
  if (more) list = list.filter(m => m.matchDate >= days[6]);
  const base = { ...q, tab: 'da-da' };
  return html`<div class="pt-wrap list-page">${title('Kết quả', 'Tỉ số các trận đã kết thúc, kèm link xem lại và ảnh trận đấu.')}
    ${scheduleTools(store, q, true)}
    ${ts.length ? html`<div class="list-tools"><label class="pick"><span>Giải đấu</span><select data-nav-select>${safe(`<option value="${navUrl('/lich-thi-dau', base, 'giai', null)}">Tất cả giải</option>`)}${ts.map(t => html`<option value="${navUrl('/lich-thi-dau', base, 'giai', t.id)}"${t.id === tid ? safe(' selected') : ''}>${t.short || t.name}</option>`)}</select></label></div>` : ''}
    <div class="list-board">${list.length ? byDate(list, store) : empty('Chưa có kết quả.')}</div>${more ? html`<p class="list-more"><a class="btn" href="${navUrl('/lich-thi-dau', base, 'all', 1)}">Xem tất cả kết quả</a></p>` : ''}</div>`;
}

function navUrl(base, q, key, val) {
  const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v != null && v !== ''));
  val == null || val === '' ? p.delete(key) : p.set(key, val);
  const s = p.toString();
  return base + (s ? '?' + s : '');
}

// ---- standings across past and current tournaments ----
function footballGroups(t) {
  setImages(t.img || {});
  const M = model(t.D, t.S, { tab: 'Bảng xếp hạng' });
  return M.groups.map(g => ({ name: g.group === '—' ? '' : 'Bảng ' + g.group, rows: g.teams }));
}

function standingsTable(t, store) {
  if (t.format === 'sets') {
    const rows = store.standings(t.id);
    return html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th class="l">${t.sport === 'tennis' ? 'Vận động viên' : 'Đội'}</th><th>Trận</th><th>Thắng</th><th>Thua</th><th>Set thắng</th><th>Set thua</th><th>Hiệu số set</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr class="${i === 0 ? 'lead' : ''}"><td><b class="rk">${i + 1}</b></td><td class="l"><span class="tn">${crest({ name: r.team.name, color: r.team.color }, 26)}${r.team.name}</span></td><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.setsFor}</td><td>${r.setsAgainst}</td><td><b>${r.diff > 0 ? '+' + r.diff : r.diff}</b></td></tr>`)}</tbody></table></div>`;
  }
  const { D } = store.footballData(t.id);
  return footballGroups({ ...t, D }).map(g => html`<div class="tbl-wrap">${g.name ? html`<h3 class="tbl-cap">${g.name}</h3>` : ''}<table class="tbl"><thead><tr><th>#</th><th class="l">Đội</th><th>Trận</th><th>T</th><th>H</th><th>B</th><th>BT</th><th>BB</th><th>HS</th><th>Điểm</th></tr></thead>
    <tbody>${g.rows.map((x, i) => { const gd = (x.goalsFor || 0) - (x.goalsAgainst || 0); return html`<tr class="${i === 0 ? 'lead' : ''}"><td><b class="rk">${i + 1}</b></td><td class="l"><span class="tn">${crest({ name: x.name, color: x.color, logo: x.logoKey ? teamImg(`/api/team-logo/${x.id}`) : null }, 26)}${x.name}</span></td><td>${x.played}</td><td>${x.won}</td><td>${x.drawn}</td><td>${x.lost}</td><td>${x.goalsFor}</td><td>${x.goalsAgainst}</td><td>${gd > 0 ? '+' + gd : gd}</td><td><b>${x.points}</b></td></tr>`; })}</tbody></table></div>`);
}

function standings(store, q) {
  const ts = store.tournaments().filter(t => t.format !== 'event' && (t.D?.teams || []).length)
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  const cur = ts.find(t => String(t.id) === q.giai) || ts.find(t => t.startDate <= store.today && t.endDate >= store.today) || ts[0];
  const now = ts.filter(t => t.endDate >= store.today), past = ts.filter(t => t.endDate < store.today);
  const opt = t => html`<option value="/bang-xep-hang?giai=${t.id}"${t.id === cur?.id ? safe(' selected') : ''}>${t.short || t.name}</option>`;
  return html`<div class="pt-wrap list-page">${title('Bảng xếp hạng', 'Xem bảng xếp hạng của giải đang diễn ra và các giải đã kết thúc.')}
    <div class="list-tools"><label class="pick"><span>Giải đấu</span><select data-nav-select>${now.length ? html`<optgroup label="Đang và sắp diễn ra">${now.map(opt)}</optgroup>` : ''}${past.length ? html`<optgroup label="Đã kết thúc">${past.map(opt)}</optgroup>` : ''}</select></label></div>
    ${cur ? html`<section class="panel"><header class="panel-head"><h2>${cur.name}</h2><a href="/giai-dau/${cur.id}${cur.format === 'sets' ? '/bang-xep-hang' : '/bang-xep-hang'}">Trang giải</a></header>${standingsTable(cur, store)}</section>` : empty('Chưa có bảng xếp hạng.')}</div>`;
}

function highlights(store, q) {
  const sport = sportOk(store, q.mon) || undefined;
  const list = store.highlights(sport);
  return html`<div class="pt-wrap list-page">${title('Highlight', 'Bàn thắng, pha bóng đẹp và video tổng kết giải. Bấm vào video để xem ngay.')}
    ${sportChips(store, '/highlight', q)}
    <ul class="hl-grid">${list.map(v => html`<li id="v${v.id}"><button class="hl" type="button" data-hl="${v.youtubeId}" aria-label="Phát video: ${v.title}"><img src="https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy"><span class="hl-play">${icon('play')}</span></button><p class="hl-copy"><b>${v.title}</b><small>${store.sports.find(s => s.slug === v.sport)?.name || ''} · ${dmyy(v.date)}</small></p></li>`)}</ul>
    ${list.length ? '' : empty('Chưa có highlight.')}</div>`;
}

// Photo albums live on Google Drive: one per finished match with photos, one per pickleball event.
const FALLBACK = ['/assets/brand/hero-s7-dem.webp', '/assets/brand/v2-stadium.webp'];
export function albums(store, sport) {
  const ms = store.matches({ state: 'finished' }).filter(m => m.photosUrl && (!sport || m.sport === sport)).map((m, i) => {
    const t = store.tournament(m.tournamentId), y = ytId(m.youtubeUrl || '');
    return { id: 'm' + m.id, url: m.photosUrl, date: m.matchDate, sport: m.sport, where: contextLabel(m, store),
      title: `${side(m, 'home', store).name} vs ${side(m, 'away', store).name}`, score: scoreOf(m, store)?.text || '',
      cover: y ? `https://i.ytimg.com/vi/${y}/hqdefault.jpg` : t?.cover || FALLBACK[i % 2] };
  });
  const ev = (!sport || sport === 'pickleball') ? store.tournaments('pickleball').filter(t => t.photosUrl).map((t, i) => {
    const y = ytId(t.watchUrl || '');
    return { id: 't' + t.id, url: t.photosUrl, date: t.endDate || t.startDate, sport: 'pickleball', where: 'Pickleball',
      title: t.name, score: '', cover: y ? `https://i.ytimg.com/vi/${y}/hqdefault.jpg` : FALLBACK[i % 2] };
  }) : [];
  return [...ms, ...ev].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
export const albumCard = (a, store) => html`<li class="ph-item"><a class="ph" href="${a.url}" target="_blank" rel="noopener" aria-label="Xem ảnh ${a.title} trên Google Drive"><img src="${a.cover}" alt="" width="480" height="270" loading="lazy">${a.score ? html`<span class="ph-score">${a.score}</span>` : ''}<span class="ph-open">${icon('photo')} Xem ảnh trên Drive</span></a><p class="hl-copy"><b>${a.title}</b><small>${a.where} · ${dmyy(a.date)}</small></p></li>`;

function photos(store, q) {
  const sport = sportOk(store, q.mon) || undefined;
  const list = albums(store, sport);
  return html`<div class="pt-wrap list-page">${title('Xem ảnh', 'Ảnh trận đấu, ảnh đội và ảnh trao giải được lưu trên Google Drive. Bấm vào album để mở thư mục ảnh.')}
    ${sportChips(store, '/anh', q, true)}
    <ul class="hl-grid ph-grid">${list.map(a => albumCard(a, store))}</ul>
    ${list.length ? '' : empty('Chưa có album ảnh.')}</div>`;
}

const SERVICES = [
  ['Livestream bóng đá và sự kiện', 'Nhiều góc máy, đồ họa tỉ số trực tiếp, phát lên YouTube và Facebook.'],
  ['Chụp hình thể thao', 'Ảnh trận đấu, ảnh đội, ảnh trao giải giao trong ngày.'],
  ['Quay và dựng highlight', 'Bàn thắng, khoảnh khắc đẹp, video tổng kết giải.'],
  ['Bình luận viên, MC sự kiện', 'Bình luận trực tiếp, dẫn lễ khai mạc và bế mạc.'],
  ['Thiết kế truyền thông giải đấu', 'Poster, lịch thi đấu, thẻ cầu thủ, backdrop.'],
  ['Tổ chức và vận hành giải đấu', 'Lập lịch, trọng tài, bảng xếp hạng và hồ sơ đội.'],
];

function media() {
  return html`<section class="hx-media media-page" id="media" data-floodlit aria-labelledby="hx-media-title">
    <img class="hx-media-bg" src="/assets/brand/v2-stadium.webp" alt="" width="1200" height="800">
    <div class="pt-wrap hx-media-grid">
      <div class="hx-media-copy">
        <img class="hx-media-logo" src="/assets/brand/logo.png" alt="4S Media" width="480" height="100">
        <h1 id="hx-media-title">Trọn vẹn từng khoảnh khắc trên sân của bạn</h1>
        <p>4S Media lo phần hình ảnh và dữ liệu để ban tổ chức tập trung vào trận đấu.</p>
        <p>Liên hệ truyền thông, đặt livestream, chụp ảnh và dựng highlight: <b>0905 056 188</b> (gọi điện hoặc Zalo).</p>
        <p class="x-contact"><a class="call" href="tel:0905056188">Gọi 0905 056 188</a><a class="zalo" href="https://zalo.me/0905056188" target="_blank" rel="noopener noreferrer">Chat Zalo 0905 056 188</a></p>
      </div>
      <ol class="hx-services" aria-label="Dịch vụ">${SERVICES.map(([b, s]) => html`<li><b>${b}</b><small>${s}</small></li>`)}</ol>
    </div></section>`;
}

const PAGES = {
  'lich-thi-dau': ['Lịch thi đấu', schedule, '/lich-thi-dau'],
  'bang-xep-hang': ['Bảng xếp hạng', standings, '/bang-xep-hang'],
  highlight: ['Highlight', highlights, '/highlight'],
  anh: ['Xem ảnh', photos, '/anh'],
  'truyen-thong': ['Liên hệ truyền thông', () => media(), '/truyen-thong'],
};

export function view({ store, path = '', params = [], query }) {
  const p = PAGES[String(params[0] || '').split('?')[0]];
  if (!p) return null;
  const q = queryOf(path, query);
  return { body: str(p[1](store, q)), title: p[0], active: p[2], sport: sportOk(store, q.mon) };
}
