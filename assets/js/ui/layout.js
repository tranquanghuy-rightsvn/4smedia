// Portal shell: top bar, sport tabs, ad row, main, footer, mobile dock.
import { html, str, icon, safe } from '../html.js';
import { BRAND } from '../render.js';

export const NAV = [
  ['/lich-thi-dau', 'Lịch thi đấu'], ['/ket-qua', 'Kết quả'], ['/highlight', 'Highlight'], ['/bang-xep-hang', 'BXH'],
  ['/giao-huu', 'Giao hữu'], ['/shop', 'Shop'], ['/tuyen-dung', 'Tuyển dụng'],
];
const DOCK = [['/', 'Trang chủ', 'Trang chủ'], ['/lich-thi-dau', 'Lịch', 'Lịch thi đấu'], ['/truc-tiep', 'Live', 'play'], ['/shop', 'Shop', 'cart'], ['#menu', 'Menu', 'menu']];

const isCur = (active, href) => active === href || (href !== '/' && active?.startsWith(href + '/'));

export function layout({ active = '/', sport = null, store }, body) {
  const live = new Set(store.matches({ state: 'live' }).map(m => m.sport));
  for (const t of store.tournaments('pickleball')) if (t.live) live.add('pickleball');
  const firstLive = store.matches({ state: 'live' }).find(m => m.youtubeUrl);
  const cartCount = store.cart().reduce((n, l) => n + l.qty, 0);
  const banners = store.banners();

  return str(html`<a class="skip-link" href="#view">Bỏ qua tới nội dung</a>
<header class="pt-top" data-floodlit>
  <div class="pt-wrap pt-top-row">
    <a class="pt-brand" href="/" aria-label="${BRAND.name} – Trang chủ"><img src="${BRAND.logo}" alt="" width="34" height="34"><span><b>4S</b> MEDIA</span></a>
    <nav class="pt-nav" id="menu" aria-label="Điều hướng chính">${NAV.map(([href, label]) => html`<a href="${href}"${isCur(active, href) ? html` aria-current="page"` : ''}>${label}</a>`)}</nav>
    <div class="pt-actions">
      <form class="pt-search" role="search" action="/lich-thi-dau" data-search>
        <label class="sr-only" for="pt-q">Tìm đội, giải đấu</label>${icon('search')}
        <input id="pt-q" name="q" type="search" placeholder="Tìm đội, giải đấu" autocomplete="off">
      </form>
      <a class="pt-cart" href="/shop/gio-hang" aria-label="Giỏ hàng">${icon('cart')}<span data-cart-count${cartCount ? '' : html` hidden`}>${cartCount}</span></a>
      <button class="pt-menu" type="button" aria-controls="menu" aria-expanded="false" data-menu-toggle aria-label="Mở menu">${icon('menu')}</button>
    </div>
  </div>
</header>
<div class="pt-sports" data-floodlit>
  <div class="pt-wrap pt-sports-row">
    <nav class="sport-tabs" aria-label="Môn thể thao">${store.sports.map(s => html`<a class="sport-tab${sport === s.slug ? ' is-active' : ''}" href="/the-thao/${s.slug}"${sport === s.slug ? html` aria-current="page"` : ''}>${icon(s.slug)}<span>${s.name}</span>${live.has(s.slug) ? html`<span class="live-dot">Live</span>` : ''}</a>`)}</nav>
    <div class="pt-ctas">
      ${firstLive ? html`<a class="btn btn-live" href="/truc-tiep/${firstLive.id}">${icon('play')}Xem trực tiếp</a>` : ''}
      <a class="btn btn-ghost" href="https://zalo.me/0905056188" target="_blank" rel="noopener">Đặt livestream</a>
    </div>
  </div>
</div>
${banners.length ? html`<aside class="ad-row pt-wrap" aria-label="Quảng cáo dụng cụ thể thao">${banners.slice(0, 2).map(b => html`<a class="ad" href="${b.href}"><img src="${b.image}" alt="${b.title}" width="1200" height="240" loading="lazy"><span class="ad-copy"><b>${b.title}</b><small>${b.sub}</small></span></a>`)}</aside>` : ''}
<main id="view" tabindex="-1">${safe(body ?? '')}</main>
<footer class="pt-foot" data-floodlit>
  <div class="pt-wrap pt-foot-grid">
    <div class="pt-foot-brand"><img src="${BRAND.full}" alt="${BRAND.name}" width="120" height="120" loading="lazy"><p>${BRAND.tag}</p></div>
    <nav aria-label="Môn thể thao">${store.sports.map(s => html`<a href="/the-thao/${s.slug}">${s.name}</a>`)}</nav>
    <nav aria-label="Liên kết">${NAV.map(([href, label]) => html`<a href="${href}">${label}</a>`)}<a href="/truyen-thong">Truyền thông</a></nav>
    <div class="pt-foot-contact"><p>Livestream, hình ảnh và dữ liệu cho thể thao phong trào Đà Nẵng.</p><a href="https://zalo.me/0905056188" target="_blank" rel="noopener">Zalo 0905 056 188</a></div>
  </div>
  <div class="pt-wrap pt-foot-meta"><span>© ${store.today.slice(0, 4)} ${BRAND.name}</span><span>Đà Nẵng · Việt Nam</span></div>
</footer>
<nav class="pt-dock" data-floodlit aria-label="Điều hướng nhanh">${DOCK.map(([href, label, ic]) => {
    const h = href === '/truc-tiep' ? (firstLive ? `/truc-tiep/${firstLive.id}` : '/lich-thi-dau') : href;
    return html`<a href="${h}"${href === '#menu' ? html` data-menu-toggle` : ''}${isCur(active, href) && href !== '#menu' ? html` aria-current="page"` : ''}>${icon(ic)}<span>${label}</span></a>`;
  })}</nav>`);
}

