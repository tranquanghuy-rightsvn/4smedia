import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const fakeStorage = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const at = (iso, h = 12) => Date.parse(`${iso}T${String(h).padStart(2, '0')}:00:00+07:00`);
const mk = (storage = fakeStorage(), now = at(db.anchor)) => createStore(db, { now, storage });

test('dates shift so the demo is always current', () => {
  const s = mk(fakeStorage(), at('2026-12-07'));
  assert.equal(s.today, '2026-12-07');
  const t17 = db.tournaments.find(t => t.id === 17);
  assert.equal(s.tournament(17).startDate, '2026-12-03');
  assert.equal(t17.startDate, '2026-11-28', 'seed must not be mutated');
  assert.equal(s.footballData(17).D.tournament.startDate, '2026-12-03');
});

test('today follows Vietnam time, not UTC', () => {
  assert.equal(createStore(db, { now: Date.UTC(2026, 11, 2, 17, 30), storage: null }).today, '2026-12-03');
  assert.equal(createStore(db, { now: Date.UTC(2026, 11, 2, 16, 30), storage: null }).today, '2026-12-02');
});

test('live matches across sports', () => {
  const live = mk().matches({ state: 'live' });
  assert.ok(live.length >= 3);
  assert.ok(live.some(m => m.sport === 'bong-da') && live.some(m => m.sport !== 'bong-da'));
});

test('match states', () => {
  const s = mk();
  assert.ok(s.matches({ state: 'finished' }).every(m => m.homeScore != null || m.sets));
  assert.ok(s.matches({ state: 'upcoming' }).every(m => m.matchDate >= s.today));
});

test('override persists across stores', () => {
  const st = fakeStorage();
  const id = mk(st).matches({ tournamentId: 17 })[0].id;
  mk(st).saveMatch({ id, homeScore: 9 });
  assert.equal(mk(st).match(id).homeScore, 9);
});

test('corrupt storage is ignored', () => {
  const s = mk(fakeStorage({ '4s.overrides': '{bad', '4s.cart': 'nope' }));
  assert.equal(s.matches({}).length, mk().matches({}).length);
  assert.deepEqual(s.cart(), []);
});

test('orphan override is ignored', () => {
  const s = mk(fakeStorage({ '4s.overrides': JSON.stringify({ matches: { 999999: { homeScore: 5 } } }) }));
  assert.equal(s.match(999999), null);
});

test('added friendly gets an id >= 9000 and is listed', () => {
  const st = fakeStorage();
  const id = mk(st).addFriendly({ sport: 'bong-da', homeLabel: 'A', awayLabel: 'B', matchDate: '2026-12-10', matchTime: '18:00', pitch: 'Sân 1' });
  assert.ok(id >= 9000);
  const s = mk(st);
  assert.ok(s.matches({ friendly: true }).some(m => m.id === id));
  assert.equal(s.match(id).matchDate, '2026-12-10', 'admin dates are absolute');
  assert.equal(s.match(424242), null);
});

test('cart clamps and drops unknown products', () => {
  const st = fakeStorage({ '4s.cart': JSON.stringify([{ id: 1, qty: 2 }, { id: 9999, qty: 1 }]) });
  const s = mk(st);
  assert.deepEqual(s.cart().map(l => l.product.id), [1]);
  s.cartSet(2, -3); assert.equal(s.cart().find(l => l.product.id === 2).qty, 1);
  s.cartSet(2, 'x'); assert.equal(s.cart().find(l => l.product.id === 2).qty, 1);
  s.cartSet(2, 500); assert.equal(s.cart().find(l => l.product.id === 2).qty, 99);
  s.cartSet(2, 0); assert.equal(s.cart().find(l => l.product.id === 2), undefined);
  const p1 = db.products.find(p => p.id === 1);
  assert.equal(s.cartTotal(), 2 * (p1.salePrice ?? p1.price));
});

test('set-sport standings: wins then set difference, friendlies excluded', () => {
  const s = mk();
  const rows = s.standings(201);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    assert.ok(a.won > b.won || (a.won === b.won && a.diff >= b.diff));
  }
  const played = rows.reduce((n, r) => n + r.played, 0) / 2;
  assert.equal(played, s.matches({ tournamentId: 201, state: 'finished' }).length);
});

test('placeOrder returns a code, clears cart, records order', () => {
  const st = fakeStorage();
  const s = mk(st);
  s.cartAdd(1, 2);
  const o = s.placeOrder({ name: 'Khách', phone: '0905000000', address: 'Đà Nẵng', pay: 'cod' });
  assert.match(o.code, /^4S\d{6}$/);
  assert.deepEqual(s.cart(), []);
  assert.equal(mk(st).orders()[0].code, o.code);
});

test('admin login and reset', () => {
  const st = fakeStorage();
  const s = mk(st);
  assert.equal(s.adminLogin('admin', 'x'), false);
  assert.equal(s.isAdmin(), false);
  assert.equal(s.adminLogin('admin', '4smedia'), true);
  assert.equal(mk(st).isAdmin(), true);
  const id = s.matches({})[0].id;
  s.saveMatch({ id, homeScore: 42 });
  s.resetDemo();
  assert.notEqual(mk(st).match(id).homeScore, 42);
});
