import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { layout } from '../../assets/js/ui/layout.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const out = layout({ active: '/lich-thi-dau', sport: 'tennis', title: 'Lịch thi đấu', store }, '<p>body</p>');

test('sport tabs cover all four sports in order', () => {
  const slugs = [...out.matchAll(/id="(\w+)-tab" [^>]*data-slug="([^"]+)"/g)].map(m => m[2]);
  assert.deepEqual(slugs, ['bong-da', 'pickleball', 'tennis', 'bong-chuyen']);
});

test('menu follows requirement.md, schedule sits in the Giải đấu dropdown', () => {
  const top = out.slice(out.indexOf('id="menu-main-menu"'), out.indexOf('</ul> </div>', out.indexOf('id="menu-main-menu"')));
  const labels = [...top.matchAll(/<a class="nav-link" href="[^"]+"[^>]*>([^<]+)<\/a>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Trang Chủ', 'Giải Đấu', 'Tin Tức', 'Tuyển Dụng', 'Shop Thể Thao', 'Liên Hệ Truyền Thông']);
  assert.match(top, /class="x-dd-menu"><li><a href="\/lich-thi-dau" aria-current="page">Lịch Thi Đấu<\/a><\/li><li><a href="\/highlight">Highlight<\/a><\/li><li><a href="\/bang-xep-hang">Bảng Xếp Hạng<\/a>/);
  assert.match(top, /menu-giai-dau x-dd current-menu-item/);
  assert.match(top, /href="\/truyen-thong">Liên Hệ Truyền Thông/);
});

test('sport tab is marked', () => {
  assert.match(out, /class="tennis-tab nav-link active"/);
});

test('live badge only on sports with live matches', () => {
  assert.match(out, /data-slug="bong-da"[\s\S]*?<span class="sport-playing is-sport-playing">Live<\/span>/);
});

test('top banners advertise sports gear and link into the shop', () => {
  const ads = out.slice(out.indexOf('banner-left-right'), out.indexOf('ads-header-mobile'));
  const hrefs = [...ads.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length >= 1);
  assert.ok(hrefs.every(h => h.startsWith('/shop')));
});

test('every image has alt, body is inside main#view', () => {
  for (const tag of out.match(/<img[^>]*>/g) || []) assert.match(tag, /\balt="/);
  assert.match(out, /<main id="view"[^>]*><p>body<\/p><\/main>/);
  assert.match(out, /0935\.111\.552/);
});
