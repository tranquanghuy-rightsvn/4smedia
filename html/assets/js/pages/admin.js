// /quan-tri — admin on the Cloudflare Worker (D1 + R2). Login = OTP e-mailed by the GAS CMS.
// Roles (requirement.md): editor updates matches (score, scorers/cards, status, links) and pickleball
// links; admin manages everything else; root also manages accounts (in the CMS).
import { html, str, safe, icon, dmy, money } from '../html.js';
import { side } from '../ui/match.js';
import { reloadStore } from '../store.js';
import { CMS_URL } from '../config.js';

const RANK = { editor: 1, admin: 2, root: 3 };
const ROLE_TXT = { editor: 'Editor', admin: 'Admin', root: 'Root' };
const TABS = [
  ['tran-dau', 'Trận đấu', 'editor'], ['pickleball', 'Pickleball', 'editor'], ['giai-dau', 'Giải đấu & đội', 'admin'],
  ['shop', 'Sản phẩm', 'admin'], ['don-hang', 'Đơn hàng', 'admin'], ['tuyen-dung', 'Tuyển dụng', 'admin'],
  ['highlight', 'Highlight', 'admin'], ['banner', 'Banner', 'admin'], ['tin-tuc', 'Tin tức', 'editor'], ['tai-khoan', 'Tài khoản', 'root'],
];
const STATES = [['', 'Mọi trạng thái'], ['live', 'Đang diễn ra'], ['upcoming', 'Sắp diễn ra'], ['finished', 'Đã kết thúc'], ['unplayed', 'Chưa cập nhật']];
const STATE_TXT = Object.fromEntries(STATES);
const EV_TYPES = [['goal', 'Bàn thắng'], ['yellow', 'Thẻ vàng'], ['red', 'Thẻ đỏ']];
const ORDER_ST = [['new', 'Mới'], ['confirmed', 'Đã xác nhận'], ['shipping', 'Đang giao'], ['done', 'Hoàn tất'], ['cancelled', 'Huỷ']];
const sel = (a, b) => (String(a ?? '') === String(b ?? '') ? safe(' selected') : '');
const chk = v => (v ? safe(' checked') : '');
const can = (u, min) => !!u && (RANK[u.role] || 0) >= RANK[min];
const sportName = (store, slug) => store.sports.find(s => s.slug === slug)?.name || slug;
const isSets = m => Array.isArray(m.sets) || ['tennis', 'bong-chuyen'].includes(m.sport);
const hasEvents = (store, m) => !m.friendly && m.sport === 'bong-da' && !!store.tournament(m.tournamentId)?.D;

// ---------- login ----------
function login(state) {
  const code = state.step === 'code';
  return html`<div class="pt-wrap adm adm-login"><form class="co-form" data-adm-login><fieldset><legend>Đăng nhập quản trị</legend>
    <p class="adm-note">Nhập email đã được cấp quyền. Mã đăng nhập (OTP) sẽ gửi về email này.</p>
    <label><span>Email</span><input name="email" type="email" autocomplete="email" required value="${state.email || ''}"${code ? safe(' readonly') : ''}></label>
    ${code ? html`<label><span>Mã đăng nhập (6 số)</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>` : ''}
    ${state.err ? html`<p class="co-err" role="alert">${state.err}</p>` : ''}
    <button class="btn btn-gold btn-block" type="submit">${code ? 'Đăng nhập' : 'Gửi mã đăng nhập'}</button>
    ${code ? html`<button class="btn btn-block" type="button" data-adm-restart>Đổi email / gửi lại mã</button>` : ''}</fieldset></form></div>`;
}

// ---------- matches ----------
function matchRows(store, f) {
  let list = store.matches({ sport: f.sport || undefined });
  if (f.tid === 'gh') list = list.filter(m => m.friendly);
  else if (f.tid) list = list.filter(m => m.tournamentId === Number(f.tid));
  if (f.state) list = list.filter(m => store.matchState(m) === f.state);
  return list.sort((a, b) => (b.matchDate || '').localeCompare(a.matchDate || '') || (a.matchTime || '').localeCompare(b.matchTime || ''));
}
const scoreTxt = m => (m.sets ? m.sets.map(s => s.join('-')).join(' ') : m.homeScore != null ? `${m.homeScore} - ${m.awayScore}` : '–');

function matchesTab(store, state) {
  const f = state.filter, u = state.user;
  const rows = matchRows(store, f), shown = rows.slice(0, f.all ? rows.length : 60);
  const ts = store.tournaments(f.sport || undefined).filter(t => t.format !== 'event');
  return html`${can(u, 'admin') ? html`<p class="adm-actions"><button class="btn btn-gold btn-sm" type="button" data-new-match>+ Thêm trận</button></p>` : ''}
  ${state.newMatch ? newMatchForm(store, state.newMatch) : ''}
  <div class="adm-filters">
    <label class="pick"><span>Môn</span><select data-f="sport"><option value="">Tất cả</option>${store.sports.filter(s => s.slug !== 'pickleball').map(s => html`<option value="${s.slug}"${sel(f.sport, s.slug)}>${s.name}</option>`)}</select></label>
    <label class="pick"><span>Giải</span><select data-f="tid"><option value="">Tất cả</option><option value="gh"${sel(f.tid, 'gh')}>Giao hữu</option>${ts.map(t => html`<option value="${t.id}"${sel(f.tid, t.id)}>${t.short || t.name}</option>`)}</select></label>
    <label class="pick"><span>Trạng thái</span><select data-f="state">${STATES.map(([k, t]) => html`<option value="${k}"${sel(f.state, k)}>${t}</option>`)}</select></label>
    <span class="adm-count">${rows.length} trận</span></div>
  <div class="tbl-wrap adm-tbl"><table class="tbl"><thead><tr><th class="l">Ngày giờ</th><th class="l">Trận</th><th>Tỉ số</th><th class="l">Trạng thái</th><th class="l">Link</th><th></th></tr></thead>
  <tbody>${shown.map(m => { const st = store.matchState(m); return html`<tr data-row="${m.id}"><td class="l">${dmy(m.matchDate)}<small>${m.matchTime || ''}</small></td>
    <td class="l"><b>${side(m, 'home', store).name}</b> – <b>${side(m, 'away', store).name}</b><small>${m.friendly ? 'Giao hữu' : store.tournament(m.tournamentId)?.short || ''} · ${sportName(store, m.sport)}</small></td>
    <td><b>${scoreTxt(m)}</b></td><td class="l"><span class="adm-st st-${st}">${STATE_TXT[st]}</span></td>
    <td class="l adm-links">${m.youtubeUrl ? html`<span title="Có link YouTube">${icon('play')}</span>` : ''}${m.photosUrl ? html`<span title="Có link ảnh">${icon('photo')}</span>` : ''}</td>
    <td><button class="btn btn-sm" type="button" data-edit="${m.id}">Cập nhật</button>${can(u, 'admin') ? html`<button class="btn btn-sm" type="button" data-del-match="${m.id}">Xoá</button>` : ''}</td></tr>`; })}</tbody></table></div>
  ${rows.length > shown.length ? html`<p class="list-more"><button class="btn" type="button" data-f-all>Hiện tất cả ${rows.length} trận</button></p>` : ''}`;
}

function newMatchForm(store, nm) {
  const ts = store.tournaments().filter(t => t.format !== 'event');
  const t = nm.tid && nm.tid !== 'gh' ? store.tournament(nm.tid) : null;
  const teams = t?.D?.teams || [];
  return html`<form class="co-form panel adm-narrow" data-add-match><fieldset><legend>Thêm trận</legend>
    <label><span>Thuộc giải</span><select name="tournamentId" data-nm-tid><option value="gh"${sel(nm.tid, 'gh')}>Giao hữu (không thuộc giải)</option>${ts.map(x => html`<option value="${x.id}"${sel(nm.tid, x.id)}>${x.short || x.name}</option>`)}</select></label>
    ${t ? html`<div class="adm-grid2"><label><span>Đội 1</span><select name="homeTeamId" required><option value="">Chọn đội</option>${teams.map(x => html`<option value="${x.id}">${x.name}</option>`)}</select></label>
      <label><span>Đội 2</span><select name="awayTeamId" required><option value="">Chọn đội</option>${teams.map(x => html`<option value="${x.id}">${x.name}</option>`)}</select></label></div>
      ${teams.length < 2 ? html`<p class="adm-note">Giải chưa đủ đội. Thêm đội ở tab "Giải đấu &amp; đội".</p>` : ''}
      <label><span>Vòng đấu</span><input name="round" placeholder="VD: Bảng A · Lượt 1, Bán kết 1, Chung kết"></label><p class="adm-note">Vòng có chữ Tứ kết, Bán kết, Chung kết, Tranh hạng không tính vào bảng xếp hạng.</p>`
    : html`<label><span>Môn</span><select name="sport">${store.sports.filter(s => s.slug !== 'pickleball').map(s => html`<option value="${s.slug}">${s.name}</option>`)}</select></label>
      <div class="adm-grid2"><label><span>Đội 1</span><input name="homeLabel" required></label><label><span>Đội 2</span><input name="awayLabel" required></label></div>`}
    <div class="adm-grid2"><label><span>Ngày</span><input name="matchDate" type="date" required value="${store.today}"></label><label><span>Giờ</span><input name="matchTime" type="time" value="18:30"></label></div>
    <label><span>Sân</span><input name="pitch"></label>
    <label><span>Link YouTube (xem live)</span><input name="youtubeUrl" type="url" placeholder="https://www.youtube.com/watch?v=..."></label>
    <div class="adm-actions"><button class="btn btn-gold" type="submit">Thêm trận</button><button class="btn" type="button" data-cancel-new>Huỷ</button></div></fieldset></form>`;
}

function evRow(m, store, e = {}) {
  const h = side(m, 'home', store).name, a = side(m, 'away', store).name;
  const sd = e.side || (e.teamId === m.awayTeamId ? 'away' : 'home');
  return html`<div class="adm-ev" data-ev>
    <select name="ev_type" aria-label="Loại">${EV_TYPES.map(([k, n]) => html`<option value="${k}"${sel(e.eventType, k)}>${n}</option>`)}</select>
    <select name="ev_side" aria-label="Đội"><option value="home"${sel(sd, 'home')}>${h}</option><option value="away"${sel(sd, 'away')}>${a}</option></select>
    <input name="ev_name" value="${e.playerName || ''}" placeholder="Tên cầu thủ (OG nếu phản lưới)" aria-label="Tên cầu thủ">
    <input name="ev_num" type="number" min="0" value="${e.playerNumber ?? ''}" placeholder="Số áo" aria-label="Số áo">
    <input name="ev_min" type="number" min="0" value="${e.minute ?? ''}" placeholder="Phút" aria-label="Phút">
    <button class="adm-x" type="button" data-ev-del aria-label="Xoá dòng">✕</button></div>`;
}

function drawer(store, m, state) {
  const sets = isSets(m), evs = hasEvents(store, m) ? store.matchEvents(m.id) : null;
  const setRows = (m.sets && m.sets.length ? m.sets : [[null, null]]).concat(sets ? [[null, null]] : []).slice(0, 5);
  return html`<div class="adm-drawer" role="dialog" aria-modal="true" aria-labelledby="adm-dh"><div class="adm-drawer-bg" data-close-edit></div>
  <form class="co-form adm-panel" data-save="${m.id}"><header class="adm-dhead"><h2 id="adm-dh">${side(m, 'home', store).name} – ${side(m, 'away', store).name}</h2><button class="cl-x" type="button" data-close-edit aria-label="Đóng">${icon('close')}</button></header>
  <p class="adm-note">${m.friendly ? 'Giao hữu: không có thẻ, không tính điểm và vua phá lưới.' : store.tournament(m.tournamentId)?.name || ''}</p>
  <fieldset><legend>Trạng thái</legend>
    <label><span>Trạng thái</span><select name="status">${['Sắp diễn ra', 'Đang diễn ra', 'Đã kết thúc'].map(s => html`<option${sel(m.status, s)}>${s}</option>`)}</select></label>
    <label class="radio"><input type="checkbox" name="live"${chk(m.live)}><span><b>Đang phát trực tiếp</b><small>Hiện nhãn LIVE và đưa lên đầu trang chủ</small></span></label></fieldset>
  ${sets ? html`<fieldset><legend>Tỉ số set</legend><div class="adm-sets">${setRows.map((s, i) => html`<label><span>Set ${i + 1}</span><span class="adm-pair"><input name="s${i}a" type="number" min="0" max="99" value="${s[0] ?? ''}" aria-label="Set ${i + 1} đội 1"><input name="s${i}b" type="number" min="0" max="99" value="${s[1] ?? ''}" aria-label="Set ${i + 1} đội 2"></span></label>`)}</div><small class="hint">Để trống set chưa đánh.</small></fieldset>`
    : html`<fieldset><legend>Tỉ số</legend><div class="adm-grid2">
      <label><span>${side(m, 'home', store).name}</span><input name="homeScore" type="number" min="0" value="${m.homeScore ?? ''}"></label><label><span>${side(m, 'away', store).name}</span><input name="awayScore" type="number" min="0" value="${m.awayScore ?? ''}"></label>
      <label><span>Hiệp 1 đội 1</span><input name="ht0" type="number" min="0" value="${m.ht?.[0] ?? ''}"></label><label><span>Hiệp 1 đội 2</span><input name="ht1" type="number" min="0" value="${m.ht?.[1] ?? ''}"></label>
      <label><span>Luân lưu đội 1</span><input name="pen0" type="number" min="0" value="${m.homePenalty ?? ''}"></label><label><span>Luân lưu đội 2</span><input name="pen1" type="number" min="0" value="${m.awayPenalty ?? ''}"></label></div></fieldset>`}
  ${evs ? html`<fieldset><legend>Bàn thắng và thẻ phạt</legend>
    <p class="adm-note">Mỗi dòng một bàn thắng hoặc một thẻ. Vua phá lưới, thẻ phạt và bảng xếp hạng tự tính từ đây.</p>
    <div class="adm-ev adm-ev-head" aria-hidden="true"><span>Loại</span><span>Đội</span><span>Cầu thủ</span><span>Số áo</span><span>Phút</span><span></span></div>
    <div data-ev-list>${(state.evDraft || evs).map(e => evRow(m, store, e))}</div>
    <p class="adm-actions">${EV_TYPES.map(([k, n]) => html`<button class="btn btn-sm" type="button" data-ev-add="${k}">+ ${n}</button>`)}</p></fieldset>` : ''}
  <fieldset><legend>Lịch và link</legend><div class="adm-grid2">
    <label><span>Ngày</span><input name="matchDate" type="date" value="${m.matchDate || ''}"></label><label><span>Giờ</span><input name="matchTime" type="time" value="${m.matchTime || ''}"></label></div>
    <label><span>Sân</span><input name="pitch" value="${m.pitch || ''}"></label>
    <label><span>Link YouTube (xem live / xem lại)</span><input name="youtubeUrl" type="url" value="${m.youtubeUrl || ''}" placeholder="https://www.youtube.com/watch?v=..."></label>
    <label><span>Link ảnh trận đấu (Google Drive)</span><input name="photosUrl" type="url" value="${m.photosUrl || ''}" placeholder="https://drive.google.com/..."></label></fieldset>
  ${state.err ? html`<p class="co-err" role="alert">${state.err}</p>` : ''}
  <div class="adm-actions"><button class="btn btn-gold" type="submit">Lưu</button><a class="btn" href="/truc-tiep/${m.id}" target="_blank" rel="noopener">Xem trên trang</a></div></form></div>`;
}

const num = v => (v === '' || v == null ? null : Math.max(0, Number(v)));
// Only http(s) links are accepted; banners/images may also point inside the site.
export const cleanUrl = (v, local = false) => { v = String(v || '').trim(); return /^https?:\/\//i.test(v) || (local && /^\/(?!\/)/.test(v)) ? v : null; };

// Drawer form → PATCH body for /api/admin/matches/:id (and store.saveMatch in the demo).
export function readMatchForm(fd, m) {
  const g = k => fd.get(k);
  const patch = { id: m.id, status: g('status'), live: fd.has('live'), pitch: (g('pitch') || '').trim(), youtubeUrl: cleanUrl(g('youtubeUrl')), photosUrl: cleanUrl(g('photosUrl')) };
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
    const p0 = num(g('pen0')), p1 = num(g('pen1'));
    patch.homePenalty = p0 != null && p1 != null ? p0 : null; patch.awayPenalty = p0 != null && p1 != null ? p1 : null;
  }
  if (fd.has('ev_type')) {
    const T = fd.getAll('ev_type'), S = fd.getAll('ev_side'), N = fd.getAll('ev_name'), U = fd.getAll('ev_num'), Mi = fd.getAll('ev_min');
    patch.events = T.map((t, i) => ({ eventType: t, side: S[i], playerName: String(N[i] || '').trim(), playerNumber: U[i] === '' ? null : Number(U[i]), minute: Mi[i] === '' ? null : Number(Mi[i]) })).filter(e => e.playerName);
  }
  if (patch.live) patch.status = 'Đang diễn ra';
  return patch;
}

// ---------- pickleball (links only) ----------
function pickleTab(store) {
  return html`<p class="adm-note">Pickleball không có tỉ số và từng trận: mỗi giải chỉ có link xem và link ảnh.</p>
  <ul class="adm-cards">${store.tournaments('pickleball').map(t => html`<li><form class="co-form" data-save-links="${t.id}"><fieldset><legend>${t.short || t.name}</legend>
    <p class="hint">${dmy(t.startDate)} – ${dmy(t.endDate)}</p>
    <label><span>Link xem (YouTube)</span><input name="watchUrl" type="url" value="${t.watchUrl || ''}"></label>
    <label><span>Link ảnh (Google Drive)</span><input name="photosUrl" type="url" value="${t.photosUrl || ''}"></label>
    <label class="radio"><input type="checkbox" name="live"${chk(t.live)}><span><b>Đang phát trực tiếp</b></span></label>
    <div class="adm-actions"><button class="btn btn-sm btn-gold" type="submit">Lưu</button><a class="btn btn-sm" href="/giai-dau/${t.id}" target="_blank" rel="noopener">Xem giải</a></div></fieldset></form></li>`)}</ul>`;
}

// ---------- tournaments + teams ----------
const imgField = (name, label, value) => html`<label><span>${label}</span><span class="adm-img-pick"><img src="${value || '/assets/brand/4s-mark.png'}" alt="" data-prev="${name}"><input name="${name}" value="${value || ''}" placeholder="/media/... hoặc https://..."><input type="file" accept="image/*" data-upload="${name}" aria-label="Tải ảnh ${label}"></span></label>`;

function tournamentForm(store, t) {
  const isNew = !t.id;
  return html`<form class="co-form panel" data-save-t="${t.id || ''}"><fieldset><legend>${isNew ? 'Tạo giải mới' : t.name}</legend><div class="adm-form-grid">
    <label><span>Tên giải</span><input name="name" required value="${t.name || ''}"></label>
    <label><span>Tên ngắn</span><input name="short" value="${t.short || ''}"></label>
    ${isNew ? html`<label><span>Môn</span><select name="sport">${store.sports.map(s => html`<option value="${s.slug}">${s.name}</option>`)}</select></label>
      <label><span>Thể thức (bóng đá)</span><select name="format"><option value="cup">Chia bảng + loại trực tiếp</option><option value="league">Vòng tròn (league)</option></select></label>` : html`<label><span>Môn</span><input value="${sportName(store, t.sport)}" disabled></label>`}
    <label><span>Ngày bắt đầu</span><input name="startDate" type="date" required value="${t.startDate || store.today}"></label>
    <label><span>Ngày kết thúc</span><input name="endDate" type="date" required value="${t.endDate || store.today}"></label>
    <label><span>Địa điểm</span><input name="venue" value="${t.venue || ''}"></label>
    <label><span>Link xem tổng (YouTube)</span><input name="watchUrl" type="url" value="${t.watchUrl || ''}"></label>
    <label><span>Link ảnh giải (Google Drive)</span><input name="photosUrl" type="url" value="${t.photosUrl || ''}"></label>
    ${imgField('cover', 'Ảnh bìa', t.cover)}${imgField('logo', 'Logo giải', t.logo)}</div>
    <label><span>Giới thiệu</span><textarea name="info" rows="3">${t.info || ''}</textarea></label>
    <div class="adm-actions"><button class="btn btn-gold" type="submit">${isNew ? 'Tạo giải' : 'Lưu thông tin giải'}</button><button class="btn" type="button" data-close-t>Đóng</button>${!isNew ? html`<a class="btn" href="/giai-dau/${t.id}" target="_blank" rel="noopener">Xem giải</a><button class="btn" type="button" data-del-t="${t.id}">Xoá giải</button>` : ''}</div></fieldset></form>
    ${!isNew && t.format !== 'event' ? teamsForm(t) : ''}`;
}

function teamRow(t, x = {}) {
  const logo = x.logoKey ? t.img?.[`/api/team-logo/${x.id}`] : '';
  return html`<div class="adm-team" data-team><input type="hidden" name="tm_id" value="${x.id ?? ''}">
    <div class="adm-form-grid"><label><span>Tên ${t.sport === 'tennis' ? 'VĐV / cặp' : 'đội'}</span><input name="tm_name" value="${x.name || ''}"></label>
    <label><span>Tên ngắn</span><input name="tm_short" value="${x.shortName || ''}"></label>
    <label><span>Màu</span><input name="tm_color" type="color" value="${x.color || '#24533f'}"></label>
    ${t.sport === 'bong-da' ? html`<label><span>Bảng</span><input name="tm_group" value="${x.groupName || ''}" placeholder="A, B…"></label>` : html`<input type="hidden" name="tm_group" value="">`}
    ${imgField('tm_logo', 'Logo', logo)}</div><button class="btn btn-sm" type="button" data-team-del>Bỏ đội này</button></div>`;
}

function teamsForm(t) {
  return html`<form class="co-form panel" data-save-teams="${t.id}"><fieldset><legend>Đội tham dự (${(t.D?.teams || []).length})</legend>
    <div data-team-list>${(t.D?.teams || []).map(x => teamRow(t, x))}</div>
    <div class="adm-actions"><button class="btn btn-sm" type="button" data-team-add>+ Thêm đội</button><button class="btn btn-gold" type="submit">Lưu danh sách đội</button></div></fieldset></form>`;
}

function tournamentsTab(store, state) {
  if (state.editT) return tournamentForm(store, state.editT === 'new' ? {} : store.tournament(state.editT) || {});
  return html`<p class="adm-actions"><button class="btn btn-gold btn-sm" type="button" data-edit-t="new">+ Tạo giải</button></p>
  <div class="tbl-wrap adm-tbl"><table class="tbl"><thead><tr><th class="l">Giải</th><th class="l">Môn</th><th class="l">Thời gian</th><th>Đội</th><th>Trận</th><th></th></tr></thead>
  <tbody>${store.tournaments().map(t => html`<tr><td class="l"><b>${t.short || t.name}</b></td><td class="l">${sportName(store, t.sport)}</td><td class="l">${dmy(t.startDate)} – ${dmy(t.endDate)}</td>
    <td>${t.format === 'event' ? '–' : (t.D?.teams || []).length}</td><td>${t.format === 'event' ? '–' : store.matches({ tournamentId: t.id }).length}</td>
    <td><button class="btn btn-sm" type="button" data-edit-t="${t.id}">Sửa</button></td></tr>`)}</tbody></table></div>`;
}

// ---------- shop, jobs, highlights, banners ----------
const ITEMS = {
  shop: { kind: 'product', list: s => s.products(), key: x => x.id, name: x => x.name, sub: x => money(x.salePrice ?? x.price), fields: [['name', 'Tên sản phẩm'], ['sport', 'Môn', 'sport'], ['price', 'Giá (đ)', 'number'], ['salePrice', 'Giá khuyến mãi (đ)', 'number'], ['stock', 'Tồn kho', 'number'], ['image', 'Ảnh sản phẩm', 'image'], ['desc', 'Mô tả', 'textarea']] },
  'tuyen-dung': { kind: 'job', list: s => s.jobs(), key: x => x.slug, name: x => x.title, sub: x => `${x.type || ''} · ${x.place || ''}`, fields: [['title', 'Vị trí'], ['type', 'Hình thức'], ['place', 'Nơi làm việc'], ['salary', 'Mức lương'], ['desc', 'Mô tả công việc', 'textarea'], ['reqs', 'Yêu cầu (mỗi dòng một ý)', 'lines']] },
  highlight: { kind: 'highlight', list: s => s.highlights(), key: x => x.id, name: x => x.title, sub: x => dmy(x.date), fields: [['title', 'Tiêu đề'], ['sport', 'Môn', 'sport'], ['youtubeUrl', 'Link YouTube', 'url'], ['date', 'Ngày', 'date']] },
  banner: { kind: 'banner', list: s => s.banners(), key: x => x.id, name: x => x.title, sub: x => x.href, fields: [['title', 'Tiêu đề'], ['sub', 'Dòng phụ'], ['href', 'Liên kết khi bấm'], ['image', 'Ảnh máy tính', 'image'], ['imageMb', 'Ảnh điện thoại', 'image']] },
};

function itemForm(store, spec, x) {
  const v = k => (k === 'youtubeUrl' && x.youtubeId ? `https://www.youtube.com/watch?v=${x.youtubeId}` : k === 'reqs' ? (x.reqs || []).join('\n') : x[k] ?? '');
  return html`<form class="co-form panel" data-save-item="${spec.kind}" data-key="${x ? spec.key(x) ?? '' : ''}"><fieldset><legend>${x && spec.key(x) != null ? 'Sửa' : 'Thêm mới'}</legend><div class="adm-form-grid">
    ${spec.fields.filter(([, , t]) => t !== 'textarea' && t !== 'lines').map(([k, n, t]) => t === 'sport'
      ? html`<label><span>${n}</span><select name="${k}">${store.sports.map(s => html`<option value="${s.slug}"${sel(v(k), s.slug)}>${s.name}</option>`)}</select></label>`
      : t === 'image' ? imgField(k, n, v(k))
        : html`<label><span>${n}</span><input name="${k}" type="${t === 'number' ? 'number' : t === 'date' ? 'date' : t === 'url' ? 'url' : 'text'}" value="${v(k)}"></label>`)}</div>
    ${spec.fields.filter(([, , t]) => t === 'textarea' || t === 'lines').map(([k, n]) => html`<label><span>${n}</span><textarea name="${k}" rows="4">${v(k)}</textarea></label>`)}
    <div class="adm-actions"><button class="btn btn-gold" type="submit">Lưu</button><button class="btn" type="button" data-close-item>Đóng</button></div></fieldset></form>`;
}

function itemsTab(store, tab, state) {
  const spec = ITEMS[tab];
  if (state.editItem) return itemForm(store, spec, state.editItem === 'new' ? {} : spec.list(store).find(x => String(spec.key(x)) === state.editItem) || {});
  return html`<p class="adm-actions"><button class="btn btn-gold btn-sm" type="button" data-edit-item="new">+ Thêm</button></p>
  <div class="tbl-wrap adm-tbl"><table class="tbl"><tbody>${spec.list(store).map(x => html`<tr><td class="l"><b>${spec.name(x)}</b><small>${spec.sub(x)}</small></td>
    <td><button class="btn btn-sm" type="button" data-edit-item="${spec.key(x)}">Sửa</button><button class="btn btn-sm" type="button" data-del-item="${spec.kind}" data-key="${spec.key(x)}">Xoá</button></td></tr>`)}</tbody></table></div>`;
}

function ordersTab(state) {
  if (!state.orders) return html`<p class="adm-note">Đang tải đơn hàng…</p>`;
  if (!state.orders.length) return html`<p class="empty">Chưa có đơn hàng.</p>`;
  return html`<div class="tbl-wrap adm-tbl"><table class="tbl"><thead><tr><th class="l">Mã / ngày</th><th class="l">Khách</th><th class="l">Sản phẩm</th><th>Tổng</th><th class="l">Trạng thái</th></tr></thead>
  <tbody>${state.orders.map(o => html`<tr><td class="l"><b>${o.code}</b><small>${new Date(o.createdAt).toLocaleString('vi-VN')}</small></td>
    <td class="l"><b>${o.form.name}</b><small><a href="tel:${o.form.phone}">${o.form.phone}</a> · ${o.form.address}</small>${o.form.note ? html`<small>Ghi chú: ${o.form.note}</small>` : ''}</td>
    <td class="l">${o.lines.map(l => html`<small>${l.name} × ${l.qty}</small>`)}</td><td><b>${money(o.total)}</b></td>
    <td class="l"><select data-order="${o.code}" aria-label="Trạng thái đơn ${o.code}">${ORDER_ST.map(([k, n]) => html`<option value="${k}"${sel(o.status, k)}>${n}</option>`)}</select></td></tr>`)}</tbody></table></div>`;
}

const newsTab = () => html`<div class="panel"><p>Tin tức được viết trên CMS (Google Apps Script). Dùng cùng email đăng nhập với trang này.</p>
  <p class="adm-actions"><a class="btn btn-gold" href="/quan-tri/tin-tuc">Mở CMS tin tức</a><a class="btn" href="${CMS_URL}" target="_blank" rel="noopener">Mở CMS ở tab mới</a></p>
  <p class="adm-note">Bài đăng xong sẽ lên trang Tin tức sau khoảng 1–3 phút (thời gian build lại site).</p></div>`;
const accountsTab = () => html`<div class="panel"><p>Tài khoản Root / Admin / Editor được quản lý trong CMS, mục <b>Người dùng</b>. Một tài khoản dùng được cho cả trang quản trị giải đấu và CMS tin tức.</p>
  <p class="adm-actions"><a class="btn btn-gold" href="/quan-tri/tin-tuc">Mở CMS để quản lý tài khoản</a></p>
  <p class="adm-note">Đổi quyền hoặc xoá tài khoản có hiệu lực ở trang này trong tối đa 10 phút.</p></div>`;

function noApi() {
  return html`<div class="pt-wrap adm"><header class="page-title"><h1>Quản trị</h1></header><div class="panel"><p>Trang quản trị cần chạy trên máy chủ Cloudflare (Worker + D1). Bản xem thử tĩnh này không có máy chủ nên không đăng nhập được.</p>
    <p class="adm-note">Chạy thử ở máy: <code>npx wrangler dev</code> trong thư mục dự án.</p></div></div>`;
}

export function view({ store, hash = '', state = {} }) {
  const base = { title: 'Quản trị', active: '/quan-tri' };
  if (state.noApi) return { ...base, body: str(noApi()) };
  const u = state.user;
  if (!u) return { ...base, body: str(state.loading ? html`<div class="pt-wrap adm"><p class="adm-note">Đang kiểm tra đăng nhập…</p></div>` : login(state)) };
  const tabs = TABS.filter(t => can(u, t[2]));
  const want = hash.replace('#', '');
  const tab = tabs.some(t => t[0] === want) ? want : tabs[0][0];
  const edit = state.edit ? store.match(state.edit) : null;
  const content = tab === 'tran-dau' ? matchesTab(store, state) : tab === 'pickleball' ? pickleTab(store) : tab === 'giai-dau' ? tournamentsTab(store, state)
    : tab === 'don-hang' ? ordersTab(state) : tab === 'tin-tuc' ? newsTab() : tab === 'tai-khoan' ? accountsTab() : itemsTab(store, tab, state);
  const body = html`<div class="pt-wrap adm${state.busy ? ' adm-busy' : ''}"><header class="page-title adm-head"><div><h1>Quản trị</h1><p>${u.email}<span class="adm-role">${ROLE_TXT[u.role]}</span></p></div>
    <div class="adm-actions"><button class="btn btn-sm" type="button" data-logout>Đăng xuất</button></div></header>
    <nav class="t-tabs adm-tabs" aria-label="Mục quản trị">${tabs.map(([k, t]) => html`<a href="#${k}"${k === tab ? safe(' aria-current="page"') : ''}>${t}</a>`)}</nav>
    <section class="adm-body">${content}</section>
    ${edit ? drawer(store, edit, state) : ''}
    ${state.confirm ? html`<div class="adm-drawer" role="alertdialog" aria-modal="true"><div class="adm-drawer-bg" data-confirm-no></div><div class="co-form adm-panel adm-narrow"><p><b>${state.confirm.text}</b></p><p class="adm-note">Không hoàn tác được.</p><div class="adm-actions"><button class="btn btn-live" type="button" data-confirm-yes>Xoá</button><button class="btn" type="button" data-confirm-no>Huỷ</button></div></div></div>` : ''}</div>`;
  return { ...base, body: str(body) };
}

// ---------- browser ----------
async function api(method, path, data, file) {
  const r = await fetch('/api' + path, {
    method, credentials: 'same-origin',
    headers: { 'x-requested-with': '4s', 'content-type': file ? file.type : 'application/json' },
    body: file || (data === undefined ? undefined : JSON.stringify(data)),
  });
  const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ không phản hồi' }));
  if (!j.ok) throw Object.assign(new Error(j.error || 'Có lỗi xảy ra'), { status: r.status });
  return j;
}

export function mount(root, { store }) {
  const state = { filter: {}, user: null, loading: true, step: 'email' };
  const render = () => { root.innerHTML = view({ store, hash: location.hash, state }).body; };
  const toast = msg => {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 2600);
  };
  const fail = e => { if (e.status === 401) { state.user = null; state.step = 'email'; } state.busy = false; render(); toast(e.message); };
  // Run a write, reload the data from D1, re-render.
  const run = async (fn, msg, after) => {
    state.busy = true; render();
    try { await fn(); await reloadStore(); state.busy = false; after?.(); render(); toast(msg); } catch (e) { fail(e); }
  };
  const loadOrders = () => api('GET', '/admin/orders').then(r => { state.orders = r.orders; render(); }).catch(fail);
  const onTab = () => { state.edit = null; state.editT = null; state.editItem = null; state.newMatch = null; if (location.hash === '#don-hang') { state.orders = null; loadOrders(); } render(); };

  if (!store.api) { state.noApi = true; render(); return; }
  api('GET', '/auth/me').then(r => { state.user = r.user; state.loading = false; onTab(); }).catch(() => { state.loading = false; render(); });
  addEventListener('hashchange', onTab);

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    const d = t.dataset;
    if (d.edit) { state.edit = Number(d.edit); state.evDraft = null; state.err = null; render(); root.querySelector('.adm-panel input, .adm-panel select')?.focus(); return; }
    if (d.closeEdit !== undefined) { const id = state.edit; state.edit = null; render(); root.querySelector(`[data-edit="${id}"]`)?.focus(); return; }
    if (d.fAll !== undefined) { state.filter.all = true; render(); return; }
    if (d.logout !== undefined) { api('POST', '/auth/logout').finally(() => { state.user = null; state.step = 'email'; render(); }); return; }
    if (d.admRestart !== undefined) { state.step = 'email'; state.err = null; render(); return; }
    if (d.newMatch !== undefined) { state.newMatch = { tid: 'gh' }; render(); return; }
    if (d.cancelNew !== undefined) { state.newMatch = null; render(); return; }
    if (d.evAdd) {
      const m = store.match(state.edit), list = root.querySelector('[data-ev-list]');
      list.insertAdjacentHTML('beforeend', str(evRow(m, store, { eventType: d.evAdd })));
      list.lastElementChild.querySelector('[name=ev_name]').focus(); return;
    }
    if (d.evDel !== undefined) { t.closest('[data-ev]').remove(); return; }
    if (d.editT) { state.editT = d.editT; render(); return; }
    if (d.closeT !== undefined) { state.editT = null; render(); return; }
    if (d.teamAdd !== undefined) { const t2 = store.tournament(state.editT); root.querySelector('[data-team-list]').insertAdjacentHTML('beforeend', str(teamRow(t2, {}))); return; }
    if (d.teamDel !== undefined) { t.closest('[data-team]').remove(); return; }
    if (d.editItem) { state.editItem = d.editItem; render(); return; }
    if (d.closeItem !== undefined) { state.editItem = null; render(); return; }
    if (d.delMatch) { const m = store.match(d.delMatch); state.confirm = { text: `Xoá trận ${side(m, 'home', store).name} – ${side(m, 'away', store).name}?`, go: () => api('DELETE', `/admin/matches/${m.id}`) }; render(); return; }
    if (d.delT) { const x = store.tournament(d.delT); state.confirm = { text: `Xoá giải "${x.name}" và toàn bộ trận của giải?`, go: () => api('DELETE', `/admin/tournaments/${x.id}`), after: () => { state.editT = null; } }; render(); return; }
    if (d.delItem) { state.confirm = { text: 'Xoá mục này?', go: () => api('DELETE', `/admin/items/${d.delItem}/${encodeURIComponent(d.key)}`) }; render(); return; }
    if (d.confirmNo !== undefined) { state.confirm = null; render(); return; }
    if (d.confirmYes !== undefined) { const c = state.confirm; state.confirm = null; run(c.go, 'Đã xoá', c.after); }
  });

  root.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.f) { state.filter[t.dataset.f] = t.value; if (t.dataset.f === 'sport') state.filter.tid = ''; render(); return; }
    if (t.matches('[data-nm-tid]')) { state.newMatch = { tid: t.value }; render(); return; }
    if (t.dataset.order) { api('PATCH', `/admin/orders/${t.dataset.order}`, { status: t.value }).then(() => toast('Đã cập nhật đơn')).catch(fail); return; }
    if (t.dataset.upload && t.files[0]) {
      const box = t.closest('.adm-img-pick'), input = box.querySelector(`input[name="${t.dataset.upload}"]`);
      box.classList.add('adm-busy');
      try { const r = await api('POST', '/admin/upload', undefined, t.files[0]); input.value = r.url; box.querySelector('img').src = r.url; toast('Đã tải ảnh lên'); } catch (x) { toast(x.message); }
      box.classList.remove('adm-busy'); t.value = '';
    }
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && (state.edit || state.confirm)) { state.edit = null; state.confirm = null; render(); } });

  root.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target, fd = new FormData(form), d = form.dataset;
    if (form.matches('[data-adm-login]')) {
      const email = String(fd.get('email') || '').trim().toLowerCase();
      state.err = null; state.busy = true; render();
      const go = state.step === 'code'
        ? api('POST', '/auth/verify', { email, code: String(fd.get('code') || '').trim() }).then(r => { state.user = r.user; state.busy = false; onTab(); })
        : api('POST', '/auth/request', { email }).then(() => { state.email = email; state.step = 'code'; state.busy = false; render(); toast('Đã gửi mã tới ' + email); });
      go.catch(x => { state.err = x.message; state.busy = false; render(); });
      return;
    }
    if (d.save) {
      const m = store.match(Number(d.save)), patch = readMatchForm(fd, m);
      if (root.querySelector('[data-ev-list]') && !patch.events) patch.events = [];
      run(() => api('PATCH', `/admin/matches/${m.id}`, patch), 'Đã lưu trận đấu', () => { state.edit = null; });
      return;
    }
    if (form.matches('[data-add-match]')) {
      const o = Object.fromEntries(fd); if (o.tournamentId === 'gh') o.tournamentId = null;
      run(() => api('POST', '/admin/matches', o), 'Đã thêm trận', () => { state.newMatch = null; });
      return;
    }
    if (d.saveLinks) {
      run(() => api('PATCH', `/admin/tournaments/${d.saveLinks}/links`, { watchUrl: fd.get('watchUrl'), photosUrl: fd.get('photosUrl'), live: fd.has('live') }), 'Đã lưu giải');
      return;
    }
    if (d.saveT !== undefined) {
      const o = Object.fromEntries(fd);
      run(async () => { const r = await api(d.saveT ? 'PUT' : 'POST', `/admin/tournaments${d.saveT ? '/' + d.saveT : ''}`, o); state.editT = String(r.id); }, d.saveT ? 'Đã lưu giải' : 'Đã tạo giải, giờ thêm đội');
      return;
    }
    if (d.saveTeams) {
      const ids = fd.getAll('tm_id'), names = fd.getAll('tm_name'), shorts = fd.getAll('tm_short'), colors = fd.getAll('tm_color'), groups = fd.getAll('tm_group'), logos = fd.getAll('tm_logo');
      const teams = names.map((n, i) => ({ id: ids[i] || null, name: n, shortName: shorts[i], color: colors[i], groupName: groups[i], logo: logos[i] })).filter(x => x.name.trim());
      run(() => api('PUT', `/admin/tournaments/${d.saveTeams}/teams`, { teams }), 'Đã lưu danh sách đội');
      return;
    }
    if (d.saveItem) {
      const o = Object.fromEntries(fd);
      run(() => api(d.key ? 'PUT' : 'POST', `/admin/items/${d.saveItem}${d.key ? '/' + encodeURIComponent(d.key) : ''}`, o), 'Đã lưu', () => { state.editItem = null; });
    }
  });
  render();
}
