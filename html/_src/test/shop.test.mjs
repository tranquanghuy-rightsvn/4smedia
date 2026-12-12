import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { money } from '../../assets/js/html.js';
import { view, totals, shippingFee } from '../../assets/js/pages/shop.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const mk = () => createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const page = (store, path) => view({ store, path, params: path.split('?')[0].split('/').filter(Boolean) });

test('money formats VND', () => assert.equal(money(1250000), '1.250.000đ'));

test('shipping is free from 500.000đ', () => {
  assert.equal(shippingFee(499999), 30000);
  assert.equal(shippingFee(500000), 0);
  const s = mk(); s.cartAdd(1, 1);
  assert.deepEqual(totals(s), { sub: 389000, ship: 30000, total: 419000, count: 1 });
  s.cartAdd(1, 1);
  assert.equal(totals(s).ship, 0);
});

test('checkout with empty cart redirects to cart', () => {
  assert.deepEqual(page(mk(), '/shop/thanh-toan'), { redirect: '/shop/gio-hang' });
});

test('shop list, detail, cart and success render', () => {
  const s = mk();
  assert.equal((page(s, '/shop').body.match(/data-add="/g) || []).length, db.products.length);
  assert.match(page(s, '/shop/giay-tf-strike').body, /Giày đá bóng TF Strike/);
  assert.match(page(s, '/shop/gio-hang').body, /Giỏ hàng trống/);
  s.cartAdd(2, 1);
  const o = s.placeOrder({ name: 'A', phone: '0905000000', address: 'x', pay: 'cod' });
  assert.match(page(s, '/shop/dat-hang-thanh-cong?ma=' + o.code).body, new RegExp(o.code));
  const sorted = page(s, '/shop?sx=gia-tang').body.match(/href="\/shop\/([a-z0-9-]+)"/g);
  assert.ok(sorted.length);
  assert.equal(page(s, '/khac'), null);
});
