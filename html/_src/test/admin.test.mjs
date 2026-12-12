import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, teamStats } from '../../assets/js/store.js';
import { view, readMatchForm, cleanUrl } from '../../assets/js/pages/admin.js';
import { model } from '../../assets/js/render.js';

const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const mk = () => createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: mem() });
const user = role => ({ user: { email: 'a@b.vn', role }, filter: {} });
const tabs = body => [...body.matchAll(/<a href="#([\w-]+)"/g)].map(m => m[1]);

test('logged out shows the OTP login form', () => {
  const body = view({ store: mk() }).body;
  assert.match(body, /data-adm-login/);
  assert.match(body, /Gửi mã đăng nhập/);
  assert.match(view({ store: mk(), state: { step: 'code', email: 'x@y.vn' } }).body, /one-time-code/);
});

test('tabs follow the role', () => {
  const s = mk();
  assert.deepEqual(tabs(view({ store: s, state: user('editor') }).body), ['tran-dau', 'pickleball', 'tin-tuc']);
  assert.deepEqual(tabs(view({ store: s, state: user('admin') }).body), ['tran-dau', 'pickleball', 'giai-dau', 'shop', 'don-hang', 'tuyen-dung', 'highlight', 'banner', 'tin-tuc']);
  assert.ok(tabs(view({ store: s, state: user('root') }).body).includes('tai-khoan'));
  assert.doesNotMatch(view({ store: s, state: user('editor') }).body, /data-new-match|data-del-match/);
  assert.match(view({ store: s, state: user('admin') }).body, /data-new-match/);
});

test('editor sees a known match; football drawer has scorer rows, sets drawer has sets, friendly has neither cards nor scorers', () => {
  const s = mk();
  assert.match(view({ store: s, state: { ...user('editor'), filter: { tid: '17' } } }).body, /data-row="194"/);
  const fb = s.matches({ tournamentId: 17, state: 'finished' }).find(m => s.matchEvents(m.id).length);
  const d = view({ store: s, state: { ...user('editor'), edit: fb.id } }).body;
  assert.match(d, /Bàn thắng và thẻ phạt/);
  assert.equal((d.match(/data-ev>/g) || []).length, s.matchEvents(fb.id).length);
  assert.match(view({ store: s, state: { ...user('editor'), edit: 5000 } }).body, /Tỉ số set/);
  const fr = s.matches({ friendly: true })[0];
  const f = view({ store: s, state: { ...user('editor'), edit: fr.id } }).body;
  assert.doesNotMatch(f, /Bàn thắng và thẻ phạt|Thẻ vàng/);
  assert.match(f, /không có thẻ/);
});

test('drawer form round-trips: score, scorers and cards per player', () => {
  const s = mk(), m = s.match(194), fd = new FormData();
  for (const [k, v] of Object.entries({ status: 'Đã kết thúc', homeScore: '2', awayScore: '1', ht0: '1', ht1: '0', matchDate: m.matchDate, matchTime: '19:00', pitch: 'Sân 6C', youtubeUrl: '', photosUrl: 'https://drive.google.com/x' })) fd.set(k, v);
  for (const [t, sd, n, num] of [['goal', 'home', 'Văn A', '9'], ['goal', 'home', 'Văn A', '9'], ['goal', 'away', 'Thị B', ''], ['yellow', 'away', 'Thị B', ''], ['red', 'home', 'C', '4']]) {
    fd.append('ev_type', t); fd.append('ev_side', sd); fd.append('ev_name', n); fd.append('ev_num', num); fd.append('ev_min', '');
  }
  const p = readMatchForm(fd, m);
  assert.equal(p.events.length, 5);
  assert.ok(s.saveMatch(p));
  const n = s.match(194);
  assert.equal(n.homeScore, 2); assert.deepEqual(n.ht, [1, 0]); assert.equal(n.live, false);
  assert.deepEqual(n.cards, { home: { y: 0, r: 1 }, away: { y: 1, r: 0 } });
  assert.equal(n.photosUrl, 'https://drive.google.com/x'); assert.equal(n.youtubeUrl, null);
  const { D, S } = s.footballData(17);
  const top = model(D, S, { tab: 'Vua phá lưới' }).scorers.find(x => x.name === 'Văn A');
  assert.equal(top.goals, 2);
});

test('standings follow the typed scores', () => {
  const s = mk();
  const m = s.matches({ tournamentId: 17, state: 'finished' }).find(x => !/Bán kết|Chung kết|Tranh hạng/.test(x.round));
  const before = s.footballData(17).D.teams.find(t => t.id === m.homeTeamId);
  const win = m.homeScore > m.awayScore;
  s.saveMatch({ id: m.id, homeScore: win ? 0 : 9, awayScore: win ? 9 : 0, status: 'Đã kết thúc' });
  const after = s.footballData(17).D.teams.find(t => t.id === m.homeTeamId);
  assert.notEqual(after.points, before.points);
  assert.equal(after.played, before.played);
});

test('teamStats matches the seeded tables of every football tournament', () => {
  for (const t of db.tournaments.filter(x => x.sport === 'bong-da')) {
    const got = teamStats(t.D.teams, t.D.matches);
    for (const x of t.D.teams) {
      const g = got.find(y => y.id === x.id);
      assert.deepEqual([g.played, g.won, g.drawn, g.lost, g.goalsFor, g.goalsAgainst, g.points], [x.played, x.won, x.drawn, x.lost, x.goalsFor, x.goalsAgainst, x.points], `${t.id}/${x.id}`);
    }
  }
});

test('friendlies never carry cards or events', () => {
  const s = mk(), fr = s.matches({ friendly: true })[0];
  s.saveMatch({ id: fr.id, homeScore: 1, awayScore: 1, cards: { home: { y: 1, r: 0 }, away: { y: 0, r: 0 } }, events: [{ eventType: 'goal', side: 'home', playerName: 'X' }] });
  assert.equal(s.match(fr.id).cards, null);
  assert.deepEqual(s.matchEvents(fr.id), []);
});

test('saving without touching the date keeps it floating', () => {
  const s = mk(), m = s.matches({ state: 'upcoming' })[0];
  const fd = new FormData(); fd.set('status', 'Sắp diễn ra'); fd.set('matchDate', m.matchDate); fd.set('matchTime', m.matchTime || ''); fd.set('pitch', 'Sân 9');
  const p = readMatchForm(fd, m);
  assert.equal('matchDate' in p, false); assert.equal('matchTime' in p, false); assert.equal(p.pitch, 'Sân 9');
});

test('only http(s) links are kept', () => {
  assert.equal(cleanUrl('javascript:alert(1)'), null);
  assert.equal(cleanUrl(' https://youtu.be/x '), 'https://youtu.be/x');
  assert.equal(cleanUrl('/shop', true), '/shop');
  assert.equal(cleanUrl('//evil.com', true), null);
});

test('explicit upcoming status beats a leftover score', () => {
  const s = mk(), m = s.matches({ state: 'upcoming', sport: 'bong-da' })[0];
  s.saveMatch({ id: m.id, homeScore: 1, awayScore: 0, status: 'Sắp diễn ra' });
  assert.equal(s.matchState(s.match(m.id)), 'upcoming');
});
