import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { view } from '../../assets/js/pages/tournament.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const page = path => view({ store, path, params: path.split('/').filter(Boolean) });

test('football t17 standings keep Bảng A order', () => {
  const out = page('/giai-dau/17/bang-xep-hang').body;
  const a = out.slice(out.indexOf('Bảng A'));
  const pos = ['CEO FRIENDS', 'CEO ĐÀ NẴNG', 'SAO VÀNG FC', 'VIỆT HÙNG FC'].map(n => a.indexOf(n));
  assert.ok(pos.every(p => p > 0), pos.join());
  assert.deepEqual([...pos].sort((x, y) => x - y), pos);
});

test('football page has no old chrome and links matches in-site', () => {
  const out = page('/giai-dau/17').body;
  assert.doesNotMatch(out, /op-header|op-mobile-dock/);
  assert.match(out, /href="\/truc-tiep\/\d+"/);
});

test('volleyball page shows set standings', () => {
  const out = page('/giai-dau/201/bang-xep-hang').body;
  assert.match(out, /Bảng xếp hạng/);
  assert.match(out, /Set thắng/);
  assert.match(out, /Hiệu số set/);
});

test('set-sport schedule uses match cards', () => {
  assert.match(page('/giai-dau/101').body, /class="main-grid-match /);
});

test('pickleball page: no match cards, has drive link and embed', () => {
  const out = page('/giai-dau/301').body;
  assert.doesNotMatch(out, /class="main-grid-match /);
  assert.match(out, /href="https:\/\/drive\.google\.com\/[^"]+" target="_blank"/);
  assert.match(out, /youtube-nocookie\.com\/embed\//);
});

test('tournament list filters by sport', () => {
  const all = page('/giai-dau').body, tn = view({ store, path: '/giai-dau', params: ['giai-dau'], query: { mon: 'tennis' } }).body;
  assert.match(all, /Bóng đá<\/span>/);
  assert.ok((all.match(/class="tc /g) || []).length === store.tournaments().length);
  assert.ok((tn.match(/class="tc /g) || []).length === store.tournaments('tennis').length);
});

test('clubs page groups teams by tournament', () => {
  const out = view({ store, path: '/cau-lac-bo', params: ['cau-lac-bo'] }).body;
  assert.match(out, /href="\/giai-dau\/6\/doi-bong\/33"/);
  assert.match(out, /Câu lạc bộ/);
});

test('unknown tournament is not found', () => {
  assert.match(page('/giai-dau/999').body, /Không tìm thấy giải đấu/);
});
