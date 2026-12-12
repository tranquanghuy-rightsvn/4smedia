// Shared HTML templates — used by the static build (Node) and the browser (main.js).
// All image URLs in data are already local (/assets/...).

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SPORT_ID = { football: 0, basketball: 1, tennis: 2, volleyball: 4, badminton: 5, lol: 6, dota2: 7, csgo: 8 };
const ICON = '/assets/static/images';
const ESPORTS = new Set(['lol', 'csgo', 'dota2']);
const SETS = new Set(['tennis', 'volleyball', 'badminton']);

const team = (m, side) => {
  const [name, logo] = m[side === 'home' ? 'h' : 'a'];
  const bg = m.bg ? ' team-logo-group-bg' : '';
  const es = ESPORTS.has(m.sp) ? '<div class="esports-side"><span></span></div>' : '';
  return `<div class="gmd-team gmd-${side}_team text-center"> <div class="team-logo-group team-logo-group-${side}-logo${bg}"><img src="${esc(logo)}" loading="lazy" class="lazy team-logo-0">${es}</div> <div class="team-name-group"> <p>${esc(name)}</p> </div> </div>`;
};

const scoreBox = (m) => (m.on || m.done) && m.sc
  ? `<div class="gmd-score-box grid-match__vs t_vs_num" data-rendered-home-score="${esc(m.sc[0])}" data-rendered-away-score="${esc(m.sc[1])}"><div class="gmd_home-score"><p>${esc(m.sc[0])}</p></div> <span> : </span> <div class="gmd_away-score"><p>${esc(m.sc[1])}</p> </div></div>`
  : `<div class="gmd-score-box grid-match__vs gmd-match__vs"> VS </div>`;

const footballFlag = (m) => {
  if (m.h2h) return ` <div class="grid-match--flag grid-match--flag-h2h"> ${m.h2h.map(([hl, g, al]) => `<span class="grid-match__h2h-vs d-flex match-flag-item"> <img loading="lazy" src="${esc(hl)}" alt="Flag"> <div class="grid-match__goal">${esc(g)}</div> <img loading="lazy" src="${esc(al)}" alt="Flag"> </span>`).join(' ')} </div> `;
  if (m.x) {
    // 4S data: HT always; yellow/red cards only when the match records them (optional per match).
    const it = m.on ? '' : ' match-flag-item';
    const c = m.cards ? ` <div class="gmd-match__corner-yellow d-flex${it}"> <img src="${ICON}/front/home_yellow.svg" alt="Thẻ vàng" width="10px" height="10px"> <span class="gmd-match__home-yellow cornerYellow">${esc(m.cards[0])}</span> </div> <div class="gmd-match__corner-yellow x-red d-flex${it}"> <i class="x-redcard" aria-label="Thẻ đỏ"></i> <span class="cornerYellow">${esc(m.cards[1])}</span> </div>` : '';
    return `<div class="grid-match--flag"> <div class="gmd-match__goal-scoring d-flex${it}"> <span class="gmd-ht">HT</span> <span class="gmd-match__half-court halfCourt">${esc(m.ht || '-')}</span> </div>${c} </div>`;
  }
  const [ht, co, ye] = m.fl || ['', '', ''];
  const it = m.on ? '' : ' match-flag-item';
  const capa = m.on ? 'home_capa.svg' : 'home_capa2.svg';
  return `<div class="grid-match--flag"> <div class="gmd-match__goal-scoring d-flex${it}"> <span class="gmd-ht">HT</span> <span class="gmd-match__half-court halfCourt">${esc(ht)}</span> </div> <div class="gmd-match__corner-ball d-flex${it}"> <img src="${ICON}/front/${capa}" alt="Flag" width="12px" height="12px"> <span class="gmd-match__corner-goal cornerGoal">${esc(co)}</span> </div> <div class="gmd-match__corner-yellow d-flex${it}"> <img src="${ICON}/front/home_yellow.svg" alt="Flag" width="10px" height="10px"> <span class="gmd-match__home-yellow cornerYellow">${esc(ye)}</span> </div> </div>`;
};

const esportsFlag = () => `<div class="grid-match--flag"> <span class="match-flag-item match-flag-item-dota2 grid-match__economy"> <img src="${ICON}/esports/economy.svg" alt="economy"> <div class="economy-cards">0 - 0</div> </span> <span class="match-flag-item match-flag-item-dota2 grid-match__tower"> <img src="${ICON}/esports/tower.svg" alt="tower"> <div class="tower-cards">0 - 0</div> </span> <span class="match-flag-item match-flag-item-dota2 grid-match__kills"> <img src="${ICON}/esports/skill.svg" alt="skill"> <div class="kills-cards">0 - 0</div> </span> </div>`;

const setsBoard = (m) => {
  const s = m.sets || [['-', '-', '-', '-', '-'], ['-', '-', '-', '-', '-']];
  const head = [1, 2, 3, 4, 5].map((i) => `<div class="tib-column-value tib-column-s${i}">S${i}</div>`).join(' ');
  const row = (side, i) => `<div class="tib-row tib-row-team"> <div class="tib-column-name">${esc(m[side === 'home' ? 'h' : 'a'][0])}</div> ${s[i].map((v, k) => `<div class="tib-column-value tib-${side}-s${k + 1} tib-column-s${k + 1}"> ${esc(v)} </div>`).join(' ')} </div>`;
  const pt = m.pt || ['', ''];
  return `<div class="gmd-match-footer-tennis"> <div class="t-incident-tennis"> <div class="tib-row tib-row-head"> <div class="tib-column-name">Bảng điểm</div> ${head} </div> ${row('home', 0)} ${row('away', 1)} </div> <div class="grid-pt"> <div class="grid-pt-home">${esc(pt[0])}</div> <div class="grid-pt-away">${esc(pt[1])}</div> </div> </div>`;
};

const HEX = 'M15.2328 2.96681L19.5921 6.134C21.5198 7.53454 22.3264 10.0171 21.5901 12.2832L19.925 17.4078C19.1887 19.6739 17.0769 21.2082 14.6942 21.2082H9.30583C6.92309 21.2082 4.81133 19.6739 4.07502 17.4078L2.40993 12.2832C1.67363 10.0171 2.48025 7.53454 4.40793 6.134L8.76718 2.96682C10.6949 1.56627 13.3051 1.56627 15.2328 2.96681Z';
const HEX2 = 'M8.76718 2.96682C10.6949 1.56627 13.3051 1.56627 15.2328 2.96681L19.5921 6.134C21.5198 7.53454 22.3264 10.0171 21.5901 12.2832L19.925 17.4078C19.1887 19.6739 17.0769 21.2082 14.6942 21.2082H9.30583C6.92309 21.2082 4.81133 19.6739 4.07502 17.4078L2.40993 12.2832C1.67363 10.0171 2.48025 7.53454 4.40793 6.134L8.76718 2.96682Z';

const streamer = (m) => {
  const b = m.blv || [];
  if (!b.length) return `<div class="gmd-match-footer__streamer number-blv-0 max-three-blv"> <button class="toggle-btn no-blv"> <img src="${ICON}/front/blv.svg" alt="streamer" width="14px" height="14px" loading="lazy"> </button> </div>`;
  const items = b.map(([name, img], i) => `<a href="${esc(m.href)}" class="blv-item"> <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"> <path d="${HEX}" fill="url(#pattern${m.id}_${i})" stroke="#FFC107"></path> <path d="${HEX2}" stroke="#FFC107"></path> <defs> <pattern id="pattern${m.id}_${i}" patternContentUnits="objectBoundingBox" width="1" height="1"> <use xlink:href="#image_${m.id}_${i}4_4" transform="scale(0.000510204)"></use> </pattern> <image id="image_${m.id}_${i}4_4" width="1960" height="1960" xlink:href="${esc(img)}"></image> </defs> </svg> <span>${esc(name)}</span> </a>`).join(' ');
  return `<div class="gmd-match-footer__streamer number-blv-${b.length} max-three-blv"> <div class="extra-info_one extra-info_list int-blv"> ${items} </div> </div>`;
};

export function matchCard(m) {
  const fb = m.sp === 'football', es = ESPORTS.has(m.sp), st = SETS.has(m.sp);
  const live = m.on ? '' : 'display:none;';
  const p = m.on ? `<p id="elapsedTime" class="gmd-e_minutes grid-match__status--normal gmd-e_minutes t_time time t_time_num" data-time="${esc(m.tm)}">${esc(m.el)}</p>` : `<p id="elapsedTime" class="gmd-e_minutes grid-match__status--normal gmd-e_minutes t_time time" data-time="${esc(m.tm)}"></p>`;
  const flag = fb ? `<div class="gmd-match-footer__flag">${footballFlag(m)}</div>` : es ? `<div class="gmd-match-footer__flag">${esportsFlag()}</div>` : '<div class="gmd-match-footer__flag gmd-match-footer__flag-empty"></div>';
  return `<div class="main-grid-match grid-matches__item match-${m.sp}-item" id="match-child-${m.id}" data-fid="${m.id}" data-sport="${m.sp}" data-league="${esc(m.lg)}" data-status="${m.st}" data-hot="" data-home-team-id="${m.hid}" data-away-team-id="${m.aid}" data-sport-id="${SPORT_ID[m.sp] ?? 0}" odds=""> <a class="redirectPopup" data-random-streams="" href="${esc(m.href)}"></a> <div class="grid-match" href="${esc(m.href)}" aria-label="Đang đá"> <div class="gmd-tournament-header"> <div class="gmd-match-league"> <img src="${esc(m.ll)}" alt="${esc(m.lg)}" class="gmd-comp_logo" loading="lazy"> <span class="text-ellipsis" data-attr="${esc(m.ls)}">${esc(m.lg)}</span> </div> <div class="gmd-elapsed-time"> <div class="gmd-elapsed-wrapper icon-haflt" style="${live}" data-fid="${m.id}"> <img class="gmd-elapsed" src="${ICON}/front/elapsed.svg" alt="Elapsed time" loading="lazy"> ${p} </div> </div> <div class="grid-match__date gmd-match-date"> <span>${esc(m.dt)}</span> </div> </div> <div class="gmd-content_match"> ${team(m, 'home')} <div class="grid-match__status gmd-mid_score text-center" data-fid="${m.id}"> ${scoreBox(m)} </div> ${team(m, 'away')} </div> ${fb ? `<div class="gmd-match__footer-football mobile-display">${footballFlag(m)}</div>` : ''}${st ? setsBoard(m) : ''} <div class="gmd-match-footer"> ${flag} ${streamer(m)} <div class="gmd-match-footer__odds">${m.acts && m.acts.length ? `<div class="x-acts">${m.acts.map(([h, l, k, ext]) => `<a class="x-act x-act-${k}" href="${esc(h)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(l)}</a>`).join('')}</div>` : '<div class="gmd-match__odds d-none flex-column grid-match__odds"></div>'}</div> </div> <div class="match-popup d-none" id="match-popup-${m.id}"> <div class="statics-popup"></div> <div class="incident-popup d-none"></div> </div> </div> </div>`;
}

export const cards = (ids, M) => ids.map((id) => M[id]).filter(Boolean).map(matchCard).join('');

// ---------- right column: standings ----------
export function asHead(img, name, open, icons) {
  return `<div class="as-dropdown-toggle__select__as-head">${img ? `<img src="${esc(img)}" alt="${esc(name)}">` : '<!---->'}<span>${esc(name)}</span>${open ? icons.chevUp : icons.chevDown}</div>`;
}

const FORM_KEY = { all: 'f', home: 'fh', away: 'fa' };
const dmy = (t) => { const d = new Date(t * 1000); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };

export function standingBody(st, tab, full, icons) {
  if (!st || !st.tables || !st.tables.length) return '<div class="as-standing-page__body"><div class="as-no-data"><h4>Chưa có dữ liệu</h4></div></div>';
  const tabs = ['Tất cả', 'Sân nhà', 'Sân khách'].map((n, i) => `<div class="as-nav-item${i === ['all', 'home', 'away'].indexOf(tab) ? ' active' : ''}" data-st-tab="${['all', 'home', 'away'][i]}"><span class="as-extra-item"></span> ${n}</div>`).join('');
  const head = `<div class="as-standing__table-row as-standing__table-row-head"><div class="as-standing__table-column as-text-center as-standing__table-column-stt as-column-head" type="button"> # <!----></div><div class="as-standing__table-column as-standing__table-column-team as-column-head" type="button"> Đội bóng <!----></div><div class="as-standing__table-column as-text-center as-c-total" type="button"> Trận <!----></div><div class="as-standing__table-column as-text-center as-c-w" type="button"> W <!----></div><div class="as-standing__table-column as-text-center as-c-d" type="button"> D <!----></div><div class="as-standing__table-column as-text-center as-c-l" type="button"> L <!----></div><div class="as-standing__table-column as-text-center as-c-g as-coulumn-show-full" type="button"> G <!----></div><div class="as-standing__table-column as-text-center as-c-hsbt as-coulumn-show-full" type="button"> HSBT <!----></div><div class="as-standing__table-column as-text-center as-c-point" type="button"> Điểm <!----></div><div class="as-standing__table-column as-column-performance as-text-center as-coulumn-show-full"> Phong độ ${icons.perf}</div><div class="as-standing__table-column as-scroll-item-active as-column-next as-text-center as-coulumn-show-full"> Tiếp </div></div>`;
  const tables = st.tables.map((tb) => {
    const rows = tb.rows.map((r) => ({ r, v: r[tab] })).filter((x) => x.v).sort((a, b) => a.v[0] - b.v[0]);
    const body = rows.map(({ r, v }) => {
      const [pos, total, w, d, l, gf, ga, gd, pts] = v;
      const promo = tab === 'all' && r.p && st.promos[r.p];
      const style = promo ? `background-color: ${promo[1]}; color: black; font-weight: 700;` : '';
      const form = (r[FORM_KEY[tab]] || []).map(([k, title, t]) => `<button class="as-standing-tag as-standing-tag__${k}" title="${esc(title)} ${dmy(t)}">${k}</button>`).join('');
      const nx = r.nx ? `<img src="/assets/img/ts/football/team/${r.nx[0]}.png" class="as-match__team-logo" title="${esc(r.nx[1])}" alt="${esc(r.nx[1])}">` : '';
      return `<div class="as-standing__table-row"><div class="as-standing__table-column as-standing__table-column-stt as-text-center as-stt-popup"><div class="as-stt" style="${style}">${pos}</div></div><div class="as-standing__table-column as-standing__table-column-team as-team-popup"><div class="as-match__team-group"><div class="as-match__team"><img src="${esc(r.logo || `/assets/img/ts/football/team/${r.t}.png`)}" class="as-match__team-logo" alt="${esc(r.n)}"><span class="as-standing__table-text">${esc(r.n)}</span></div><!----></div></div><div class="as-standing__table-column as-text-center">${total}</div><div class="as-standing__table-column as-text-center">${w}</div><div class="as-standing__table-column as-text-center">${d}</div><div class="as-standing__table-column as-text-center">${l}</div><div class="as-standing__table-column as-text-center as-coulumn-show-full">${gf}:${ga}</div><div class="as-standing__table-column as-text-center as-c-hsbt as-coulumn-show-full">${gd}</div><div class="as-standing__table-column as-text-center">${pts}</div><div class="as-standing__table-column as-text-center as-coulumn-show-full"><div class="as-standing-tag__list">${form}</div></div><div class="as-standing__table-column as-text-center as-coulumn-show-full">${nx}</div></div>`;
    }).join('');
    const g = st.tables.length > 1 && tb.g ? `<div class="as-standing__group-name">${esc(tb.g)}</div>` : '';
    return `${g}<div class="as-standing__table"><div class="as-standing__table-body">${head}${body}</div></div>`;
  }).join('');
  const used = new Set(st.tables.flatMap((t) => t.rows.map((r) => r.p)).filter(Boolean));
  const legend = tab === 'all' ? `<div class="as-promotion">${Object.entries(st.promos).filter(([id]) => used.has(id)).map(([, [n, c]]) => `<div class="as-promotion-item"><div class="as-promotion-circle" style="background: ${c};"></div> ${esc(n)}</div>`).join('')}</div>` : '';
  return `<div class="as-standing-page__body"><div class="as-parent-standing as-parent-standing-xoilac86"><div class="as-standing__top as-row-name"><div class="as-nav-tabs-btn as-nav-tabs-btn-xoilac86"><div class="as-nav-item active"><span class="as-extra-item"></span> Giải đấu</div></div></div><div class="as-standing__top"><div class="as-nav-tabs-btn as-nav-tabs-btn-xoilac86">${tabs}</div><div class="as-menu${full ? ' as-active' : ''}" data-st-menu>${icons.asmenu}</div></div><div class="as-standing as-scrolling as-scrolling__have-tab as-scrolling__result-popup${full ? ' as-show-full' : ''}">${tables}${legend}</div></div></div>`;
}

// ---------- right column: top players ----------
export const TOP_OPTS = [['value', 'Top cầu thủ được định giá'], ['transfer', 'Top cầu thủ chuyển nhượng'], ['salary', 'Top cầu thủ lương cao'], ['scorer', 'Top cầu thủ ghi nhiều bàn']];

const pimg = (id) => `/assets/img/ts/football/player/${id}.png`;
const timg = (id) => `/assets/img/ts/football/team/${id || 'default'}.png`;
const cimg = (id) => `/assets/img/ts/football/country/${id}.png`;

export function playerItem(p, i, kind, icons) {
  const tail = kind === 'transfer'
    ? `<div class="as-top-players-content-wrapper__body__list__item-transfer-value"><div class="as-transfer-info"><img src="${timg(p.from?.[0])}" alt="${esc(p.from?.[1])}">${icons.transfer}<img src="${timg(p.to?.[0])}" alt="${esc(p.to?.[1])}"></div><span>${esc(p.v)}</span></div>`
    : kind === 'scorer'
      ? `<div class="as-top-players-content-wrapper__body__list__item-score-value"><img src="${esc(p.cimg || cimg(p.cid))}" alt="${esc(p.cn)}"><div class="as-score-info">${icons.ball}<span>${p.g}</span>${icons.pen}<span>${p.pen}</span></div></div>`
      : `<div class="as-top-players-content-wrapper__body__list__item-price-value"><img src="${cimg(p.cid)}" alt="${esc(p.cn)}"><span>${esc(p.v)}</span></div>`;
  return `<div class="as-top-players-content-wrapper__body__list__item"><div class="as-top-players-content-wrapper__body__list__item-no"><span>${i + 1}</span></div><div class="as-top-players-content-wrapper__body__list__item-info"><img src="${esc(p.img || pimg(p.id))}" alt="${esc(p.name)}"><div class="as-top-players-content-wrapper__body__list__item-info--detail"><div class="as-top-players-content-wrapper__body__list__item-info--detail-name">${esc(p.sn)}</div><div class="as-top-players-content-wrapper__body__list__item-info--detail-team"><img src="${esc(p.tlogo || timg(p.tid))}" alt="${esc(p.tf)}"><span>${esc(p.tn)}</span></div></div></div>${tail}</div>`;
}
