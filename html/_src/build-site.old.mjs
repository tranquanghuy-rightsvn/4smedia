// Static build: pre-renders every concrete route to <path>/index.html plus a 404.html shell.
// Run: node _src/build-db.mjs && node _src/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../assets/js/store.js';
import { layout } from '../assets/js/ui/layout.js';
import { resolve, fullTitle, DESC } from '../assets/js/routes.js';
import { model, TAB_SLUG } from '../assets/js/render.js';
import { esc } from '../assets/js/html.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://4smedia.vn';
const db = JSON.parse(readFileSync(join(ROOT, 'assets/data/db.json'), 'utf8'));
const store = createStore(db, { now: Date.parse(db.anchor + 'T12:00:00+07:00'), storage: null });

const FONTS = ['BarlowCondensed-700-latin', 'BeVietnamPro-400-latin', 'BeVietnamPro-400-vietnamese'];
function page(path, view) {
  const title = fullTitle(view.title), desc = view.description || (view.title ? `${view.title} – ${DESC}` : DESC);
  const canon = SITE + (path === '/' ? '/' : path + '/');
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a2e20">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="4S Media">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${SITE}/assets/img/4smedia-logo.png">
<link rel="icon" href="/assets/img/4s-mark.webp">
${FONTS.map(f => `<link rel="preload" href="/assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="preload" href="/assets/data/db.json" as="fetch" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<script type="module" src="/assets/js/router.js"></script>
</head>
<body>
<div id="shell">${view.body == null ? '' : layout({ active: view.active ?? path, sport: view.sport, store }, view.body)}</div>
</body>
</html>
`;
}

// ---- route list ----
const paths = new Set(['/', '/lich-thi-dau', '/ket-qua', '/bang-xep-hang', '/giao-huu', '/highlight', '/truyen-thong',
  '/giai-dau', '/cau-lac-bo', '/shop', '/shop/gio-hang', '/shop/thanh-toan', '/shop/dat-hang-thanh-cong',
  '/tuyen-dung', '/quan-tri', '/dang-nhap', '/dang-ky', '/quen-mat-khau']);
for (const s of store.sports) paths.add('/the-thao/' + s.slug);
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
writeFileSync(join(ROOT, '404.html'), page('/404', { title: 'Đang tải', body: null }).replace(/<link rel="canonical"[^>]*>\n/, ''));

// ---- prune stale generated pages ----
const KEEP = new Set(['assets', '_src', '.git', '.impeccable', '.superpowers', '.vercel', 'node_modules']);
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
