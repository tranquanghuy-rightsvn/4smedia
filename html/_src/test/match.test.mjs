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
  assert.match(out, /class="main-grid-match /);
  assert.match(out, /href="\/truc-tiep\/190"[^>]*>[\s\S]*?Xem lại/);
  assert.match(out, /href="https:\/\/drive\.google\.com\/x" target="_blank" rel="noopener"/);
  assert.match(out, /data-rendered-home-score="\d+" data-rendered-away-score="\d+"/);
});

test('no video and no photos: no empty links, no buttons', () => {
  const out = matchCard({ ...base, youtubeUrl: null, photosUrl: null }, store);
  assert.doesNotMatch(out, /href=""|href="#"/);
  assert.doesNotMatch(out, /Xem lại|Ảnh trận|Xem live/);
});

test('live match shows elapsed tab and a watch button', () => {
  const evening = createStore(db, { now: Date.parse(db.anchor + 'T18:45:00+07:00'), storage: null });
  const live = evening.matches({ state: 'live', sport: 'bong-da' }).find(m => m.youtubeUrl);
  const out = matchCard(live, evening);
  assert.match(out, /gmd-elapsed-wrapper icon-haflt" style=""/);
  assert.match(out, new RegExp(`href="/truc-tiep/${live.id}"[^>]*>[\\s\\S]*?Xem live`));
});

test('tennis shows sets won and per-set board', () => {
  const m = { ...store.match(5000), sets: [[6, 4], [3, 6], [7, 5]] };
  const out = matchCard(m, store);
  assert.match(out, /data-rendered-home-score="2" data-rendered-away-score="1"/);
  assert.match(out, /t-incident-tennis/);
});

test('red/yellow cards are optional', () => {
  assert.doesNotMatch(matchCard({ ...base, cards: null }, store), /x-redcard/);
  assert.match(matchCard({ ...base, cards: { home: { y: 1, r: 1 }, away: { y: 2, r: 0 } } }, store), /x-redcard|home_yellow/);
});

test('friendly is labelled', () => {
  assert.match(matchCard(store.match(7000), store), /Giao hữu/);
});

test('upcoming shows VS', () => {
  const up = store.matches({ state: 'upcoming' })[0];
  assert.match(matchCard(up, store), />\s*VS\s*</);
});

import { ytId, playerSrc, view as liveView } from '../../assets/js/pages/live.js';

test('ytId parses the four URL forms', () => {
  for (const u of ['https://www.youtube.com/watch?v=abcDEF12345&t=3', 'https://youtu.be/abcDEF12345', 'https://www.youtube.com/live/abcDEF12345?si=x', 'https://www.youtube.com/embed/abcDEF12345'])
    assert.equal(ytId(u), 'abcDEF12345', u);
  assert.equal(ytId('https://example.com'), null);
});

test('watch page embeds nocookie player', () => {
  const out = liveView({ store, params: ['truc-tiep', '190'] }).body;
  assert.match(out, /<iframe[^>]+src="https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?[^"]*"[^>]*allowfullscreen/);
  assert.match(out, /title="/);
});

test('player autoplays; only a replay starts at minute 5', () => {
  for (const st of ['live', 'upcoming', 'finished']) assert.match(playerSrc('abcDEF12345', st), /\?autoplay=1&mute=1/);
  assert.match(playerSrc('abcDEF12345', 'finished'), /&start=300$/);
  assert.doesNotMatch(playerSrc('abcDEF12345', 'live'), /start=/);
  assert.doesNotMatch(playerSrc('abcDEF12345', 'upcoming'), /start=/);
});

test('watch page without video shows fallback', () => {
  const s = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });
  s.saveMatch({ id: 190, youtubeUrl: null });
  const out = liveView({ store: s, params: ['truc-tiep', '190'] }).body;
  assert.match(out, /Trận đấu chưa có link phát sóng/);
  assert.doesNotMatch(out, /<iframe/);
});

test('unknown match id renders not-found', () => {
  const out = liveView({ store, params: ['truc-tiep', '9001'] }).body;
  assert.match(out, /Không tìm thấy trận đấu/);
  assert.match(out, /href="\/"/);
});
