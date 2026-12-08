// /quan-tri — demo admin. Everything is stored in this browser (localStorage) via the store.
import { html, str, safe, icon, dmy } from '../html.js';
import { side } from '../ui/match.js';

const TABS = [['tran-dau', 'Trận đấu'], ['giao-huu', 'Thêm giao hữu'], ['giai-dau', 'Giải đấu'], ['banner', 'Banner quảng cáo']];
const STATES = [['', 'Mọi trạng thái'], ['live', 'Đang diễn ra'], ['upcoming', 'Sắp diễn ra'], ['finished', 'Đã kết thúc'], ['unplayed', 'Chưa cập nhật']];
const STATE_TXT = Object.fromEntries(STATES);
const sel = (a, b) => (String(a) === String(b) ? safe(' selected') : '');
const chk = v => (v ? safe(' checked') : '');
const sportName = (store, slug) => store.sports.find(s => s.slug === slug)?.name || slug;

function login(err) {
  return html`<div class="pt-wrap adm adm-login"><form class="co-form" data-adm-login><fieldset><legend>Đăng nhập quản trị</legend>
    <p class="adm-demo">Tài khoản demo: <b>admin</b> / mật khẩu <b>4smedia</b></p>
    <label><span>Tên đăng nhập</span><input name="user" autocomplete="username" required></label>
    <label><span>Mật khẩu</span><input name="pass" type="password" autocomplete="current-password" required></label>
    ${err ? html`<p class="co-err" role="alert">Sai tên đăng nhập hoặc mật khẩu.</p>` : ''}
    <button class="btn btn-gold btn-block" type="submit">Đăng nhập</button></fieldset></form></div>`;
}

function matchRows(store, f) {
  let list = store.matches({ sport: f.sport || undefined }).filter(m => store.tournament(m.tournamentId)?.format !== 'event');
  if (f.tid === 'gh') list = list.filter(m => m.friendly);
  else if (f.tid) list = list.filter(m => m.tournamentId === Number(f.tid));
  if (f.state) list = list.filter(m => store.matchState(m) === f.state);
  return list.sort((a, b) => (b.matchDate || '').localeCompare(a.matchDate || '') || (a.matchTime || '').localeCompare(b.matchTime || ''));
}

const scoreTxt = m => (m.sets ? m.sets.map(s => s.join('-')).join(' ') : m.homeScore != null ? `${m.homeScore} - ${m.awayScore}` : '–');

function matchesTab(store, f) {
  const rows = matchRows(store, f), shown = rows.slice(0, f.all ? rows.length : 60);
  const ts = store.tournaments(f.sport || undefined).filter(t => t.format !== 'event');
  return html`<div class="adm-filters">
    <label class="pick"><span>Môn</span><select data-f="sport"><option value="">Tất cả</option>${store.sports.filter(s => s.slug !== 'pickleball').map(s => html`<option value="${s.slug}"${sel(f.sport, s.slug)}>${s.name}</option>`)}</select></label>
    <label class="pick"><span>Giải</span><select data-f="tid"><option value="">Tất cả</option><option value="gh"${sel(f.tid, 'gh')}>Giao hữu</option>${ts.map(t => html`<option value="${t.id}"${sel(f.tid, t.id)}>${t.short || t.name}</option>`)}</select></label>
    <label class="pick"><span>Trạng thái</span><select data-f="state">${STATES.map(([k, t]) => html`<option value="${k}"${sel(f.state, k)}>${t}</option>`)}</select></label>
    <span class="adm-count">${rows.length} trận</span></div>
  <div class="tbl-wrap adm-tbl"><table class="tbl"><thead><tr><th class="l">Ngày giờ</th><th class="l">Trận</th><th>Tỉ số</th><th class="l">Trạng thái</th><th class="l">Link</th><th></th></tr></thead>
  <tbody>${shown.map(m => { const st = store.matchState(m); return html`<tr data-row="${m.id}"><td class="l">${dmy(m.matchDate)}<small>${m.matchTime || ''}</small></td>
    <td class="l"><b>${side(m, 'home', store).name}</b> – <b>${side(m, 'away', store).name}</b><small>${m.friendly ? 'Giao hữu' : store.tournament(m.tournamentId)?.short || ''} · ${sportName(store, m.sport)}</small></td>
    <td><b>${scoreTxt(m)}</b></td><td class="l"><span class="adm-st st-${st}">${STATE_TXT[st]}</span></td>
    <td class="l adm-links">${m.youtubeUrl ? html`<span title="Có link YouTube">${icon('play')}</span>` : ''}${m.photosUrl ? html`<span title="Có link ảnh">${icon('photo')}</span>` : ''}</td>
    <td><button class="btn btn-sm" type="button" data-edit="${m.id}">Sửa</button></td></tr>`; })}</tbody></table></div>
  ${rows.length > shown.length ? html`<p class="list-more"><button class="btn" type="button" data-f-all>Hiện tất cả ${rows.length} trận</button></p>` : ''}`;
}

function drawer(store, m) {
  const sets = !!m.sets || ['tennis', 'bong-chuyen'].includes(m.sport);
  const c = m.cards || {};
  const setRows = (m.sets && m.sets.length ? m.sets : [[null, null]]).concat(sets ? [[null, null]] : []).slice(0, 5);
  return html`<div class="adm-drawer" role="dialog" aria-modal="true" aria-labelledby="adm-dh"><div class="adm-drawer-bg" data-close-edit></div>
  <form class="co-form adm-panel" data-save="${m.id}"><header class="adm-dhead"><h2 id="adm-dh">${side(m, 'home', store).name} – ${side(m, 'away', store).name}</h2><button class="cl-x" type="button" data-close-edit aria-label="Đóng">${icon('close')}</button></header>
  <fieldset><legend>Trạng thái</legend>
    <label><span>Trạng thái</span><select name="status">${['Sắp diễn ra', 'Đang diễn ra', 'Đã kết thúc'].map(s => html`<option${sel(m.status, s)}>${s}</option>`)}</select></label>
    <label class="radio"><input type="checkbox" name="live"${chk(m.live)}><span><b>Đang phát trực tiếp</b><small>Hiện nhãn LIVE và đưa lên đầu trang chủ</small></span></label></fieldset>
  ${sets ? html`<fieldset><legend>Tỉ số set</legend><div class="adm-sets">${setRows.map((s, i) => html`<label><span>Set ${i + 1}</span><span class="adm-pair"><input name="s${i}a" type="number" min="0" max="99" value="${s[0] ?? ''}" aria-label="Set ${i + 1} chủ nhà"><input name="s${i}b" type="number" min="0" max="99" value="${s[1] ?? ''}" aria-label="Set ${i + 1} đội khách"></span></label>`)}</div><small class="hint">Để trống set chưa đánh.</small></fieldset>`
    : html`<fieldset><legend>Tỉ số</legend><div class="adm-grid2">
      <label><span>Chủ nhà</span><input name="homeScore" type="number" min="0" value="${m.homeScore ?? ''}"></label><label><span>Đội khách</span><input name="awayScore" type="number" min="0" value="${m.awayScore ?? ''}"></label>
      <label><span>Hiệp 1 chủ nhà</span><input name="ht0" type="number" min="0" value="${m.ht?.[0] ?? ''}"></label><label><span>Hiệp 1 đội khách</span><input name="ht1" type="number" min="0" value="${m.ht?.[1] ?? ''}"></label></div></fieldset>
    <fieldset><legend>Thẻ phạt</legend><label class="radio"><input type="checkbox" name="cardsOn" data-cards-toggle${chk(m.cards)}><span><b>Hiển thị thẻ vàng, thẻ đỏ</b><small>Tuỳ chọn, tắt nếu giải không ghi thẻ</small></span></label>
      <div class="adm-grid2" data-cards${m.cards ? '' : safe(' hidden')}>
        <label><span>Thẻ vàng chủ nhà</span><input name="hy" type="number" min="0" value="${c.home?.y ?? 0}"></label><label><span>Thẻ vàng đội khách</span><input name="ay" type="number" min="0" value="${c.away?.y ?? 0}"></label>
        <label><span>Thẻ đỏ chủ nhà</span><input name="hr" type="number" min="0" value="${c.home?.r ?? 0}"></label><label><span>Thẻ đỏ đội khách</span><input name="ar" type="number" min="0" value="${c.away?.r ?? 0}"></label></div></fieldset>`}
  <fieldset><legend>Lịch và link</legend><div class="adm-grid2">
    <label><span>Ngày</span><input name="matchDate" type="date" value="${m.matchDate || ''}"></label><label><span>Giờ</span><input name="matchTime" type="time" value="${m.matchTime || ''}"></label></div>
    <label><span>Sân</span><input name="pitch" value="${m.pitch || ''}"></label>
    <label><span>Link YouTube (xem live / xem lại)</span><input name="youtubeUrl" type="url" value="${m.youtubeUrl || ''}" placeholder="https://www.youtube.com/watch?v=..."></label>
    <label><span>Link ảnh trận đấu (Google Drive)</span><input name="photosUrl" type="url" value="${m.photosUrl || ''}" placeholder="https://drive.google.com/..."></label></fieldset>
  <div class="adm-actions"><button class="btn btn-gold" type="submit">Lưu</button><a class="btn" href="/truc-tiep/${m.id}" target="_blank" rel="noopener">Xem trên trang</a></div></form></div>`;
}

const num = v => (v === '' || v == null ? null : Math.max(0, Number(v)));
// Only http(s) links are accepted; banners may also point inside the site.
export const cleanUrl = (v, local = false) => { v = String(v || '').trim(); return /^https?:\/\//i.test(v) || (local && /^\/(?!\/)/.test(v)) ? v : null; };

export function readMatchForm(fd, m) {
  const g = k => fd.get(k);
  const patch = { id: m.id, status: g('status'), live: fd.has('live'), pitch: (g('pitch') || '').trim(), youtubeUrl: cleanUrl(g('youtubeUrl')), photosUrl: cleanUrl(g('photosUrl')) };
  // Date/time only when edited, so untouched matches keep moving with the demo calendar.
  if (g('matchDate') && g('matchDate') !== m.matchDate) patch.matchDate = g('matchDate');
  if (g('matchTime') != null && g('matchTime') !== (m.matchTime || '')) patch.matchTime = g('matchTime');
  if (fd.has('s0a')) {
    const sets = [];
    for (let i = 0; i < 5; i++) { const a = num(g(`s${i}a`)), b = num(g(`s${i}b`)); if (a != null && b != null) sets.push([a, b]); }
    patch.sets = sets.length ? sets : null;
  } else {
    patch.homeScore = num(g('homeScore')); patch.awayScore = num(g('awayScore'));
    const h0 = num(g('ht0')), h1 = num(g('ht1'));
    patch.ht = h0 != null && h1 != null ? [h0, h1] : null;
    patch.cards = fd.has('cardsOn') ? { home: { y: num(g('hy')) || 0, r: num(g('hr')) || 0 }, away: { y: num(g('ay')) || 0, r: num(g('ar')) || 0 } } : null;
  }
  if (patch.live) patch.status = 'Đang diễn ra';
  return patch;
}

function friendlyTab(store, added) {
  return html`<form class="co-form adm-narrow" data-add-friendly><fieldset><legend>Thêm trận giao hữu</legend>
    <label><span>Môn</span><select name="sport">${store.sports.filter(s => s.slug !== 'pickleball').map(s => html`<option value="${s.slug}">${s.name}</option>`)}</select></label>
    <div class="adm-grid2"><label><span>Đội chủ nhà</span><input name="homeLabel" required></label><label><span>Đội khách</span><input name="awayLabel" required></label>
    <label><span>Ngày</span><input name="matchDate" type="date" required value="${store.today}"></label><label><span>Giờ</span><input name="matchTime" type="time" required value="18:30"></label></div>
    <label><span>Sân</span><input name="pitch" placeholder="Sân Tuyên Sơn"></label>
    <label><span>Link YouTube</span><input name="youtubeUrl" type="url"></label>
    <label><span>Link ảnh (Google Drive)</span><input name="photosUrl" type="url"></label>
    <p class="co-err" data-co-err role="alert" hidden></p>
    <button class="btn btn-gold btn-block" type="submit">Thêm trận</button></fieldset>
    ${added ? html`<p class="apply-ok" role="status">Đã thêm trận giao hữu. <a href="/truc-tiep/${added}">Xem trang trận</a> · <a href="/giao-huu">Trang giao hữu</a></p>` : ''}</form>`;
}

function tournamentsTab(store) {
  return html`<ul class="adm-cards">${store.tournaments().map(t => html`<li><form class="co-form" data-save-t="${t.id}"><fieldset><legend>${t.short || t.name}</legend>
    <p class="hint">${sportName(store, t.sport)} · ${dmy(t.startDate)} – ${dmy(t.endDate)}</p>
    <label><span>Link xem${t.format === 'event' ? ' (YouTube)' : ' tổng (YouTube)'}</span><input name="watchUrl" type="url" value="${t.watchUrl || ''}"></label>
    <label><span>Link ảnh giải (Google Drive)</span><input name="photosUrl" type="url" value="${t.photosUrl || ''}"></label>
    ${t.format === 'event' ? html`<label class="radio"><input type="checkbox" name="live"${chk(t.live)}><span><b>Đang phát trực tiếp</b></span></label>` : ''}
    <div class="adm-actions"><button class="btn btn-sm btn-gold" type="submit">Lưu</button><a class="btn btn-sm" href="/giai-dau/${t.id}" target="_blank" rel="noopener">Xem giải</a></div></fieldset></form></li>`)}</ul>`;
}

function bannersTab(store) {
  return html`<ul class="adm-cards">${store.banners().map(b => html`<li><form class="co-form" data-save-b="${b.id}"><fieldset><legend>Banner ${b.id}</legend>
    <img class="adm-bimg" src="${b.image}" alt="" width="600" height="120" loading="lazy">
    <label><span>Tiêu đề</span><input name="title" value="${b.title}" required></label>
    <label><span>Dòng phụ</span><input name="sub" value="${b.sub}"></label>
    <label><span>Liên kết</span><input name="href" value="${b.href}"></label>
    <div class="adm-actions"><button class="btn btn-sm btn-gold" type="submit">Lưu</button></div></fieldset></form></li>`)}</ul>`;
}

export function view({ store, hash = '', state = {} }) {
  if (!store.isAdmin()) return { body: str(login(state.loginError)), title: 'Quản trị', active: '/quan-tri' };
  const tab = TABS.some(t => t[0] === hash.replace('#', '')) ? hash.replace('#', '') : 'tran-dau';
  const f = state.filter || {};
  const edit = state.edit ? store.match(state.edit) : null;
  const body = html`<div class="pt-wrap adm"><header class="page-title adm-head"><div><h1>Quản trị</h1><p>Bản demo: dữ liệu lưu trên trình duyệt này, không gửi đi đâu.</p></div>
    <div class="adm-actions"><button class="btn btn-sm" type="button" data-reset>Khôi phục dữ liệu demo</button><button class="btn btn-sm" type="button" data-logout>Đăng xuất</button></div></header>
    <nav class="t-tabs adm-tabs" aria-label="Mục quản trị">${TABS.map(([k, t]) => html`<a href="#${k}"${k === tab ? safe(' aria-current="page"') : ''}>${t}</a>`)}</nav>
    <section class="adm-body">${tab === 'tran-dau' ? matchesTab(store, f) : tab === 'giao-huu' ? friendlyTab(store, state.added) : tab === 'giai-dau' ? tournamentsTab(store) : bannersTab(store)}</section>
    ${edit ? drawer(store, edit) : ''}</div>`;
  return { body: str(body), title: 'Quản trị', active: '/quan-tri' };
}

export function mount(root, { store }) {
  const state = { filter: {}, edit: null, added: null, loginError: false };
  const render = () => { root.innerHTML = view({ store, hash: location.hash, state }).body; };
  const toast = msg => {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 2200);
  };
  addEventListener('hashchange', () => { state.edit = null; state.added = null; render(); });
  root.addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]');
    if (ed) { state.edit = Number(ed.dataset.edit); render(); root.querySelector('.adm-panel input, .adm-panel select')?.focus(); return; }
    if (e.target.closest('[data-close-edit]')) { const id = state.edit; state.edit = null; render(); root.querySelector(`[data-edit="${id}"]`)?.focus(); return; }
    if (e.target.closest('[data-f-all]')) { state.filter.all = true; render(); return; }
    if (e.target.closest('[data-logout]')) { store.adminLogout(); render(); return; }
    if (e.target.closest('[data-reset]')) { store.resetDemo(); state.edit = null; render(); toast('Đã khôi phục dữ liệu demo'); }
  });
  root.addEventListener('change', e => {
    const f = e.target.closest('[data-f]');
    if (f) { state.filter[f.dataset.f] = f.value; if (f.dataset.f === 'sport') state.filter.tid = ''; render(); return; }
    if (e.target.matches('[data-cards-toggle]')) root.querySelector('[data-cards]').hidden = !e.target.checked;
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && state.edit) { state.edit = null; render(); } });
  root.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target, fd = new FormData(form);
    if (form.matches('[data-adm-login]')) { state.loginError = !store.adminLogin(fd.get('user'), fd.get('pass')); render(); return; }
    if (form.matches('[data-save]')) {
      const m = store.match(Number(form.dataset.save));
      store.saveMatch(readMatchForm(fd, m)); state.edit = null; render();
      root.querySelector(`[data-row="${m.id}"]`)?.classList.add('is-saved'); toast('Đã lưu'); return;
    }
    if (form.matches('[data-add-friendly]')) {
      const d = Object.fromEntries(fd), err = form.querySelector('[data-co-err]');
      if (!d.homeLabel?.trim() || !d.awayLabel?.trim()) { err.textContent = 'Nhập tên hai đội.'; err.hidden = false; return; }
      state.added = store.addFriendly({ sport: d.sport, homeLabel: d.homeLabel.trim(), awayLabel: d.awayLabel.trim(), matchDate: d.matchDate, matchTime: d.matchTime, pitch: d.pitch.trim(), youtubeUrl: cleanUrl(d.youtubeUrl), photosUrl: cleanUrl(d.photosUrl) });
      render(); toast('Đã thêm trận giao hữu'); return;
    }
    if (form.matches('[data-save-t]')) {
      store.saveTournament({ id: Number(form.dataset.saveT), watchUrl: cleanUrl(fd.get('watchUrl')), photosUrl: cleanUrl(fd.get('photosUrl')), ...(form.live ? { live: fd.has('live') } : {}) });
      toast('Đã lưu giải đấu'); return;
    }
    if (form.matches('[data-save-b]')) {
      store.saveBanner({ id: Number(form.dataset.saveB), title: fd.get('title').trim(), sub: fd.get('sub').trim(), href: cleanUrl(fd.get('href'), true) || '/shop' });
      toast('Đã lưu banner');
    }
  });
  render();
}
