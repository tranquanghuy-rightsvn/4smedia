// node _src/build-db.mjs → assets/data/db.json (+ shop art SVGs)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import * as S from './seed/demo.mjs';
import { drawArt } from './seed/shop-art.mjs';

const root = new URL('../', import.meta.url);
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const at = n => addDays(S.ANCHOR, n);

const SHORT = {
  6: 'Cup Cafe 1987', 10: 'Liên trường THPT NK', 11: 'Doanh nhân CEO 05.AM', 12: 'O40 An Thắng', 13: 'S11 Shop Nga Anh Nguyễn',
  14: 'S7 Bảo Phương Yến', 15: 'Mobile App League', 16: 'Cựu Năng Khiếu SHB', 17: 'S7 CEO Champions Cup', 18: 'DFL S11',
};
const DEAD_VIDEOS = new Set(['6mhp3P8XSxg', 'yiKwUGpdC_k', 'TkwC1FIAyjo']);
const FB = S.VIDEOS['bong-da'];

const football = readdirSync(new URL('_src/seed/football/', root)).filter(f => /^t\d+\.json$/.test(f)).map(f => {
  const { D, S: spons, img } = JSON.parse(readFileSync(new URL('_src/seed/football/' + f, root)));
  const t = D.tournament;
  const evs = D.events || [];
  let k = 0;
  D.matches = D.matches.map(m => {
    k++;
    const vid = (m.youtubeUrl || '').split('v=')[1];
    const youtubeUrl = vid && DEAD_VIDEOS.has(vid) ? `https://www.youtube.com/watch?v=${FB[k % FB.length]}` : m.youtubeUrl;
    const done = m.status === 'Đã kết thúc';
    const me = evs.filter(e => e.matchId === m.id);
    const count = (team, type) => me.filter(e => e.teamId === team && e.eventType === type).length;
    const hasCards = me.some(e => e.eventType === 'yellow' || e.eventType === 'red');
    const out = {
      ...m, sport: 'bong-da', tournamentId: t.id, friendly: false, live: false, sets: null, youtubeUrl,
      photosUrl: done && (youtubeUrl || k % 3 === 0) ? S.drive() : null,
      ht: done && m.homeScore != null && k % 2 === 0 ? [Math.floor(m.homeScore / 2), Math.floor(m.awayScore / 2)] : null,
      cards: done && hasCards ? { home: { y: count(m.homeTeamId, 'yellow'), r: count(m.homeTeamId, 'red') }, away: { y: count(m.awayTeamId, 'yellow'), r: count(m.awayTeamId, 'red') } } : null,
    };
    return out;
  });
  // Demo liveliness: the first two t17 fixtures on the anchor day are in play; near fixtures get a stream link.
  if (t.id === 17) {
    const today = D.matches.filter(m => m.matchDate === S.ANCHOR);
    today.slice(0, 2).forEach((m, i) => Object.assign(m, { live: true, status: 'Đang diễn ra', homeScore: [1, 0][i], awayScore: [0, 0][i], ht: [[1, 0], [0, 0]][i], youtubeUrl: `https://www.youtube.com/watch?v=${FB[i]}` }));
  }
  D.matches.forEach((m, i) => { if (!m.youtubeUrl && m.status !== 'Đã kết thúc' && m.matchDate >= S.ANCHOR && m.matchDate <= at(3)) m.youtubeUrl = `https://www.youtube.com/watch?v=${FB[i % FB.length]}`; });
  return {
    id: t.id, sport: 'bong-da', name: t.name, short: SHORT[t.id] || t.name, venue: t.venue, startDate: t.startDate, endDate: t.endDate, format: t.format,
    cover: img[`/api/tournament-images/${t.id}?type=cover`] || null, logo: img[`/api/tournament-images/${t.id}?type=logo`] || null,
    D, S: spons, img,
  };
}).sort((a, b) => b.startDate.localeCompare(a.startDate));

const dated = m => { const { day, ...r } = m; return { ...r, matchDate: at(day) }; };
const setT = S.SET_TOURNAMENTS.map(({ startDay, endDay, D, ...t }) => ({ ...t, startDate: at(startDay), endDate: at(endDay), D: { teams: D.teams, matches: D.matches.map(dated) } }));
const pickle = S.PICKLEBALL.map(({ startDay, endDay, ...t }) => ({ ...t, startDate: at(startDay), endDate: at(endDay) }));

const db = {
  anchor: S.ANCHOR,
  admin: S.ADMIN,
  sports: S.SPORTS,
  tournaments: [...football, ...setT, ...pickle].map(t => {
    const local = kind => readdirSync(new URL('assets/img/tournaments/', root)).find(f => f.startsWith(`${t.id}-${kind}.`));
    const c = local('cover'), l = local('logo');
    return { ...t, cover: t.cover || (c && `/assets/img/tournaments/${c}`), logo: t.logo || (l && `/assets/img/tournaments/${l}`) };
  }),
  friendlies: S.FRIENDLIES.map(dated),
  highlights: S.HIGHLIGHTS.map(({ day, ...h }) => ({ ...h, date: at(day) })),
  products: S.PRODUCTS.map(({ art, ...p }) => p),
  jobs: S.JOBS,
  banners: S.BANNERS.map(({ art, ...b }) => b),
};

mkdirSync(new URL('assets/img/shop/', root), { recursive: true });
for (const art of new Set(S.BANNERS.map(b => b.art).filter(Boolean))) writeFileSync(new URL(`assets/img/shop/${art}.svg`, root), drawArt(art));
writeFileSync(new URL('assets/data/db.json', root), JSON.stringify(db));
console.log('db.json', db.tournaments.length, 'tournaments,', db.friendlies.length, 'friendlies,', db.products.length, 'products');
