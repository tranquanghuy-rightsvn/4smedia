// Static generator: writes /index.html and /assets/data/* from _src/data/*.json.
// Run: node _src/build.mjs
import fs from 'node:fs';
import { esc, cards, matchCard, asHead, standingBody, playerItem, TOP_OPTS } from '../assets/js/tpl.js';

const ROOT = new URL('../', import.meta.url).pathname;
const rd = (f) => JSON.parse(fs.readFileSync(ROOT + '_src/data/' + f, 'utf8'));
const MAN = rd('assets.json');
const I = rd('icons.json');
const L = (u) => (u && (MAN[u] || MAN[u.split('?')[0]])) || u;
const localize = (o) => JSON.parse(JSON.stringify(o), (k, v) => (typeof v === 'string' && /^https?:\/\//.test(v) ? L(v) : v));

const M = localize(rd('matches.json'));
const H = localize(rd('home.json'));
const S = localize(rd('standings.json'));
const P = localize(rd('players.json'));

const SPORTS = [['football', 'Bóng đá'], ['basketball', 'Bóng rổ'], ['tennis', 'Tennis'], ['badminton', 'Cầu lông'], ['volleyball', 'Bóng chuyền'], ['esports', 'Esports']];
const IMG = '/assets/static/images';
const BRAND = { logo: '/assets/brand/logo.png', name: '4S Media' };

// ---------- data files for the browser ----------
fs.mkdirSync(ROOT + 'assets/data/st', { recursive: true });
const fileList = (s) => {
  const l = M.lists[s];
  const seen = new Set(); const seq = [];
  for (const id of [...l.home, ...l.more1, ...l.all]) if (!seen.has(id)) { seen.add(id); seq.push(id); }
  return { ...l, seq };
};
const lists = Object.fromEntries(SPORTS.map(([s]) => [s, fileList(s)]));
fs.writeFileSync(ROOT + 'assets/data/matches.json', JSON.stringify({ m: M.m, lists }));
for (const [sid, st] of Object.entries(S.st)) fs.writeFileSync(ROOT + `assets/data/st/${sid}.json`, JSON.stringify(st));
fs.writeFileSync(ROOT + 'assets/data/players.json', JSON.stringify(P));
fs.writeFileSync(ROOT + 'assets/data/icons-players.json', JSON.stringify({ transfer: I.transfer, ball: I.ball, pen: I.pen }));
fs.writeFileSync(ROOT + 'assets/data/comps.json', JSON.stringify(S.comps.map(([sid, name, cid]) => [sid, name, `/assets/img/ts/football/competition/${cid}.png`])));

// ---------- header ----------
const NAV = [['lich-thi-dau', '/lich-thi-dau-bong-da/', 'Lịch Thi Đấu'], ['xem-lai', '/video/', 'Xem Lại'], ['highlight', '/xem-lai-bong-da/', 'Highlight'], ['nhan-dinh', '/nhan-dinh/', 'Nhận Định'], ['bxh', '/bang-xep-hang/', 'BXH'], ['ket-qua', '/ket-qua-bong-da/', 'Kết quả'], ['shop', '/shop/', 'Shop Thể Thao'], ['tuyen-dung', '/tuyen-dung/', 'Tuyển Dụng']];
const MNAV = [['/', 'trang-chu', 'Trang chủ', 1], ['/lich-thi-dau-bong-da', 'lich-thi-dau', 'Lịch thi đấu'], ['/xem-lai-bong-da', 'highlight', 'Highlight'], ['/video', 'highlight', 'Xem Lại'], ['/bang-xep-hang', 'bang-xep-hang', 'Bảng xếp hạng'], ['/ket-qua-bong-da', 'kqbd', 'KQBĐ'], ['/nhan-dinh', 'tin-tuc', 'Nhận định'], ['/livescore', 'livescore', 'Livescore'], ['/tin-tuc', 'tin-tuc', 'Tin tức'], ['/shop', 'lich-thi-dau', 'Shop thể thao'], ['/tuyen-dung', 'highlight', 'Tuyển Dụng']];

const sportTabs = (mb) => `<div class="sports-bars sports-bars-main-menu${mb ? ' sports-bars-mb' : ''}"> <ul class="nav nav-tabs hide-blur" role="tablist"> ${SPORTS.map(([s, n], i) => `<li class="nav-item" role="presentation"> <button class="${s}-tab nav-link${i ? '' : ' active'}" id="${s}-tab" data-toggle="tab" data-target="#${s}" type="button" role="tab" aria-controls="${s}" aria-selected="true"> <img src="${IMG}/sport-icons/${s}.svg" alt="sport icon" width="auto" height="17"> <span>${n}</span> </button> <span class="sport-playing${H.sportsLive[s] ? ' is-sport-playing' : ''}">Live</span> </li>`).join(' ')} </ul> </div>`;

const ad = (slot, src, alt, href = '/shop/') => `<div class="mb-1 block-int" data-ad-slot="${slot}" data-ad-class="img-fluid"><a href="${href}"><img class="img-fluid" src="${src}" alt="${alt}" style="max-width: 100%; height: auto; display: block;"></a></div>`;

const header = `<header id="header" class="as-hide-popup-chat"> <div class="section-menu"> <div class="container"> <div class="top-bar"> <h1>4S Media - Xem trực tiếp bóng đá hôm nay HD, link nhanh 4S Media</h1> <ul id="menu-main-menu" class="top-bar-navbar-nav">${NAV.map(([c, h, n]) => `<li class="nav-item menu-item menu-${c}"><a class="nav-link" href="${h}">${n}</a></li>`).join('\n')}</ul> </div> <div class="d-block d-lg-none nav-mobile as-hide-popup-chat"> <nav class="navbar navbar-dark"> <div class=""> <button class="navbar-toggler" type="button" data-toggle="collapse" data-target="#navbarNavMobile" aria-controls="navbarNavMobile" aria-expanded="false" aria-label="Toggle navigation"> ${I.burger} </button> <a class="navbar-brand" href="/"> <img src="${BRAND.logo}" alt="logo" class="logo" style="max-width:157px;"> </a> <a class="d-block d-lg-none btn-8x-1" href="https://zalo.me/" rel="nofollow" target="_blank"> Đặt livestream </a> <div class="collapse navbar-collapse" id="navbarNavMobile"> <ul class="navbar-nav"> ${MNAV.map(([h, ic, n, act]) => `<li class="nav-item${act ? ' active' : ''}"> <a class="nav-link${act ? ' item-home' : ''}" href="${h}"> <img src="${IMG}/${ic}.svg" alt="${n}"> ${n} </a> </li>`).join(' ')} </ul> </div> </div> </nav> </div> </div> <div class="container pl-3"> <div class="d-none d-lg-block text-center"></div> </div> <div class="d-block d-lg-none text-center block-catfish"></div> <nav class="navbar navbar-expand-md main-menu d-none d-lg-flex"> <div class="container"> <div class="logo-sticky logo-container"> <a class="navbar-brand main-nav__brand" href="/" title="${BRAND.name}"> <img src="${BRAND.logo}" alt="logo" class="logo" width="240" height="50"> </a> </div> <button class="navbar-toggler" type="button" data-toggle="collapse" data-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation"> ${I.burger2} </button> <div class="collapse navbar-collapse" id="navbarSupportedContent"> ${sportTabs(false)} <div class="menu-top-nc ml-3"> <a class="menu-top-item" href="/shop/"> shop thể thao </a> <a class="btn-8x-1" href="https://zalo.me/" rel="nofollow" target="_blank"> Đặt livestream </a> </div> </div> </div> </nav> </div> <div class="container mt-2 d-none d-lg-block ads-item" id="banner-left-right"> <div class="row"> <div class="col-6 pr-1"> </div> <div class="col-6 pl-1"> </div> </div> <div class="row"> <div class="col-12"> ${ad('ads-float-header-fullwidth', '/assets/img/ads/ad-shop-wide.png', 'Shop thể thao 4S')} ${ad('ads-float-header-fullwidth', '/assets/img/ads/ad-kit-wide.png', 'Đồng phục đội bóng')} </div> </div> </div> <div class="container d-block d-lg-none ads-header-mobile"> ${ad('ads-header-mobile', '/assets/img/ads/ad-shop-mb.png', 'Shop thể thao 4S')} ${ad('ads-header-mobile', '/assets/img/ads/ad-kit-mb.png', 'Đồng phục đội bóng')} ${sportTabs(true)} </div> </header>`;

// ---------- slider ----------
const slider = `<div class="section-match-horizontals"> <div class="container"> <div class="match-horizontals-wrapper"> <div class="match-horizontals"> ${H.slider.map((s) => `<a href="${esc(s.href)}" class="match-horizontals-item${s.hot ? ' match-horizontals-item-hot' : ''}" id="horizontal-item-${s.id}"> <div class="h-time">${esc(s.time)}</div> <div class="team-group"> ${s.t.map(([n, l]) => `<div class="h-team"> <div class="team-logo-group team-logo-group-home-logo"><img src="${esc(l)}" class="lazy team-logo-0"></div> <div class="h-team-name">${esc(n)}</div> </div>`).join(' ')} </div> </a>`).join(' ')} </div> <div class="horiMatchControls"> <button id="prevHoriMatchBtn" disabled=""> ${I.arrow} </button> <button id="nextHoriMatchBtn"> ${I.arrow} </button> </div> </div> </div> </div>`;

// ---------- left column ----------
const filterRow = (s, i) => {
  const c = H.counts[s];
  return `<div class="filter-row${i ? '' : ' active'}" id="filter-${s}"> <ul class="list-filter"> <li class="live_indicator-bg"> <a href="#" class="now" data-filter="now"> <img src="${IMG}/front/live-indicator.svg" alt="Live"> <span class="num">${c.now}</span> </a> </li> <li> <a href="#" class="hot" data-filter="hot"> <img src="${IMG}/front/fire.svg" alt="Fire"> <span class="pc">Trận Hot</span> <span class="sp">Hot</span> <span class="num">${c.hot}</span> </a> </li> <li> <a href="#" class="commentator" data-filter="commentator"> <img src="${IMG}/front/mic.svg" alt="Microphone"> <span class="pc">BLV 4S Media</span> <span class="sp">BLV 4S</span> <span class="num">${c.commentator}</span> </a> </li> <li> <a href="#" class="today" data-filter="today"> <img src="${IMG}/front/calendar.svg" alt="Calendar"> Hôm nay <span class="num">${c.today}</span></a> </li> <li> <a href="#" class="tomorrow" data-filter="tomorrow"> <img src="${IMG}/front/calendar.svg" alt="Calendar"> Ngày mai <span class="num">${c.tomorrow}</span> </a> </li> <li><a href="#" class="active all" data-filter="all"> <img src="${IMG}/front/all.svg" alt="Calendar"> Tất cả <span class="num">${c.all}</span></a> </li> </ul> </div>`;
};
const left = `<div class="home-live-left"> <div class="page_bars-left"> ${SPORTS.map(([s], i) => filterRow(s, i)).join(' ')} </div> <div class="home-league"> <div class="title_box mb-3"> <h4> <a href="/danh-sach-giai-dau">GIẢI ĐẤU CHÍNH</a> </h4> </div> <div id="home-league-list" class="league-list"> ${H.homeLeagues.map(([h, t, img, n]) => `<a href="${esc(h)}" class="league-item" title="${esc(t)}"> <img src="${esc(img)}" alt="${esc(t)}" loading="lazy" onerror="this.onerror=null;this.src='/assets/img/ts/football/competition/default-league.png'"> <span class="league-name">${esc(n)}</span> </a>`).join(' ')} </div> </div> </div>`;

// ---------- center ----------
const ESPORT_DD = [['lol', 'LOL', 1], ['dota2', 'DOTA2', 0], ['csgo', 'CSGO', 1]];
const opt = (s, real, [id, name, img, n]) => `<div class="custom-dropdown-option" data-sport="${s}" data-sport-real="${real}" data-value="${id}"> <div class="league-name"> <img src="${esc(img)}" alt="${esc(name)}" loading="lazy"> <span>${esc(name)}</span> </div> <span class="count"> <span class="count-num">${n}</span> </span> </div>`;
const topRow = (s, i) => {
  const lg = H.leagues[s];
  const all = lg.dd[0];
  const list = s === 'esports'
    ? ESPORT_DD.map(([v, n, c]) => `<div class="custom-dropdown-option" data-sport="esports-sport" data-value="${v}"> <div class="league-name"> <span>${n}</span> </div> <span class="count"> <span class="count-num">${c}</span> </span> </div>`).join(' ')
    : lg.dd.length ? `<div class="custom-dropdown-option active" data-sport="${s}" data-value="all"> <div class="league-name"> <img src="${IMG}/league.svg" alt="league" loading="lazy"> <span>Tất cả giải đấu</span> </div> <span class="count"> <span class="count-num-all">${all[3]}</span> </span> </div> ${lg.dd.slice(1).map((d) => opt(s, lg.real, d)).join(' ')}` : '';
  return `<div class="filter-row${i ? '' : ' active'}" id="filter-top-${s}"> <div class="home-filter-dropdown"> <div class="home-filter-hot-leagues"> ${lg.chips.map((c) => opt(s, s === 'esports' ? c[2].split('/')[4] : lg.real, c)).join(' ')} </div> <div class="matches__filter--leagues" id="matches__filter--leagues-${s}"> <div class="sl-leagues"> <div class="custom-dropdown-trigger" data-sport="${s}"> <img src="${IMG}/league.svg" alt="league" loading="lazy"> <span>Tất cả giải đấu</span> </div> <div class="custom-dropdown-content custom-dropdown-content"> <div class="custom-dropdown-head"> <span>Chọn giải đấu</span> ${I.ddclose.replace('data-sport="football"', `data-sport="${s}"`)} </div> <div class="custom-dropdown-list"> ${list} </div> </div> </div> </div> <label class="btn-livescore"> ${I.livescore} <span class="pc">Livescore</span> <span class="sp">Livescore</span> </label> </div> </div>`;
};
const MORE = new Set(['football', 'basketball', 'tennis', 'badminton']);
const ESPORT_TITLE = (k) => `<div class="sport-league-title"> <img src="/assets/static/images/home/icon-${k}.png"> <span> <span class="sport-name">${k}</span> </span> </div>`;
function paneCards(s) {
  const ids = lists[s].home;
  if (s === 'esports') {
    const out = []; let cur = null;
    for (const id of ids) { const sp = M.m[id].sp; if (sp !== cur) { cur = sp; out.push(ESPORT_TITLE(sp)); } out.push(cards([id], M.m)); }
    return out.join(' ');
  }
  const parts = ids.map((id) => cards([id], M.m));
  if (parts.length > 9) parts.splice(9, 0, `<div id="match-child-1" class="grid-matches__item col-lg-6 col-sm-6 d-flex d-lg-none ads-item">${ad('ads-a5-mb', '/assets/img/ads/ad-shop-mb.png', 'Shop thể thao 4S')}</div>`);
  if (s === 'football') parts.push('<div class="grid-matches__scroll-sentinel" aria-hidden="true" style="height:1px;width:100%;"></div>');
  return parts.join(' ');
}
const pane = (s, i) => `<div class="tab-pane fade${i ? '' : ' show active'}" id="${s}" role="tabpanel" aria-labelledby="${s}-tab"> <div class="grid-matches_wrapper"> <div class="grid-matches" id="grid-matches" aria-live="polite"> ${paneCards(s)} </div> </div> ${MORE.has(s) ? `<div class="clearfix mb-2 mt-4"> <a href="#" class="btn btn-loadmore btn-loadmore-${s}" data-sport="${s}" data-number="20" data-page="1"> Xem thêm <i class="fa fa-refresh" aria-hidden="true"></i> </a> </div>` : ''} </div>`;
const center = `<div class="home-live-center"> <div class="main-page"> <div class="page_bars-top"> ${SPORTS.map(([s], i) => topRow(s, i)).join(' ')} </div> <div class="panel"> <div class="panel__body"> <div class="tab-content"> ${SPORTS.map(([s], i) => pane(s, i)).join(' ')} <div class="tab-pane fade" id="livescore" role="tabpanel" aria-labelledby="livescore-tab"> </div> </div> ${I.sprite} </div> </div> </div> </div>`;

// ---------- right ----------
const EPL = S.comps[0];
const right = `<div class="home-live-right"> <div class="features-app"><div class="api-sport api-sport-xoilac86"><div class="as-features-layout as-features-layout-xoilac86"><div class="as-features-layout__component as-features-layout__component-Standing"><div class="as-standing-page as-standing-page-xoilac86" data-sid="${EPL[0]}"><div class="as-standing-page__header"><span class="as-standing-page__header--title">Bảng xếp hạng</span><div class="as-standing-page__header--season"><div class="as-dropdown-toggle" data-dd="league"><div class="as-dropdown-toggle__select">${asHead(`/assets/img/ts/football/competition/${EPL[2]}.png`, EPL[1], false, I)}<!----></div></div></div></div>${standingBody(S.st[EPL[0]], 'all', false, I)}</div></div><div class="as-features-layout__component as-features-layout__component-TopPlayers"><div class="as-top-players-page as-top-players-page-xoilac86"><div class="as-top-players-page__header"><span class="as-top-players-page__header--title">TOP cầu thủ</span></div><div class="as-top-players-page__body"><div class="as-top-players-page__body__header"><div class="as-dropdown-toggle" data-dd="top"><div class="as-dropdown-toggle__select">${asHead(null, TOP_OPTS[0][1], false, I)}<!----></div></div></div><div class="as-top-players-page__body__content"><div class="as-top-players-page__body__content-title"><span>${TOP_OPTS[0][1]}</span></div><div class="as-top-players-content-wrapper__body__list">${P.value.map((p, i) => playerItem(p, i, 'value', I)).join('')}</div></div></div></div></div></div></div></div> </div>`;

// ---------- below ----------
const titleArrow = (h, txt) => `<a href="${h}" class="view-move-highlight"> Xem tất cả ${I.arrow} </a>`;
const highlights = `<section class="highlights_box row"> <div class="col-md-12"> <div class="title_box mb-3"> <h4>Video Highlight</h4> ${titleArrow('/xem-lai-bong-da/')} </div> <div class="panel highlights_box-panel"> <div class="panel__body"> <div class="row highlights_box-items"> ${H.highlights.map((h) => { const href = h.href.replace(/^https?:\/\/[^/]+/, ''); return `<div class="col-lg-3 link highlights_box-item"> <div class="post-item-video"> <div class="post-item-image" style="background-image: url(${esc(h.img)});background-repeat: no-repeat;background-position: center;background-size: cover;"> <a href="${esc(href)}"> <img src="${esc(h.img)}" class="img-responsive img-post lazy" alt="${esc(h.title)} | Xem lại trận đấu" style="opacity: 0;visibility: hidden;"> <div class="overlay"></div> </a> </div> <div class="caption"> <a href="${esc(href)}"> <span class="title_name">${esc(h.title)}</span> ${I.play} </a> </div> </div> </div>`; }).join(' ')} </div> </div> </div> </div> </section>`;

const NEWS = [
  ['/tin-tuc/lich-livestream-giai-s7-doanh-nghiep-da-nang/', 'Lịch livestream vòng bảng giải S7 Doanh nghiệp Đà Nẵng tuần này', '/assets/brand/hero-s7-dem.webp'],
  ['/tin-tuc/kinh-nghiem-to-chuc-giai-bong-da-phong-trao/', 'Kinh nghiệm tổ chức giải bóng đá phong trào: từ lập lịch đến trao giải', '/assets/brand/v2-stadium.webp'],
  ['/tin-tuc/chon-giay-da-bong-san-co-nhan-tao/', 'Chọn giày đá bóng sân cỏ nhân tạo: 5 điều cần biết trước khi mua', '/assets/brand/banner-shop.svg'],
  ['/tin-tuc/pickleball-tai-da-nang-mua-giai-moi/', 'Pickleball tại Đà Nẵng bước vào mùa giải mới với nhiều giải phong trào', '/assets/brand/banner-pickleball.svg'],
];
const news = `<section class="xltv-news_box mt-4"> <div class="xltv-title_box mb-3"> <h4>Tin thể thao mới nhất</h4> ${titleArrow('/tin-tuc/')} </div> <div class="panel mb-0"> <div class="panel__body"> <div class="row news_box-items"> ${NEWS.map(([h, t, img]) => `<div class="col-lg-3 news_box-item"> <div class="home-news__main"> <a class="d-block" href="${h}"> <img width="300" height="169" src="${img}" class="img-fluid rounded wp-post-image" alt="${esc(t)}" loading="lazy" style="aspect-ratio:16/9;object-fit:cover;width:100%"> </a> <div class="home-news__info"> <h3 class="home-news__title" style="font-size: 16px; line-height: 1.4;"> <a href="${h}" class="text-dark font-weight-bold"> ${esc(t)} </a> </h3> </div> </div> </div>`).join(' ')} </div> </div> </div> </section>`;

// SEO content (structure mirrors the reference: TOC + H2/H3 sections)
const SEO = [
  [2, '4S Media – Nền tảng xem trực tiếp bóng đá và thể thao hôm nay', ['<b>4S Media</b><span style="font-weight: 400;"> là kênh tổng hợp lịch thi đấu, tỉ số trực tiếp, bảng xếp hạng và highlight cho bóng đá, tennis, bóng chuyền, bóng rổ, cầu lông và esports. Mọi thông tin được sắp xếp trên một trang để người xem theo dõi nhanh, rõ ràng trên cả máy tính lẫn điện thoại.</span>']],
  [2, '4S Media là gì?', ['<b>4S Media</b><span style="font-weight: 400;"> là đơn vị truyền thông thể thao chuyên livestream, chụp ảnh, dựng highlight và vận hành giải đấu phong trào. Trang chủ là nơi khán giả, cầu thủ và ban tổ chức cùng theo dõi dữ liệu trận đấu theo thời gian thực.</span>', '<span style="font-weight: 400;">Các nội dung chính gồm:</span>', '<ul><li style="font-weight: 400;"><b>Xem trực tiếp</b><span style="font-weight: 400;"> các trận đấu kèm thông tin trận.</span></li><li style="font-weight: 400;"><span style="font-weight: 400;">Lịch thi đấu hôm nay và những ngày tới.</span></li><li style="font-weight: 400;"><span style="font-weight: 400;">Kết quả, tỉ số các trận đã diễn ra.</span></li><li style="font-weight: 400;"><span style="font-weight: 400;">Livescore cập nhật diễn biến theo thời gian thực.</span></li><li style="font-weight: 400;"><span style="font-weight: 400;">Highlight các trận cầu đáng chú ý.</span></li><li style="font-weight: 400;"><b>Bảng xếp hạng</b><span style="font-weight: 400;"> các giải đấu lớn nhỏ.</span></li><li style="font-weight: 400;"><span style="font-weight: 400;">Tin tức thể thao trong nước và quốc tế.</span></li></ul>']],
  [2, '4S Media cung cấp những nội dung nào?', ['<span style="font-weight: 400;">Ngoài phần xem trực tiếp, trang còn tổng hợp dữ liệu giải đấu để người xem không phải tìm ở nhiều nơi.</span>']],
  [3, 'Trực tiếp thể thao hôm nay', ['<span style="font-weight: 400;">Danh sách trận đang diễn ra được đưa lên đầu, kèm phút thi đấu, tỉ số và bình luận viên. Bạn chỉ cần chọn môn thể thao rồi bấm vào trận muốn xem.</span>']],
  [3, 'Lịch thi đấu', ['<span style="font-weight: 400;">Lịch thi đấu được lọc theo hôm nay, ngày mai và theo từng giải. Mỗi trận hiển thị giờ bóng lăn, đội thi đấu và giải đấu tương ứng.</span>']],
  [3, 'Kết quả và tỉ số', ['<span style="font-weight: 400;">Sau mỗi trận, kết quả được cập nhật cùng tỉ số hiệp một, số phạt góc và thẻ vàng để bạn nắm nhanh diễn biến.</span>']],
  [3, 'Livescore', ['<b>Livescore</b><span style="font-weight: 400;"> dành cho người không thể theo dõi trọn trận đấu: tỉ số, thời gian và các chỉ số chính đều được làm mới liên tục.</span>']],
  [3, 'Tin tức thể thao', ['<span style="font-weight: 400;">Tin tức về đội bóng, cầu thủ, lịch livestream và các giải phong trào do 4S Media đồng hành được đăng mỗi ngày.</span>']],
  [2, '4S Media đang cập nhật những giải đấu nào?', ['<span style="font-weight: 400;">Trang theo dõi nhiều giải từ cấp câu lạc bộ đến đội tuyển quốc gia, cùng các giải phong trào tại địa phương.</span>']],
  [3, 'Premier League', ['<span style="font-weight: 400;">Ngoại hạng Anh với nhịp độ cao và nhiều đội bóng lớn như Manchester City, Liverpool, Arsenal hay Chelsea.</span>']],
  [3, 'Champions League', ['<span style="font-weight: 400;">Đấu trường cấp câu lạc bộ hấp dẫn nhất châu Âu, được cập nhật lịch và kết quả qua từng vòng đấu.</span>']],
  [3, 'La Liga', ['<span style="font-weight: 400;">Giải đấu nổi bật về kỹ thuật với Real Madrid, Barcelona và Atletico Madrid.</span>']],
  [3, 'Serie A', ['<span style="font-weight: 400;">Giải hàng đầu Italia với Juventus, Inter Milan, AC Milan và Napoli.</span>']],
  [3, 'Bundesliga', ['<span style="font-weight: 400;">Bayern Munich, Borussia Dortmund và Bayer Leverkusen cùng lịch thi đấu, kết quả và bảng xếp hạng cập nhật sau mỗi vòng.</span>']],
  [3, 'Ligue 1', ['<span style="font-weight: 400;">Theo dõi PSG, Marseille, Monaco và Lyon với tỉ số trực tiếp và thông tin trước trận.</span>']],
  [3, 'V-League và các giải đấu trong nước', ['<span style="font-weight: 400;">V-League, Hạng Nhất, Cúp Quốc gia cùng các giải U trẻ được cập nhật lịch, kết quả và bảng xếp hạng đầy đủ.</span>']],
  [3, 'Giải phong trào và giải doanh nghiệp', ['<span style="font-weight: 400;">Các giải sân 7, giải doanh nghiệp, pickleball và tennis phong trào do 4S Media livestream đều có lịch, kết quả và bảng xếp hạng riêng.</span>']],
  [2, 'Hướng dẫn xem trên 4S Media', ['<span style="font-weight: 400;">Chọn môn thể thao ở thanh trên cùng, lọc theo trận đang diễn ra, trận hot hoặc theo ngày, rồi bấm vào trận để xem trực tiếp.</span>']],
  [2, '4S Media có gì nổi bật?', ['<span style="font-weight: 400;">Giao diện gọn, tải nhanh và tập trung vào thông tin người xem cần nhất trong ngày thi đấu.</span>']],
  [3, 'Tìm trận đấu nhanh', ['<span style="font-weight: 400;">Bộ lọc LIVE, Trận Hot, Hôm nay, Ngày mai và theo giải đấu giúp tìm đúng trận chỉ với một lần chạm.</span>']],
  [3, 'Hỗ trợ nhiều thiết bị', ['<span style="font-weight: 400;">Xem tốt trên điện thoại, máy tính bảng và máy tính, không cần cài thêm ứng dụng.</span>']],
  [3, 'Cập nhật thông tin trận đấu', ['<span style="font-weight: 400;">Tỉ số, phút thi đấu, phạt góc và thẻ phạt được làm mới liên tục trong suốt trận.</span>']],
  [3, 'Theo dõi nhiều giải đấu', ['<span style="font-weight: 400;">Từ giải chuyên nghiệp châu Âu đến giải phong trào địa phương, tất cả nằm trên cùng một trang.</span>']],
  [2, 'Một số lưu ý khi xem thể thao trực tuyến', ['<span style="font-weight: 400;">Dùng kết nối mạng ổn định, cập nhật trình duyệt và tải lại trang nếu luồng phát bị gián đoạn.</span>']],
  [2, 'Câu hỏi thường gặp về 4S Media', ['<span style="font-weight: 400;">Một số câu hỏi người xem thường gửi về cho đội ngũ 4S Media.</span>']],
  [3, '4S Media là gì?', ['<span style="font-weight: 400;">Đơn vị truyền thông thể thao chuyên livestream, chụp ảnh, dựng highlight và vận hành giải đấu.</span>']],
  [3, '4S Media có thu phí xem không?', ['<span style="font-weight: 400;">Không. Toàn bộ lịch thi đấu, kết quả và livestream trên website đều miễn phí.</span>']],
  [3, '4S Media có cập nhật tỉ số không?', ['<span style="font-weight: 400;">Có. Tỉ số và diễn biến chính được cập nhật trực tiếp trên từng thẻ trận đấu.</span>']],
  [3, 'Có lịch thi đấu hôm nay không?', ['<span style="font-weight: 400;">Có. Chọn bộ lọc Hôm nay hoặc mở mục Lịch thi đấu trên thanh menu.</span>']],
  [3, 'Có thể xem trên điện thoại không?', ['<span style="font-weight: 400;">Có. Website hiển thị tối ưu trên điện thoại với thanh điều hướng ở cuối màn hình.</span>']],
  [3, 'Làm gì khi luồng phát không hoạt động?', ['<span style="font-weight: 400;">Tải lại trang hoặc liên hệ 4S Media qua Zalo để được hỗ trợ nhanh nhất.</span>']],
  [2, 'Kết luận', ['<b>4S Media</b><span style="font-weight: 400;"> giúp bạn theo dõi thể thao trực tuyến, tra cứu lịch thi đấu, kết quả, livescore, highlight và bảng xếp hạng ở cùng một nơi.</span>']],
];
const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
const tocItems = (() => {
  let out = ''; let open = false;
  for (const [lv, t] of SEO) {
    const li = `<li><a href="#${slug(t)}">${esc(t)}</a>`;
    if (lv === 2) { if (open) { out += '</ul></li>'; open = false; } out += li; const next = SEO[SEO.findIndex((x) => x[1] === t) + 1]; if (next && next[0] === 3) { out += '<ul>'; open = true; } else out += '</li>'; } else out += li + '</li>';
  }
  return out + (open ? '</ul></li>' : '');
})();
const desc = `<section class="section__desc mb-4 as-hide-popup-chat"> <div class="title_box mb-3"> <span>Lời <strong>giới thiệu</strong></span> </div> <div class="row"> <div class="toc-fixed col-lg-4 col-12 pr-0"><div id="toc_container" class="no_bullets"><p class="toc_title">Nội dung chính <span class="toc_toggle">[<a href="#">hide</a>]</span></p><ul class="toc_list">${tocItems}</ul></div></div> <div class="col-lg-8 col-12 pl-0"> <div class="content"> ${SEO.map(([lv, t, ps]) => `<h${lv}><span id="${slug(t)}"><b>${esc(t)}</b></span></h${lv}> ${ps.map((p) => (p.startsWith('<ul') ? p : `<p>${p}</p>`)).join(' ')}`).join('\n')} </div> </div> </div> </section>`;

const SOCIAL = ['messages', 'facebook', 'twitter', 'behance', 'flickr', 'scoop', 'tumblr', 'okru', 'issuu', 'instagram'];
const footer = `<footer class="page-footer font-small unique-color-dark pt-4 as-hide-popup-chat"> <div class="container"> <div class="text-center">4S Media phát sóng trực tiếp các trận bóng đá, tennis, bóng chuyền và giải phong trào trên khắp cả nước. Chúng tôi cung cấp livestream nhiều góc máy, đồ họa tỉ số trực tiếp, chụp ảnh và dựng highlight cho ban tổ chức, đồng thời cập nhật lịch thi đấu, kết quả, bảng xếp hạng nhanh và chính xác cho người hâm mộ. Từ các giải chuyên nghiệp hàng đầu châu Âu đến giải sân 7 doanh nghiệp, pickleball và tennis phong trào, mọi trận đấu đều được ghi lại trọn vẹn để cầu thủ, ban tổ chức và nhà tài trợ có thể xem lại bất cứ lúc nào.</div> <div class="text-center"> <a class="logo mt-3 mb-3 d-block" href="/"><img src="${BRAND.logo}" alt="4S Media logo" width="150"></a> <ul id="menu-footer" class="navbar mb-0 p-0 d-flex justify-content-center"><li class="nav-item menu-item menu-ve-chung-toi"><a class="nav-link" href="/ve-chung-toi/">Về Chúng Tôi</a></li>
<li class="nav-item menu-item menu-chinh-sach-bao-mat"><a class="nav-link" href="/chinh-sach/">Chính Sách Bảo Mật</a></li>
<li class="nav-item menu-item menu-dieu-khoan"><a class="nav-link" href="/dieu-khoan/">Điều Khoản</a></li>
<li class="nav-item menu-item menu-cau-hoi-thuong-gap"><a class="nav-link" href="/cau-hoi-thuong-gap/">Câu Hỏi Thường Gặp</a></li>
<li class="nav-item menu-item menu-lien-he"><a class="nav-link" href="/lien-he/">Liên Hệ</a></li>
<li class="nav-item menu-item menu-tuyen-dung"><a class="nav-link" href="/tuyen-dung/">Tuyển Dụng</a></li>
</ul> <p class="text-gray mb-0">Địa chỉ: Đà Nẵng, Việt Nam</p> <p>Hotline/Zalo đặt livestream: 0900 000 000</p> <p>Email: lienhe@4smedia.vn</p> <p>Thời gian hoạt động: 24h từ Thứ 2 - Chủ Nhật (Bao gồm cả ngày nghỉ lễ)</p> <div class="sosial_footer mb-2"> ${SOCIAL.map((s) => `<a href="#" rel="nofollow"> <img src="${IMG}/social/icon-${s}.svg" class="lazy" width="25px" height="25px" alt="${s}"> </a>`).join(' ')} </div> </div> <div class="footer-coop text-center mt-1 mb-1"></div> </div> <div class="container"><p class="mt-3 text-light ps-3 d-block text-center">Lưu ý: 4S Media chỉ cung cấp thông tin và hình ảnh thể thao, không liên quan đến cá cược dưới mọi hình thức. Nội dung livestream thuộc về ban tổ chức các giải đấu. Hình ảnh, video và dữ liệu trận đấu chỉ được sử dụng cho mục đích thông tin, quảng bá giải đấu và lưu trữ cho các đội bóng. Mọi yêu cầu gỡ bỏ hoặc chỉnh sửa nội dung, vui lòng liên hệ 4S Media qua email hoặc Zalo để được xử lý trong thời gian sớm nhất.</p></div> <div class="footer-copyright text-center py-3">Copyright © 2026 4S Media. All rights reserved </div> </footer>`;

const bottom = `<a href="#" class="scrollTo show as-hide-popup-chat">${I.up}</a> <div class="ads-item"> <div id="wap_bottombanner" class="as-hide-popup-chat"> <div id="wap_bottombanner_content"> <span class="banner_ads-bdn-button"> <span class="cbb" aria-hidden="true"> ${I.catclose} </span> </span> <span class="banner_ads-bdn-cofr" style="padding: 5px 15px;width: 100%; height: 100%; position: absolute; color: rgb(4, 196, 255); cursor: pointer; font-size: 10px; font-weight: bold; z-index: 9999; background-color: rgb(255, 255, 255); text-align: center; display: none;"> <span style="display:block;width:100%;text-align:center; color:Black;">Bạn Muốn Tắt Quảng Cáo</span> <span class="d-flex" style="gap: 10px"> <button data-ad-yes style="background-color:rgb(66,133,245);color: white;width: 100%;height: 25px;border-radius: 2px;border-style: none;margin: 0px auto;max-width: 200px;cursor: pointer;">Có</button> <button data-ad-no style="background-color:rgb(66,133,245);color: white;width: 100%;height: 25px;border-radius: 2px;border-style: none;margin: 0px auto;max-width: 200px;cursor: pointer;">Không</button> </span> </span> ${ad('ads-catfis-mb', '/assets/img/ads/ad-catfish.png', 'Dụng cụ thể thao')} </div> <div class="d-block d-lg-none menu_bottom justify-content-between original cloned" id="div_footer1"> <ul class="d-flex"> <li><a title="Trực tiếp" href="/#f-live" class="trigger-football-live">Trực tiếp</a></li> <li><a title="Nhận định" href="/nhan-dinh/">Nhận định</a></li> <li><a title="Livescore" href="/livescore/">Livescore</a></li> <li><a title="Shop thể thao" href="/shop/">Shop</a></li> <li><a title="Kết quả bóng đá" href="/ket-qua-bong-da/">Kết quả</a></li> </ul> </div> </div> </div>`;

const TITLE = '4S Media - Xem Trực Tiếp Bóng Đá, Thể Thao Hôm Nay HD';
const DESC = '4S Media - Kênh xem trực tiếp bóng đá và thể thao HD, cập nhật lịch thi đấu, tỉ số trực tiếp, bảng xếp hạng, kết quả và highlight nhanh, chính xác.';
const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${DESC}">
<meta property="og:locale" content="vi_VN"><meta property="og:type" content="website"><meta property="og:title" content="${TITLE}"><meta property="og:description" content="${DESC}"><meta property="og:site_name" content="4S Media"><meta property="og:image" content="/assets/brand/4smedia-logo.png">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/assets/brand/4s-mark.png">
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body class="home page-template-default page page-id-2 app-data index-data singular-data page-data page-2-data page-trang-chu-data front-page-data">
<div id="app">
${header}
${slider}
<div class="container main pt-0"> <div class="content_page" role="document"> <section id="matches" class="matches-section matches"> <div class="events_box row-grid as-hide-popup-chat"> ${left} ${center} ${right} </div> </section> <div class="home-middle-row"> <div class="home-middle-row-left"> </div> </div> ${highlights} ${news} ${desc} </div> </div>
${footer}
${bottom}
</div>
<script type="module" src="/assets/js/main.js"></script>
</body>
</html>
`;
fs.writeFileSync(ROOT + 'index.html', html);
console.log('index.html', html.length, 'bytes');
