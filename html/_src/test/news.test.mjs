import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { view } from '../../assets/js/pages/news.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const news = [
  { slug: 'tin-cu', title: 'Tin cũ', description: 'Mô tả cũ', cover: '/images/tin-tuc/tin-cu-cover.jpg', date: '2026-11-01', content: '<p>Nội dung <b>cũ</b></p>' },
  { slug: 'tin-moi', title: 'Tin mới', description: 'Mô tả mới', cover: '', date: '2026-12-10', content: '<p>Mới</p>' },
];
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null, news });
const page = path => view({ store, path, params: path.split('?')[0].split('/').filter(Boolean) });

test('list is newest first and links every article', () => {
  const body = page('/tin-tuc').body;
  assert.ok(body.indexOf('/tin-tuc/tin-moi') < body.indexOf('/tin-tuc/tin-cu'));
});

test('article renders CMS HTML as is, with other news below', () => {
  const v = page('/tin-tuc/tin-cu');
  assert.match(v.body, /<div class="na-content"><p>Nội dung <b>cũ<\/b><\/p><\/div>/);
  assert.match(v.body, /\/tin-tuc\/tin-moi/);
  assert.equal(v.image, '/images/tin-tuc/tin-cu-cover.jpg');
});

test('in the browser (no body in the list) the pre-rendered article is kept', () => {
  const s = createStore(db, { storage: null, news: news.map(({ content, ...a }) => a) });
  const v = view({ store: s, path: '/tin-tuc/tin-cu', params: ['tin-tuc', 'tin-cu'] });
  assert.equal(v.keep, true);
});

test('unknown article and empty list', () => {
  assert.match(page('/tin-tuc/khong-co').body, /Không tìm thấy bài viết/);
  const s = createStore(db, { storage: null, news: [] });
  assert.match(view({ store: s, path: '/tin-tuc', params: ['tin-tuc'] }).body, /Chưa có bài viết/);
});
