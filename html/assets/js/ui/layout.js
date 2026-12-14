// Site shell in the xoilac layout: top bar + nav, logo row with sport tabs, sports-gear banners,
// page body, footer, scroll-to-top and the mobile bottom bar. Shared by every page.
import { esc } from '../html.js';
import { I } from './icons.js';

export const BRAND = { name: '4S Media', logo: '/assets/brand/logo.png', logoText: '/assets/brand/logo-text.png', mark: '/assets/brand/4s-mark.png', tag: 'Trọn vẹn từng khoảnh khắc' };
export const IMG = '/assets/static/images';
export const ZALO = 'https://zalo.me/0935111552';

// Our four sports, keyed the xoilac way (tab ids / pane ids) with the store slug alongside.
export const SPORTS = [
  { key: 'football', slug: 'bong-da', name: 'Bóng đá', icon: 'football' },
  { key: 'pickleball', slug: 'pickleball', name: 'Pickleball', icon: 'badminton' },
  { key: 'tennis', slug: 'tennis', name: 'Tennis', icon: 'tennis' },
  { key: 'volleyball', slug: 'bong-chuyen', name: 'Bóng chuyền', icon: 'volleyball' },
];
export const sportBySlug = s => SPORTS.find(x => x.slug === s);

// Main menu (requirement.md): Trang chủ · Giải đấu ▾ (Lịch thi đấu, Highlight, BXH) · Tin tức · Tuyển dụng · Shop · Liên hệ.
export const NAV = [
  ['trang-chu', '/', 'Trang Chủ'],
  ['giai-dau', '/giai-dau', 'Giải Đấu', [['/lich-thi-dau', 'Lịch Thi Đấu'], ['/highlight', 'Highlight'], ['/bang-xep-hang', 'Bảng Xếp Hạng']]],
  ['tin-tuc', '/tin-tuc', 'Tin Tức'], ['tuyen-dung', '/tuyen-dung', 'Tuyển Dụng'], ['shop', '/shop', 'Shop Thể Thao'],
  ['lien-he', '/truyen-thong', 'Liên Hệ Truyền Thông'],
];
const MNAV = [
  ['/', 'trang-chu', 'Trang chủ'], ['/giai-dau', 'livescore', 'Giải đấu'],
  ['/lich-thi-dau', 'lich-thi-dau', 'Lịch thi đấu', 1], ['/highlight', 'highlight', 'Highlight', 1], ['/bang-xep-hang', 'bang-xep-hang', 'Bảng xếp hạng', 1],
  ['/tin-tuc', 'tin-tuc', 'Tin tức'], ['/tuyen-dung', 'tin-tuc', 'Tuyển dụng'], ['/shop', 'lich-thi-dau', 'Shop thể thao'],
  ['/truyen-thong', 'kqbd', 'Liên hệ truyền thông'],
];
const SOCIAL = ['messages', 'facebook', 'twitter', 'behance', 'flickr', 'scoop', 'tumblr', 'okru', 'issuu', 'instagram'];

const cur = (active, href) => active === href || (href !== '/' && active?.startsWith(href + '/'));
const curAny = (active, h, sub) => cur(active, h) || !!sub?.some(([x]) => cur(active, x));

function navItem(active, [c, h, n, sub]) {
  const on = curAny(active, h, sub), self = cur(active, h);
  const link = `<a class="nav-link" href="${h}"${self ? ' aria-current="page"' : ''}>${n}</a>`;
  if (!sub) return `<li class="nav-item menu-item menu-${c}${on ? ' current-menu-item' : ''}">${link}</li>`;
  return `<li class="nav-item menu-item menu-${c} x-dd${on ? ' current-menu-item' : ''}">${link}<button class="x-dd-btn" type="button" aria-expanded="false" aria-label="Mở menu ${n}">${I.chevDown}</button><ul class="x-dd-menu">${sub.map(([sh, sn]) => `<li><a href="${sh}"${cur(active, sh) ? ' aria-current="page"' : ''}>${sn}</a></li>`).join('')}</ul></li>`;
}

// Which sports have something live right now (match or pickleball event).
export function liveSports(store) {
  const live = new Set(store.matches({ state: 'live' }).map(m => m.sport));
  for (const t of store.tournaments('pickleball')) if (t.live) live.add('pickleball');
  return live;
}

// Tabs are buttons on the home page (they switch panes) and links elsewhere.
export function sportTabs(store, { mb = false, sport = 'bong-da' } = {}) {
  const live = liveSports(store);
  return `<div class="sports-bars sports-bars-main-menu${mb ? ' sports-bars-mb' : ''}"> <ul class="nav nav-tabs hide-blur" role="tablist"> ${SPORTS.map(s => {
    const on = s.slug === sport;
    const inner = `<img src="${IMG}/sport-icons/${s.icon}.svg" alt="" width="auto" height="17"> <span>${s.name}</span>`;
    const ctl = `<button class="${s.key}-tab nav-link${on ? ' active' : ''}" id="${s.key}-tab${mb ? '-mb' : ''}" data-toggle="tab" data-target="#${s.key}" data-slug="${s.slug}" type="button" role="tab" aria-controls="${s.key}" aria-selected="${on}"> ${inner} </button>`
    return `<li class="nav-item" role="presentation"> ${ctl} <span class="sport-playing${live.has(s.slug) ? ' is-sport-playing' : ''}">Live</span> </li>`;
  }).join(' ')} </ul> </div>`;
}

const ad = (b, img) => `<div class="mb-1 block-int${/ad-kit/.test(img) ? ' x-ad-kit' : ''}"><a href="${esc(b.href)}"><img class="img-fluid" src="${esc(img)}" alt="${esc(b.title)}" style="max-width: 100%; height: auto; display: block;"></a></div>`;

export function header(store, { active = '/', sport = 'bong-da', home = false } = {}) {
  const b = store.banners();
  const cart = store.cart().reduce((n, l) => n + l.qty, 0);
  const h1 = home ? 'h1' : 'div';
  return `<header id="header" class="as-hide-popup-chat"> <div class="section-menu"> <div class="container"> <div class="top-bar"> <${h1} class="top-bar-title">4S Media - Xem trực tiếp thể thao phong trào HD</${h1}> <ul id="menu-main-menu" class="top-bar-navbar-nav">${NAV.map(x => navItem(active, x)).join('\n')}</ul> </div> <div class="d-block d-lg-none nav-mobile as-hide-popup-chat"> <nav class="navbar navbar-dark"> <div class=""> <button class="navbar-toggler" type="button" data-toggle="collapse" data-target="#navbarNavMobile" aria-controls="navbarNavMobile" aria-expanded="false" aria-label="Mở menu"> ${I.burger} </button> <a class="navbar-brand" href="/"> <img src="${BRAND.logoText}" alt="${BRAND.name}" class="logo" style="max-width:123px;"> </a> <div class="collapse navbar-collapse x-drawer" id="navbarNavMobile" role="dialog" aria-modal="true" aria-label="Menu"> <div class="x-drawer-head"> <a href="/"><img src="${BRAND.logo}" alt="${BRAND.name}" class="logo"></a> <button class="x-drawer-x" type="button" data-drawer-close aria-label="Đóng menu">✕</button> </div> <a class="btn-8x-1 x-drawer-cta" href="${ZALO}" rel="noopener" target="_blank"> Đặt livestream </a> <ul class="navbar-nav"> ${MNAV.map(([h, ic, n, sub]) => `<li class="nav-item${sub ? ' x-sub' : ''}${cur(active, h) ? ' active' : ''}"> <a class="nav-link${h === '/' ? ' item-home' : ''}" href="${h}"> <img src="${IMG}/${ic}.svg" alt=""> ${n} </a> </li>`).join(' ')} </ul> </div> <div class="x-drawer-bg" data-drawer-close></div> </div> </nav> </div> </div> <div class="container pl-3"> <div class="d-none d-lg-block text-center"></div> </div> <div class="d-block d-lg-none text-center block-catfish"></div> <nav class="navbar navbar-expand-md main-menu d-none d-lg-flex"> <div class="container"> <div class="logo-sticky logo-container"> <a class="navbar-brand main-nav__brand" href="/" title="${BRAND.name}"> <img src="${BRAND.logoText}" alt="${BRAND.name}" class="logo" width="188" height="50"> </a> </div> <div class="collapse navbar-collapse" id="navbarSupportedContent"> ${sportTabs(store, { home, sport })} <div class="menu-top-nc ml-3"> <a class="menu-top-item" href="/shop/gio-hang"> Giỏ hàng <span class="x-cart-count" data-cart-count${cart ? '' : ' hidden'}>${cart}</span> </a> <a class="btn-8x-1" href="${ZALO}" rel="noopener" target="_blank"> Đặt livestream </a> </div> </div> </div> </nav> </div> <div class="container mt-2 d-none d-lg-block ads-item" id="banner-left-right"> <div class="row"> <div class="col-12"> ${b.slice(0, 2).map(x => ad(x, x.image)).join(' ')} </div> </div> </div> <div class="container d-block d-lg-none ads-header-mobile"> ${b.slice(0, 2).map(x => ad(x, x.imageMb || x.image)).join(' ')} ${sportTabs(store, { mb: true, home, sport })} </div> </header>`;
}

export function footer(store) {
  return `<footer class="page-footer font-small unique-color-dark pt-4 as-hide-popup-chat"> <div class="container"> <div class="text-center">4S Media phát sóng trực tiếp các trận bóng đá, tennis, bóng chuyền và pickleball phong trào. Chúng tôi cung cấp livestream nhiều góc máy, đồ họa tỉ số trực tiếp, chụp ảnh và dựng highlight cho ban tổ chức, đồng thời cập nhật lịch thi đấu, kết quả, bảng xếp hạng nhanh và chính xác cho người hâm mộ. Mọi trận đấu đều được ghi lại trọn vẹn để cầu thủ, ban tổ chức và nhà tài trợ có thể xem lại bất cứ lúc nào.</div> <div class="text-center"> <a class="logo mt-3 mb-3 d-block" href="/"><img src="${BRAND.logo}" alt="${BRAND.name}" width="150"></a> <ul id="menu-footer" class="navbar mb-0 p-0 d-flex justify-content-center"><li class="nav-item menu-item"><a class="nav-link" href="/truyen-thong">Về Chúng Tôi</a></li>
<li class="nav-item menu-item"><a class="nav-link" href="/giai-dau">Giải Đấu</a></li>
<li class="nav-item menu-item"><a class="nav-link" href="/tin-tuc">Tin Tức</a></li>
<li class="nav-item menu-item"><a class="nav-link" href="/shop">Shop Thể Thao</a></li>
<li class="nav-item menu-item"><a class="nav-link" href="/truyen-thong">Liên Hệ Truyền Thông</a></li>
<li class="nav-item menu-item"><a class="nav-link" href="/tuyen-dung">Tuyển Dụng</a></li>
</ul> <p class="text-gray mb-0">Địa chỉ: Đà Nẵng, Việt Nam</p> <p>Hotline/Zalo đặt livestream: 0935.111.552</p> <p>Email: lienhe@4smedia.vn</p> <p>Thời gian hoạt động: 24h từ Thứ 2 - Chủ Nhật (Bao gồm cả ngày nghỉ lễ)</p> <div class="sosial_footer mb-2"> ${SOCIAL.map(s => `<a href="#" rel="nofollow"> <img src="${IMG}/social/icon-${s}.svg" class="lazy" width="25px" height="25px" alt="${s}"> </a>`).join(' ')} </div> </div> <div class="footer-coop text-center mt-1 mb-1"></div> </div> <div class="container"><p class="mt-3 text-light ps-3 d-block text-center">Lưu ý: 4S Media chỉ cung cấp thông tin và hình ảnh thể thao, không liên quan đến cá cược dưới mọi hình thức. Nội dung livestream thuộc về ban tổ chức các giải đấu. Mọi yêu cầu gỡ bỏ hoặc chỉnh sửa nội dung, vui lòng liên hệ 4S Media qua email hoặc Zalo.</p></div> <div class="footer-copyright text-center py-3">Copyright © ${store.today.slice(0, 4)} 4S Media. All rights reserved </div> </footer>`;
}

export function bottom(store) {
  const live = store.matches({ state: 'live' }).find(m => m.youtubeUrl);
  const cat = store.banners()[2];
  const items = [[live ? `/truc-tiep/${live.id}` : '/lich-thi-dau', 'Trực tiếp'], ['/lich-thi-dau', 'Lịch'], ['/bang-xep-hang', 'BXH'], ['/tin-tuc', 'Tin tức'], ['/shop', 'Shop']];
  return `<a href="#" class="scrollTo show as-hide-popup-chat" aria-label="Lên đầu trang">${I.up}</a> <div class="ads-item"> <div id="wap_bottombanner" class="as-hide-popup-chat"> <div id="wap_bottombanner_content"> <span class="banner_ads-bdn-button"> <span class="cbb" aria-hidden="true"> ${I.catclose} </span> </span> <span class="banner_ads-bdn-cofr" style="padding: 5px 15px;width: 100%; height: 100%; position: absolute; color: rgb(4, 196, 255); cursor: pointer; font-size: 10px; font-weight: bold; z-index: 9999; background-color: rgb(255, 255, 255); text-align: center; display: none;"> <span style="display:block;width:100%;text-align:center; color:Black;">Bạn Muốn Tắt Quảng Cáo</span> <span class="d-flex" style="gap: 10px"> <button data-ad-yes style="background-color:rgb(66,133,245);color: white;width: 100%;height: 25px;border-radius: 2px;border-style: none;margin: 0px auto;max-width: 200px;cursor: pointer;">Có</button> <button data-ad-no style="background-color:rgb(66,133,245);color: white;width: 100%;height: 25px;border-radius: 2px;border-style: none;margin: 0px auto;max-width: 200px;cursor: pointer;">Không</button> </span> </span> ${cat ? ad(cat, cat.imageMb || cat.image) : ''} </div> <div class="d-block d-lg-none menu_bottom justify-content-between original cloned" id="div_footer1"> <ul class="d-flex"> ${items.map(([h, n]) => `<li><a title="${n}" href="${h}">${n}</a></li>`).join(' ')} </ul> </div> </div> </div>`;
}

// Full page: home renders its own sections; inner pages sit in the xoilac content container.
export function layout({ active = '/', sport = 'bong-da', store, home = false }, body) {
  const main = home ? body : `<div class="container main pt-0 x-page"> <div class="content_page" role="document"> <main id="view" tabindex="-1">${body ?? ''}</main> </div> </div>`;
  return `<a class="skip-link" href="#view">Bỏ qua tới nội dung</a>\n${header(store, { active, sport, home })}\n${main}\n${footer(store)}\n${bottom(store)}`;
}
