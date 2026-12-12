// Prints imgts URLs derived from ids in standings/players data (one per line).
import fs from 'node:fs';
const R = new URL('../data/', import.meta.url).pathname;
const S = JSON.parse(fs.readFileSync(R+'standings.json')), P = JSON.parse(fs.readFileSync(R+'players.json'));
const B = 'https://imgts.sportpulseapiz.com/football/', u = new Set([B+'team/default/image/small', B+'competition/default-league/image/small']);
const add = (t, id) => id && u.add(`${B}${t}/${id}/image/small`);
for (const [, , cid] of S.comps) add('competition', cid);
for (const s of Object.values(S.st)) for (const t of s.tables) for (const r of t.rows) { add('team', r.t); add('team', r.nx?.[0]); }
for (const list of [P.value, P.transfer, P.salary, ...Object.values(P.scorer)]) for (const p of list) {
  add('player', p.id); add('team', p.tid); add('country', p.cid); add('team', p.from?.[0]); add('team', p.to?.[0]); }
console.log([...u].join('\n'));
