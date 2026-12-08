import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { layout } from '../../assets/js/ui/layout.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const out = layout({ active: '/ket-qua', sport: 'tennis', title: 'Kết quả', store }, '<p>body</p>');

test('sport tabs link to all four sports in order', () => {
  const hrefs = [...out.matchAll(/class="sport-tab[^"]*" href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(hrefs, ['/the-thao/bong-da', '/the-thao/pickleball', '/the-thao/tennis', '/the-thao/bong-chuyen']);
});

test('active nav item and sport are marked', () => {
  assert.match(out, /<a href="\/ket-qua" aria-current="page">/);
  assert.match(out, /class="sport-tab is-active" href="\/the-thao\/tennis"/);
});

test('live badge only on sports with live matches', () => {
  assert.match(out, /href="\/the-thao\/bong-da"[^>]*>[\s\S]*?<span class="live-dot">Live<\/span>/);
});

test('ad banners point into the shop', () => {
  const ads = out.slice(out.indexOf('ad-row'), out.indexOf('</aside>'));
  const hrefs = [...ads.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length >= 1);
  assert.ok(hrefs.every(h => h.startsWith('/shop')));
});

test('every image has alt, body is inside main#view', () => {
  for (const tag of out.match(/<img[^>]*>/g) || []) assert.match(tag, /\balt="/);
  assert.match(out, /<main id="view"[^>]*><p>body<\/p><\/main>/);
  assert.match(out, /Trọn vẹn từng khoảnh khắc/);
  assert.match(out, /Zalo 0905 056 188/);
});
