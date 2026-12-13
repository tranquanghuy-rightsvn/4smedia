// Static build: pre-renders every concrete route to <path>/index.html plus a 404.html shell.
// Run: node html/_src/build.mjs            (data: html/assets/data/db.json, news: data/news*.json)
//      DB_URL=https://4smedia.vn/api/db node html/_src/build.mjs   (pre-render from live D1 data)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../assets/js/store.js';
import { layout } from '../assets/js/ui/layout.js';
import { resolve, fullTitle, DESC } from '../assets/js/routes.js';
import { model, TAB_SLUG } from '../assets/js/render.js';
import { esc } from '../assets/js/tpl.js';
import { CMS_URL, SITE } from '../assets/js/config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, '..', 'data');
const readJSON = (p, fallback) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; } };

let db = readJSON(join(ROOT, 'assets/data/db.json'));
// Cloudflare Workers Builds sets WORKERS_CI: pre-render from the live D1 data, not the demo file.
const DB_URL = process.env.DB_URL || (process.env.WORKERS_CI ? 'https://4smedia.web100-vn.workers.dev/api/db' : '');
if (DB_URL) {
  try { const r = await fetch(DB_URL); if (!r.ok) throw new Error(r.status); db = await r.json(); console.log('data from', DB_URL); }
  catch (e) { console.warn(`DB_URL không đọc được (${e.message}), dùng assets/data/db.json`); }
}
// News from the GAS CMS: data/news.json (list, newest first) + data/news/<slug>.json (full article).
const SLUG = /^[a-z0-9-]{1,100}$/;
const newsList = readJSON(join(DATA, 'news.json'), []).filter(a => a && SLUG.test(a.slug || ''));
// CMS fields (gas/Code.js savePost): cover = "<slug>-cover.jpg" in html/images/, content_html.
const imgPath = c => (!c ? '' : /^(https?:)?\//.test(c) ? c : '/images/' + c);
const meta = a => ({ slug: a.slug, title: a.title, description: a.description || '', cover: imgPath(a.cover), date: a.date });
const news = newsList.map(a => { const d = { ...a, ...readJSON(join(DATA, 'news', a.slug + '.json'), {}) }; return { ...meta({ ...d, slug: a.slug }), content: d.content_html ?? d.content ?? '' }; });
writeFileSync(join(ROOT, 'assets/data/news.json'), JSON.stringify(newsList.map(meta)));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null, news });

function page(path, view) {
  const title = fullTitle(view.title), desc = view.description || (view.title ? `${view.title} – ${DESC}` : DESC);
  const canon = SITE + (path === '/' ? '/' : path + '/');
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#151515">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="4S Media">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${view.image ? (view.image.startsWith('http') ? view.image : SITE + view.image) : SITE + '/assets/brand/logo.png'}">
<link rel="icon" href="/assets/brand/4s-mark.png">
<link rel="preload" href="/assets/data/db.json" as="fetch" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/app.css">
<script type="module" src="/assets/js/router.js"></script>
</head>
<body class="home page-template-default page app-data">
<div id="app"><div id="shell">${view.body == null ? '' : layout({ active: view.active ?? path, sport: view.sport || '', home: view.home, store }, view.body)}</div></div>
</body>
</html>
`;
}

// ---- route list ----
const paths = new Set(['/', '/lich-thi-dau', '/bang-xep-hang', '/highlight', '/anh', '/truyen-thong', '/tin-tuc',
  '/giai-dau', '/shop', '/shop/gio-hang', '/shop/thanh-toan', '/shop/dat-hang-thanh-cong',
  '/tuyen-dung', '/quan-tri', '/dang-nhap', '/dang-ky', '/quen-mat-khau']);
for (const s of store.sports) if (s.slug !== 'bong-da') paths.add('/the-thao/' + s.slug);
paths.add('/the-thao/bong-da');
for (const t of store.tournaments()) {
  const b = '/giai-dau/' + t.id;
  paths.add(b);
  if (t.format === 'sets') { paths.add(b + '/bang-xep-hang'); paths.add(b + '/thong-tin'); }
  if (!t.D?.tournament) continue;
  const { D, S } = store.footballData(t.id);
  for (const tab of model(D, S, { tab: 'Lịch thi đấu' }).tabs) paths.add(b + '/' + TAB_SLUG[tab]);
  for (const m of D.matches) paths.add(`${b}/tran-dau/${m.id}`);
  if (D.teamListVisible) {
    for (const tm of D.teams) paths.add(`${b}/doi-bong/${tm.id}`);
    for (const p of D.players || []) paths.add(`${b}/cau-thu/${p.id}`);
  }
}
for (const m of store.matches({})) paths.add('/truc-tiep/' + m.id);
for (const p of store.products()) paths.add('/shop/' + p.slug);
for (const j of store.jobs()) paths.add('/tuyen-dung/' + j.slug);
for (const a of store.news()) paths.add('/tin-tuc/' + a.slug);

// ---- write ----
const written = new Set();
let redirects = 0;
for (const path of paths) {
  const { view } = resolve(store, path);
  const out = join(ROOT, path, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  // Redirecting views (empty-cart checkout) ship an empty shell; the router decides in the browser.
  writeFileSync(out, page(path, view.redirect ? { title: 'Thanh toán', body: null } : view));
  if (view.redirect) redirects++;
  written.add(out);
}
// /quan-tri/tin-tuc: the GAS CMS embedded on our domain (pattern of the free-cms-static-site-pipeline skill).
const cms = join(ROOT, 'quan-tri/tin-tuc/index.html');
mkdirSync(dirname(cms), { recursive: true });
writeFileSync(cms, readFileSync(join(ROOT, '_src/cms-embed.html'), 'utf8').replace('__CMS_URL__', CMS_URL));
written.add(cms);
writeFileSync(join(ROOT, '404.html'), page('/404', { title: 'Đang tải', body: null }).replace(/<link rel="canonical"[^>]*>\n/, ''));

// ---- prune stale generated pages ----
const KEEP = new Set(['assets', '_src', 'images', 'vendor', '.git', '.impeccable', '.superpowers', '.vercel', 'node_modules']);
let pruned = 0;
function walk(dir, top) {
  for (const name of readdirSync(dir)) {
    if (top && KEEP.has(name)) continue;
    const p = join(dir, name);
    if (!statSync(p).isDirectory()) continue;
    const idx = join(p, 'index.html');
    try { statSync(idx); if (!written.has(idx)) { rmSync(idx); pruned++; } } catch { /* no index */ }
    walk(p, false);
    if (!readdirSync(p).length) rmSync(p, { recursive: true });
  }
}
walk(ROOT, true);
console.log(`built ${written.size} pages (+404.html), ${redirects} client-redirect shells, pruned ${pruned}`);
