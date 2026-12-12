// Collects remote image/font URLs referenced by captured data + reference CSS and stores local copies.
// Usage: node _src/tools/fetch-assets.mjs <reference.css>
import fs from 'node:fs'; import path from 'node:path';
const ROOT = new URL('../../', import.meta.url).pathname;
const files = ['_src/data/matches.json','_src/data/home.json','_src/data/standings.json','_src/data/players.json','_src/data/icons.json'].map(f=>ROOT+f);
const extra = process.argv.slice(2);
const re = /https?:\/\/(?:imgts\.sportpulseapiz\.com|static\.xoilac86xg\.cc|cdn\.xoilac86xg\.cc|cdn\.lfastcdn\.com)[^"'\s)\\]+/g;
const urls = new Set();
for (const f of [...files, ...extra]) for (const u of fs.readFileSync(f,'utf8').match(re)||[]) urls.add(u.replace(/&amp;/g,'&').trim());
// theme-relative icons used by live cards
for (const n of ['home_capa.svg','home_yellow.svg']) urls.add('https://static.xoilac86xg.cc/images/front/'+n);
export function localPath(u){
  const x = new URL(u); let p = x.pathname.replace(/^\/+/,'');
  if (x.host.startsWith('imgts')) { const m = p.match(/^([^/]+)\/([^/]+)\/([^/]+)\/image\/small$/); if (m) return `assets/img/ts/${m[1]}/${m[2]}/${m[3]}`; }
  const dir = x.host.startsWith('static') ? 'assets/static' : 'assets/img/cdn';
  return `${dir}/${p}`;
}
const MAN = ROOT+'_src/data/assets.json';
const man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN,'utf8')) : {};
const todo = [...urls].filter(u=>!man[u]);
console.log('urls', urls.size, 'todo', todo.length);
const EXT = {'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','image/svg+xml':'.svg','image/gif':'.gif'};
let fail = 0;
async function one(u){
  try {
    const r = await fetch(u, {headers:{'user-agent':'Mozilla/5.0','referer':'https://example.com/'}});
    if (!r.ok) { fail++; man[u] = null; return; }
    const buf = Buffer.from(await r.arrayBuffer());
    let lp = localPath(u); const ct = (r.headers.get('content-type')||'').split(';')[0];
    if (!path.extname(lp)) lp += EXT[ct] || '.png';
    fs.mkdirSync(path.dirname(ROOT+lp), {recursive:true}); fs.writeFileSync(ROOT+lp, buf); man[u] = '/'+lp;
  } catch { fail++; }
}
for (let i=0;i<todo.length;i+=24) { await Promise.all(todo.slice(i,i+24).map(one)); process.stdout.write('.'); }
fs.writeFileSync(MAN, JSON.stringify(man));
console.log('\nfail', fail, 'ok', Object.values(man).filter(Boolean).length);
