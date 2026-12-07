import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { view, readMatchForm } from '../../assets/js/pages/admin.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const mk = () => createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: mem() });

test('logged out shows login form', () => {
  assert.match(view({ store: mk() }).body, /data-adm-login/);
});

test('wrong password is rejected', () => {
  const s = mk();
  assert.equal(s.adminLogin('admin', 'x'), false);
  assert.match(view({ store: s }).body, /data-adm-login/);
});

test('after login the match table lists a known match', () => {
  const s = mk();
  assert.equal(s.adminLogin('admin', '4smedia'), true);
  const body = view({ store: s, state: { filter: { tid: '17' } } }).body;
  assert.match(body, /data-row="194"/);
  assert.match(view({ store: s, state: { edit: 5000 } }).body, /Tỉ số set/);
});

test('drawer form round-trips into saveMatch', () => {
  const s = mk(); s.adminLogin('admin', '4smedia');
  const m = s.match(194), fd = new FormData();
  for (const [k, v] of Object.entries({ status: 'Đã kết thúc', homeScore: '3', awayScore: '1', ht0: '1', ht1: '0', matchDate: m.matchDate, matchTime: '19:00', pitch: 'Sân 6C', youtubeUrl: '', photosUrl: 'https://drive.google.com/x', cardsOn: 'on', hy: '2', ay: '0', hr: '0', ar: '1' })) fd.set(k, v);
  assert.ok(s.saveMatch(readMatchForm(fd, m)));
  const n = s.match(194);
  assert.equal(n.homeScore, 3); assert.deepEqual(n.ht, [1, 0]); assert.equal(n.live, false);
  assert.deepEqual(n.cards, { home: { y: 2, r: 0 }, away: { y: 0, r: 1 } });
  assert.equal(n.photosUrl, 'https://drive.google.com/x'); assert.equal(n.youtubeUrl, null);
});
