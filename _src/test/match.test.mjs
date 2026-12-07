import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { matchCard } from '../../assets/js/ui/match.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
const base = store.match(190);

test('finished match with video and photos links to replay and drive', () => {
  const out = matchCard({ ...base, youtubeUrl: 'https://www.youtube.com/watch?v=abc', photosUrl: 'https://drive.google.com/x' }, store);
  assert.match(out, /href="\/truc-tiep\/190"[^>]*>[\s\S]*?Xem lại/);
  assert.match(out, /href="https:\/\/drive\.google\.com\/x" target="_blank" rel="noopener"/);
  assert.match(out, /3 - 0/);
});

test('no video and no photos: no empty links, no buttons', () => {
  const out = matchCard({ ...base, youtubeUrl: null, photosUrl: null }, store);
  assert.doesNotMatch(out, /href=""|href="#"/);
  assert.doesNotMatch(out, /Xem lại|Ảnh trận|Xem live/);
});

test('live match shows LIVE and a watch button', () => {
  const live = store.matches({ state: 'live', sport: 'bong-da' }).find(m => m.youtubeUrl);
  const out = matchCard(live, store);
  assert.match(out, /LIVE/);
  assert.match(out, new RegExp(`href="/truc-tiep/${live.id}"[^>]*>[\\s\\S]*?Xem live`));
});

test('tennis shows sets won and per-set scores', () => {
  const m = { ...store.match(5000), sets: [[6, 4], [3, 6], [7, 5]] };
  const out = matchCard(m, store);
  assert.match(out, /2 - 1/);
  assert.match(out, /6-4 3-6 7-5/);
});

test('cards are optional', () => {
  assert.doesNotMatch(matchCard({ ...base, cards: null }, store), /mc-cards/);
  assert.match(matchCard(base, store), /mc-cards/);
});

test('friendly is labelled', () => {
  assert.match(matchCard(store.match(7000), store), /Giao hữu/);
});

test('upcoming shows VS', () => {
  const up = store.matches({ state: 'upcoming' })[0];
  assert.match(matchCard(up, store), />VS</);
});
