// Builds assets/css/style.css from a reference stylesheet: localizes every url(), self-hosts Google fonts.
// Usage: node _src/tools/make-css.mjs <reference.css>
import fs from 'node:fs'; import path from 'node:path';
const ROOT = new URL('../../', import.meta.url).pathname;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
const man = JSON.parse(fs.readFileSync(ROOT+'_src/data/assets.json','utf8'));
async function save(u, dir) {
  if (man[u]) return man[u];
  const r = await fetch(u, {headers:{'user-agent':UA, referer:'https://example.com/'}});
  if (!r.ok) throw new Error(u+' '+r.status);
  const name = path.basename(new URL(u).pathname);
  const lp = `${dir}/${name}`; fs.mkdirSync(ROOT+dir, {recursive:true});
  fs.writeFileSync(ROOT+lp, Buffer.from(await r.arrayBuffer())); return man[u] = '/'+lp;
}
async function localize(css, dir) {
  const urls = [...new Set([...css.matchAll(/url\(["']?(https?:[^"')]+)["']?\)/g)].map(m=>m[1]))];
  for (const u of urls) {
    const d = /\.(woff2?|ttf|otf|eot)$/.test(new URL(u).pathname) ? 'assets/fonts' : dir;
    const lp = await save(u, d); css = css.split(u).join(lp);
  }
  return css;
}
// Google fonts (latin, latin-ext, vietnamese only)
const G = 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;700&family=Oswald:wght@300;400;500;600;700&family=Raleway:wght@400;500;700&family=Roboto:ital,wght@0,300;0,400;0,500;0,700;0,900;1,400&family=Barlow:wght@400;500;600;700;800&display=swap';
let g = await (await fetch(G, {headers:{'user-agent':UA}})).text();
g = g.split(/(?=\/\* )/).filter(b => /\/\* (latin|latin-ext|vietnamese) \*\//.test(b)).join('');
g = await localize(g, 'assets/fonts');
const ref = await localize(fs.readFileSync(process.argv[2],'utf8'), 'assets/static/plugin');
const portal = fs.readFileSync(ROOT+'_src/portal.css','utf8');
const brand = fs.readFileSync(ROOT+'_src/brand.css','utf8');
fs.writeFileSync(ROOT+'assets/css/style.css', `/* 4S Media — layout styles */\n${g}\n${ref}\n${portal}\n${brand}`);
fs.writeFileSync(ROOT+'_src/data/assets.json', JSON.stringify(man));
console.log('css bytes', fs.statSync(ROOT+'assets/css/style.css').size);
