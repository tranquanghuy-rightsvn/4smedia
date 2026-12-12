import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { view } from '../../assets/js/pages/lists.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const page = path => view({ store, path, params: path.split('?')[0].split('/').filter(Boolean) });
const ids = body => [...body.matchAll(/data-fid="(\d+)"/g)].map(x => Number(x[1]));

test('results tab lists only finished matches', () => {
  const body = page('/lich-thi-dau?tab=da-da').body, list = ids(body);
  assert.ok(list.length > 10);
  for (const id of list) assert.equal(store.matchState(store.match(id)), 'finished', id);
});

test('results tab ?giai=17 limits to one tournament', () => {
  const list = ids(page('/lich-thi-dau?tab=da-da&giai=17').body);
  assert.ok(list.length);
  for (const id of list) assert.equal(store.match(id).tournamentId, 17);
});

test('/lich-thi-dau has live and upcoming only', () => {
  const list = ids(page('/lich-thi-dau').body);
  assert.ok(list.length);
  for (const id of list) assert.ok(['live', 'upcoming'].includes(store.matchState(store.match(id))), id);
});

test('friendly filter lists only friendlies, tournament filter none', () => {
  const list = [...ids(page('/lich-thi-dau?loai=giao-huu').body), ...ids(page('/lich-thi-dau?loai=giao-huu&tab=da-da').body)];
  assert.ok(list.length);
  for (const id of list) assert.ok(store.match(id).friendly, id);
  for (const id of ids(page('/lich-thi-dau?loai=giai-dau&tab=da-da').body)) assert.ok(!store.match(id).friendly, id);
});

test('/bang-xep-hang options include past t6 and current t17', () => {
  const body = page('/bang-xep-hang').body;
  assert.match(body, /value="\/bang-xep-hang\?giai=6"/);
  assert.match(body, /value="\/bang-xep-hang\?giai=17"/);
  assert.match(page('/bang-xep-hang?giai=201').body, /Hiệu số set/);
});

test('/highlight has at least 8 inline players', () => {
  assert.ok((page('/highlight').body.match(/data-hl="/g) || []).length >= 8);
});

test('/truyen-thong keeps the services copy', () => {
  const body = page('/truyen-thong').body;
  assert.match(body, /Trọn vẹn từng khoảnh khắc trên sân của bạn/);
  assert.match(body, /Tổ chức và vận hành giải đấu/);
});

test('unknown list route returns null', () => assert.equal(page('/khong-co'), null));

test('results tab shows recent days with a see-all link; all=1 shows everything', () => {
  const short = ids(page('/lich-thi-dau?tab=da-da').body), all = ids(page('/lich-thi-dau?tab=da-da&all=1').body);
  assert.ok(all.length > short.length);
  assert.match(page('/lich-thi-dau?tab=da-da').body, /tab=da-da&amp;all=1/);
});

test('/truyen-thong shows phone and Zalo', () => {
  const body = page('/truyen-thong').body;
  assert.match(body, /href="tel:0905056188"/);
  assert.match(body, /zalo\.me\/0905056188/);
});

import { resolve, movedTo } from '../../assets/js/routes.js';
test('old pages redirect into the merged ones', () => {
  assert.equal(movedTo('/ket-qua', { giai: '17' }), '/lich-thi-dau?giai=17&tab=da-da');
  assert.equal(movedTo('/giao-huu'), '/lich-thi-dau?loai=giao-huu');
  assert.equal(movedTo('/cau-lac-bo'), '/giai-dau');
  assert.equal(resolve(store, '/ket-qua').view.redirect, '/lich-thi-dau?tab=da-da');
});

import { view as jobs } from '../../assets/js/pages/jobs.js';
test('every job slug renders its title; list shows all jobs', () => {
  const list = jobs({ store, params: ['tuyen-dung'] }).body;
  for (const j of db.jobs) {
    assert.ok(list.includes(`/tuyen-dung/${j.slug}`));
    assert.match(jobs({ store, params: ['tuyen-dung', j.slug] }).body, new RegExp(j.title));
  }
  assert.match(jobs({ store, params: ['tuyen-dung', 'x'] }).body, /Không tìm thấy/);
});
