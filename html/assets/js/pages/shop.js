// /shop, /shop/{slug}, /shop/gio-hang, /shop/thanh-toan, /shop/dat-hang-thanh-cong
import { html, str, safe, icon, money } from '../html.js';

export const SHIP_FEE = 30000, FREE_SHIP = 500000;
export const shippingFee = sub => (sub === 0 || sub >= FREE_SHIP ? 0 : SHIP_FEE);
export function totals(store) {
  const sub = store.cartTotal(), ship = shippingFee(sub);
  return { sub, ship, total: sub + ship, count: store.cart().reduce((n, l) => n + l.qty, 0) };
}

const queryOf = (path, query) => query || Object.fromEntries(new URLSearchParams((path || '').split('?')[1] || ''));
const SORTS = [['moi', 'Mới nhất'], ['gia-tang', 'Giá tăng dần'], ['gia-giam', 'Giá giảm dần']];
const off = p => (p.salePrice ? Math.round((1 - p.salePrice / p.price) * 100) : 0);

function priceTag(store, p, big) {
  return html`<p class="price${big ? ' big' : ''}"><b>${money(store.price(p))}</b>${p.salePrice ? html`<s>${money(p.price)}</s><span class="sale">-${off(p)}%</span>` : ''}</p>`;
}

const stepper = (name, val, max, label) => html`<span class="stepper"><button type="button" data-step="-1" aria-label="Giảm ${label}">${safe('&minus;')}</button><input name="${name}" type="number" inputmode="numeric" min="1" max="${max}" value="${val}" aria-label="${label}"><button type="button" data-step="1" aria-label="Tăng ${label}">+</button></span>`;

function head(h1, lead, crumbs) {
  return html`<header class="page-title shop-title">${crumbs ? html`<nav class="crumbs" aria-label="Đường dẫn">${crumbs.map(([t, u]) => (u ? html`<a href="${u}">${t}</a>` : html`<span>${t}</span>`))}</nav>` : ''}<h1>${h1}</h1>${lead ? html`<p>${lead}</p>` : ''}</header>`;
}

function list(store, q) {
  const sport = store.sports.some(s => s.slug === q.mon) ? q.mon : null;
  const sort = SORTS.some(s => s[0] === q.sx) ? q.sx : 'moi';
  let items = store.products(sport || undefined).slice();
  if (sort === 'moi') items.sort((a, b) => b.id - a.id);
  if (sort === 'gia-tang') items.sort((a, b) => store.price(a) - store.price(b));
  if (sort === 'gia-giam') items.sort((a, b) => store.price(b) - store.price(a));
  const url = (k, v) => { const p = new URLSearchParams(q); v == null ? p.delete(k) : p.set(k, v); const s = p.toString(); return '/shop' + (s ? '?' + s : ''); };
  return html`<div class="pt-wrap shop">${head('Shop thể thao', 'Bóng, vợt, giày và phụ kiện cho bóng đá, pickleball, tennis, bóng chuyền. Giao nhanh trong Đà Nẵng, miễn phí giao hàng từ 500.000đ.')}
  <div class="list-tools"><nav class="chips" aria-label="Lọc theo môn"><a class="chip" href="${url('mon', null)}"${!sport ? safe(' aria-current="page"') : ''}>Tất cả</a>${store.sports.map(s => html`<a class="chip" href="${url('mon', s.slug)}"${sport === s.slug ? safe(' aria-current="page"') : ''}>${icon(s.slug)}${s.name}</a>`)}</nav>
    <label class="pick"><span>Sắp xếp</span><select data-nav-select>${SORTS.map(([k, t]) => html`<option value="${url('sx', k === 'moi' ? null : k)}"${k === sort ? safe(' selected') : ''}>${t}</option>`)}</select></label></div>
  <ul class="pgrid">${items.map(p => html`<li class="pcard"><a class="pcard-img" href="/shop/${p.slug}"><img src="${p.image}" alt="" width="400" height="400" loading="lazy">${p.salePrice ? html`<span class="sale">-${off(p)}%</span>` : ''}</a>
    <div class="pcard-body"><h2><a href="/shop/${p.slug}">${p.name}</a></h2>${priceTag(store, p)}<button class="btn btn-sm btn-gold" type="button" data-add="${p.id}">${icon('cart')}Thêm vào giỏ</button></div></li>`)}</ul></div>`;
}

function detail(store, p) {
  const related = store.products(p.sport).filter(x => x.id !== p.id).slice(0, 4);
  return html`<div class="pt-wrap shop">${head(p.name, '', [['Shop', '/shop'], [store.sports.find(s => s.slug === p.sport)?.name || '', '/shop?mon=' + p.sport]])}
  <div class="pdetail"><div class="pdetail-img"><img src="${p.image}" alt="${p.name}" width="640" height="640"></div>
    <form class="pdetail-buy" data-buy="${p.id}">${priceTag(store, p, true)}<p class="pdesc">${p.desc}</p>
      <p class="stock">${p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Tạm hết hàng'}</p>
      <div class="buy-row"><label class="sr-only" for="qty">Số lượng</label>${stepper('qty', 1, p.stock, 'số lượng')}
        <button class="btn btn-gold" type="submit" name="act" value="add">${icon('cart')}Thêm vào giỏ</button><button class="btn btn-live" type="submit" name="act" value="buy">Mua ngay</button></div>
      <ul class="perks"><li>Giao nhanh 2 giờ nội thành Đà Nẵng</li><li>Miễn phí giao hàng cho đơn từ 500.000đ</li><li>Đổi size trong 7 ngày</li></ul></form></div>
  ${related.length ? html`<section class="related"><h2 class="list-sub">Sản phẩm cùng môn</h2><ul class="pgrid">${related.map(x => html`<li class="pcard"><a class="pcard-img" href="/shop/${x.slug}"><img src="${x.image}" alt="" width="400" height="400" loading="lazy"></a><div class="pcard-body"><h3><a href="/shop/${x.slug}">${x.name}</a></h3>${priceTag(store, x)}</div></li>`)}</ul></section>` : ''}</div>`;
}

function summary(store, cta) {
  const t = totals(store);
  return html`<aside class="sum" aria-label="Tóm tắt đơn hàng"><dl><div><dt>Tạm tính</dt><dd>${money(t.sub)}</dd></div><div><dt>Phí giao hàng</dt><dd>${t.ship ? money(t.ship) : 'Miễn phí'}</dd></div><div class="sum-total"><dt>Tổng cộng</dt><dd>${money(t.total)}</dd></div></dl>
    ${t.ship ? html`<p class="sum-note">Mua thêm ${money(FREE_SHIP - t.sub)} để được miễn phí giao hàng.</p>` : ''}${cta || ''}</aside>`;
}

function cartPage(store) {
  const lines = store.cart();
  if (!lines.length) return html`<div class="pt-wrap shop">${head('Giỏ hàng')}<div class="empty cart-empty"><p>Giỏ hàng trống.</p><a class="btn btn-gold" href="/shop">Mua sắm ngay</a></div></div>`;
  return html`<div class="pt-wrap shop">${head('Giỏ hàng', '', [['Shop', '/shop'], ['Giỏ hàng']])}<div class="cart-grid">
    <ul class="cart-lines">${lines.map(({ product: p, qty }) => html`<li data-line="${p.id}"><a class="cl-img" href="/shop/${p.slug}"><img src="${p.image}" alt="" width="88" height="88"></a>
      <div class="cl-main"><a href="/shop/${p.slug}"><b>${p.name}</b></a><span class="cl-unit">${money(store.price(p))}</span></div>
      ${stepper('qty-' + p.id, qty, p.stock, 'số lượng ' + p.name)}<b class="cl-sum">${money(store.price(p) * qty)}</b>
      <button class="cl-x" type="button" data-remove="${p.id}" aria-label="Xoá ${p.name}">${icon('close')}</button></li>`)}</ul>
    ${summary(store, html`<a class="btn btn-gold btn-block" href="/shop/thanh-toan">Thanh toán</a><a class="sum-back" href="/shop">Tiếp tục mua sắm</a>`)}</div></div>`;
}

// Illustrative QR-style pattern (not a real payment code).
function demoQR() {
  let seed = 4, cells = '';
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
    const inFinder = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    if (!inFinder && rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return safe(`<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="Mã QR minh hoạ"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#10261b">${finder(0, 0)}${finder(18, 0)}${finder(0, 18)}${cells}</g></svg>`);
}

function checkout(store) {
  if (!store.cart().length) return { redirect: '/shop/gio-hang' };
  const t = totals(store);
  return html`<div class="pt-wrap shop">${head('Thanh toán', '', [['Shop', '/shop'], ['Giỏ hàng', '/shop/gio-hang'], ['Thanh toán']])}<div class="cart-grid">
    <form class="co-form" data-checkout novalidate>
      <fieldset><legend>Thông tin nhận hàng</legend>
        <label><span>Họ tên</span><input name="name" autocomplete="name" required></label>
        <label><span>Số điện thoại</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" pattern="^0\\d{9}$" required placeholder="0905 xxx xxx"><small class="hint">10 số, bắt đầu bằng 0</small></label>
        <label><span>Địa chỉ</span><input name="address" autocomplete="street-address" required></label>
        <label><span>Ghi chú</span><textarea name="note" rows="3" placeholder="Giờ nhận hàng, size áo..."></textarea></label></fieldset>
      <fieldset class="pay"><legend>Phương thức thanh toán</legend>
        <label class="radio"><input type="radio" name="pay" value="cod" checked><span><b>Thanh toán khi nhận hàng (COD)</b><small>Trả tiền mặt cho shipper</small></span></label>
        <label class="radio"><input type="radio" name="pay" value="bank"><span><b>Chuyển khoản</b><small>Quét mã QR bằng app ngân hàng</small></span></label>
        <div class="qr-box" data-qr hidden>${demoQR()}<p><b>Số tiền: ${money(t.total)}</b><small>Mã QR minh hoạ – bản demo</small></p></div></fieldset>
      <p class="co-err" data-co-err role="alert" hidden></p>
      <button class="btn btn-live btn-block" type="submit">Đặt hàng · ${money(t.total)}</button></form>
    ${summary(store, html`<ul class="sum-lines">${store.cart().map(l => html`<li><span>${l.product.name} × ${l.qty}</span><b>${money(store.price(l.product) * l.qty)}</b></li>`)}</ul>`)}</div></div>`;
}

function success(store, q) {
  const o = store.orders().find(x => x.code === q.ma);
  if (!o) return html`<div class="pt-wrap shop">${head('Không tìm thấy đơn hàng')}<p><a class="btn btn-gold" href="/shop">Về Shop</a></p></div>`;
  const sub = o.lines.reduce((s, l) => s + l.price * l.qty, 0), ship = shippingFee(sub);
  return html`<div class="pt-wrap shop"><div class="shop-done">${icon('shield')}<h1>Đặt hàng thành công</h1><p>Mã đơn <b>${o.code}</b>. 4S Media sẽ gọi xác nhận qua số ${o.form.phone || ''} trong ít phút.</p>
    <ul class="sum-lines">${o.lines.map(l => html`<li><span>${l.name} × ${l.qty}</span><b>${money(l.price * l.qty)}</b></li>`)}<li><span>Phí giao hàng</span><b>${ship ? money(ship) : 'Miễn phí'}</b></li><li class="sum-total"><span>Tổng cộng</span><b>${money(sub + ship)}</b></li></ul>
    <p class="done-pay">${o.form.pay === 'bank' ? 'Thanh toán: Chuyển khoản' : 'Thanh toán: COD khi nhận hàng'}</p>
    <a class="btn btn-gold" href="/shop">Tiếp tục mua sắm</a></div></div>`;
}

export function view({ store, path = '', params = [], query }) {
  if (String(params[0] || '').split('?')[0] !== 'shop') return null;
  const q = queryOf(path, query), sub = String(params[1] || '').split('?')[0];
  const out = (body, title) => ({ body: str(body), title, active: '/shop' });
  if (!sub) return out(list(store, q), 'Shop thể thao');
  if (sub === 'gio-hang') return out(cartPage(store), 'Giỏ hàng');
  if (sub === 'thanh-toan') { const r = checkout(store); return r.redirect ? r : out(r, 'Thanh toán'); }
  if (sub === 'dat-hang-thanh-cong') return out(success(store, q), 'Đặt hàng thành công');
  const p = store.product(sub);
  if (!p) return out(html`<div class="pt-wrap shop">${head('Không tìm thấy sản phẩm')}<p><a class="btn btn-gold" href="/shop">Về Shop</a></p></div>`, 'Không tìm thấy sản phẩm');
  return out(detail(store, p), p.name);
}

// Client wiring. refresh() re-renders the current view; go(url) navigates.
export function mount(root, { store, refresh = () => location.reload(), go = u => location.assign(u) }) {
  const badge = () => {
    const n = totals(store).count;
    for (const b of document.querySelectorAll('[data-cart-count]')) { b.textContent = n; b.hidden = !n; }
  };
  const toast = msg => {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 2200);
  };
  root.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { store.cartAdd(Number(add.dataset.add), 1); badge(); toast('Đã thêm vào giỏ hàng'); return; }
    const st = e.target.closest('[data-step]');
    if (st) {
      const inp = st.parentElement.querySelector('input'), max = inp.max === '' ? 99 : Number(inp.max);
      inp.value = Math.min(max, Math.max(1, (Number(inp.value) || 1) + Number(st.dataset.step)));
      inp.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const rm = e.target.closest('[data-remove]');
    if (rm) { store.cartSet(Number(rm.dataset.remove), 0); badge(); refresh(); }
  });
  root.addEventListener('change', e => {
    const line = e.target.closest('[data-line]');
    if (line && e.target.matches('input[type=number]')) { store.cartSet(Number(line.dataset.line), e.target.value === '' ? 1 : Math.max(0, Math.floor(Number(e.target.value)) || 0)); badge(); refresh(); return; }
    if (e.target.name === 'pay') { const qr = root.querySelector('[data-qr]'); if (qr) qr.hidden = e.target.value !== 'bank'; }
  });
  root.addEventListener('submit', e => {
    const buy = e.target.closest('[data-buy]');
    if (buy) {
      e.preventDefault();
      store.cartAdd(Number(buy.dataset.buy), Math.max(1, Number(buy.qty.value) || 1)); badge();
      if (e.submitter?.value === 'buy') go('/shop/thanh-toan'); else toast('Đã thêm vào giỏ hàng');
      return;
    }
    const co = e.target.closest('[data-checkout]');
    if (co) {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(co)), err = co.querySelector('[data-co-err]');
      const bad = !f.name?.trim() ? 'Vui lòng nhập họ tên.' : !/^0\d{9}$/.test((f.phone || '').replace(/\s/g, '')) ? 'Số điện thoại cần 10 số, bắt đầu bằng 0.' : !f.address?.trim() ? 'Vui lòng nhập địa chỉ nhận hàng.' : '';
      if (bad) { err.textContent = bad; err.hidden = false; return; }
      const o = store.placeOrder({ ...f, phone: f.phone.replace(/\s/g, '') }); badge();
      go('/shop/dat-hang-thanh-cong?ma=' + o.code);
    }
  });
}
