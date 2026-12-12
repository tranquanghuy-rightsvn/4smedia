import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const db = JSON.parse(readFileSync(new URL('assets/data/db.json', root)));
const allMatches = () => [...db.tournaments.flatMap(t => t.D?.matches || []), ...db.friendlies];

test('4 sports in order', () => {
  assert.deepEqual(db.sports.map(s => s.slug), ['bong-da', 'pickleball', 'tennis', 'bong-chuyen']);
  assert.equal(db.anchor, '2026-12-02');
});

test('football tournaments kept with team counts', () => {
  const src = readdirSync(new URL('_src/seed/football/', root)).filter(f => /^t\d+\.json$/.test(f));
  assert.equal(src.length, 10);
  for (const f of src) {
    const { D } = JSON.parse(readFileSync(new URL('_src/seed/football/' + f, root)));
    const t = db.tournaments.find(x => x.id === D.tournament.id);
    assert.ok(t, 'missing ' + f);
    assert.equal(t.sport, 'bong-da');
    assert.equal(t.D.teams.length, D.teams.length);
  }
});

test('other sports present', () => {
  const n = s => db.tournaments.filter(t => t.sport === s).length;
  assert.ok(n('tennis') >= 2 && n('bong-chuyen') >= 2 && n('pickleball') >= 2);
  for (const t of db.tournaments.filter(t => t.sport === 'pickleball')) {
    assert.ok(t.watchUrl && !t.D, t.name);
    if (t.startDate <= db.anchor) assert.match(t.photosUrl, /^https:\/\/drive\.google\.com\//, t.name);
  }
  for (const t of db.tournaments.filter(t => ['tennis', 'bong-chuyen'].includes(t.sport))) {
    assert.ok(t.D.matches.every(m => m.sets === null || Array.isArray(m.sets)));
  }
});

test('live, friendlies and catalogues', () => {
  const live = allMatches().filter(m => m.live);
  assert.ok(live.length >= 3);
  assert.ok(live.some(m => m.sport === 'bong-da'));
  assert.ok(live.some(m => ['tennis', 'bong-chuyen'].includes(m.sport)));
  assert.ok(db.friendlies.length >= 6 && db.friendlies.every(m => m.friendly && m.tournamentId === null));
  assert.ok(db.products.length >= 12 && db.jobs.length >= 4 && db.highlights.length >= 8 && db.banners.length >= 2);
});

test('finished matches with video have drive photos', () => {
  for (const m of allMatches()) {
    if (m.status === 'Đã kết thúc' && m.youtubeUrl) assert.match(m.photosUrl || '', /^https:\/\/drive\.google\.com\//, 'match ' + m.id);
  }
});

test('every match has sport and the new fields', () => {
  for (const m of allMatches()) {
    for (const k of ['sport', 'tournamentId', 'friendly', 'photosUrl', 'ht', 'sets', 'cards', 'live']) assert.ok(k in m, `${m.id} lacks ${k}`);
  }
});
