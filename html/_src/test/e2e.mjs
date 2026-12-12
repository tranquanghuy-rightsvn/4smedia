// End-to-end checks against the local server (node _src/dev/serve.mjs 4173).
// Run: NODE_PATH=<dir with playwright>/node_modules node _src/test/e2e.mjs
// Env: BASE (default http://localhost:4173), CHROME (browser executable), SHOTS (screenshot dir, optional).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire((process.env.NODE_PATH || '.') + '/')('playwright');

const BASE = process.env.BASE || 'http://localhost:4173';
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let failed = 0;
const ok = (name, cond, info = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); if (!cond) failed++; };

async function open(ctx, path, w = 1440) {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: w, height: 900 });
  const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Permissions policy violation/.test(m.text())) errors.push(m.text()); });
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE) && !r.url().endsWith('favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' });
  return { p, errors };
}

// 1. Every linked route answers 200 (static HTML crawl), and one page per route type renders without errors.
{
  const seen = new Set(['/']), queue = ['/'], bad = [];
  while (queue.length) {
    const path = queue.shift();
    const r = await fetch(BASE + path);
    if (r.status !== 200) { bad.push(`${r.status} ${path}`); continue; }
    const body = await r.text();
    for (const [, href] of body.matchAll(/href="(\/[^"#?]*)/g)) {
      if (href.startsWith('/assets/') || seen.has(href)) continue;
      seen.add(href); queue.push(href);
    }
  }
  ok('crawl: every internal link answers 200', !bad.length, `${seen.size} urls${bad.length ? ', bad: ' + bad.slice(0, 5).join(', ') : ''}`);
  const types = new Map();
  for (const u of seen) { const k = u.replace(/\d+/g, 'N').replace(/\/shop\/[a-z0-9-]+$/, '/shop/S').replace(/\/tuyen-dung\/.+/, '/tuyen-dung/S'); if (!types.has(k)) types.set(k, u); }
  const ctx = await browser.newContext();
  const errs = [];
  for (const u of types.values()) { const { p, errors } = await open(ctx, u); if (errors.length) errs.push(`${u}: ${errors[0]}`); await p.close(); }
  ok('render: no console/page errors', !errs.length, `${types.size} route types${errs.length ? '; ' + errs.slice(0, 4).join(' | ') : ''}`);
  await ctx.close();
}

// 2. Admin score edit shows on home and the tournament page.
{
  const ctx = await browser.newContext();
  const { p } = await open(ctx, '/quan-tri');
  await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', '4smedia'); await p.click('[data-adm-login] [type=submit]');
  await p.selectOption('[data-f=tid]', '17');
  const id = await p.getAttribute('[data-edit]', 'data-edit');
  await p.click(`[data-edit="${id}"]`);
  await p.fill('[data-save] [name=homeScore]', '7'); await p.fill('[data-save] [name=awayScore]', '7');
  await p.check('[data-save] [name=live]');
  await p.click('[data-save] [type=submit]');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const home = await p.locator(`#match-child-${id}`).first().innerText().catch(() => '');
  await p.goto(BASE + '/giai-dau/17/tran-dau/' + id, { waitUntil: 'networkidle' });
  const t = await p.locator('#view').innerText();
  ok('admin edit → home card', /7\s*[-–:]\s*7/.test(home), `match ${id}: ${home.replace(/\s+/g, ' ').slice(0, 80)}`);
  ok('admin edit → tournament page', /7\s*[-–:]\s*7/.test(t));
  await ctx.close();
}

// 3. A friendly added in admin gets a working page (served by 404.html); a fresh browser does not see it.
{
  const ctx = await browser.newContext();
  const { p } = await open(ctx, '/quan-tri');
  await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', '4smedia'); await p.click('[data-adm-login] [type=submit]');
  await p.goto(BASE + '/quan-tri#giao-huu', { waitUntil: 'networkidle' });
  await p.fill('[data-add-friendly] [name=homeLabel]', 'Đội Thử A'); await p.fill('[data-add-friendly] [name=awayLabel]', 'Đội Thử B');
  await p.fill('[data-add-friendly] [name=youtubeUrl]', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await p.click('[data-add-friendly] [type=submit]');
  await p.goto(BASE + '/giao-huu', { waitUntil: 'networkidle' });
  const listed = (await p.locator('#view').innerText()).toUpperCase().includes('ĐỘI THỬ A');
  const id = await p.evaluate(() => JSON.parse(localStorage.getItem('4s.overrides')).added.at(-1).id);
  await p.goto(`${BASE}/truc-tiep/${id}`, { waitUntil: 'networkidle' });
  const page = (await p.locator('#view').innerText()).toUpperCase();
  ok('friendly listed on /giao-huu', listed);
  ok('friendly watch page via 404.html', page.includes('ĐỘI THỬ A') && page.includes('ĐỘI THỬ B'), `/truc-tiep/${id}`);
  const fresh = await browser.newContext();
  const { p: q } = await open(fresh, `/truc-tiep/${id}`);
  ok('fresh visitor: not found', (await q.locator('#view').innerText()).toUpperCase().includes('KHÔNG TÌM THẤY TRẬN ĐẤU'));
  await fresh.close(); await ctx.close();
}

// 4. Shop checkout.
{
  const ctx = await browser.newContext();
  const { p } = await open(ctx, '/shop');
  const adds = p.locator('[data-add]');
  await adds.nth(0).click(); await adds.nth(1).click();
  await p.goto(BASE + '/shop/gio-hang', { waitUntil: 'networkidle' });
  await p.locator('[data-line] [data-step="1"]').first().click();
  const badge = Number(await p.locator('[data-cart-count]').first().innerText());
  ok('cart badge counts quantities', badge === 3, String(badge));
  await p.goto(BASE + '/shop/thanh-toan', { waitUntil: 'networkidle' });
  await p.fill('[data-checkout] [name=name]', 'Khách Demo'); await p.fill('[data-checkout] [name=phone]', '0905000000');
  await p.fill('[data-checkout] [name=address]', '12 Bạch Đằng, Đà Nẵng');
  await Promise.all([p.waitForURL(/dat-hang-thanh-cong\?ma=/), p.click('[data-checkout] [type=submit]')]);
  await p.waitForLoadState('networkidle');
  const code = new URL(p.url()).searchParams.get('ma');
  ok('checkout → success page with code', !!code && (await p.locator('#view').innerText()).includes(code), code);
  ok('cart empty after order', await p.locator('[data-cart-count]').first().isHidden());
  await p.goto(BASE + '/shop/thanh-toan', { waitUntil: 'networkidle' });
  ok('empty checkout redirects to cart', p.url().endsWith('/shop/gio-hang'));
  await ctx.close();
}

// 5. Live page embeds YouTube; 6. pickleball sport page has no match cards.
{
  const ctx = await browser.newContext();
  const { p } = await open(ctx, '/');
  const href = await p.getAttribute('.x-act-live', 'href');
  await p.goto(BASE + href, { waitUntil: 'networkidle' });
  ok('live page embeds youtube-nocookie', await p.locator('iframe[src*="youtube-nocookie.com/embed/"]').count() === 1, href);
  await p.goto(BASE + '/the-thao/pickleball', { waitUntil: 'networkidle' });
  ok('pickleball has no match cards', await p.locator('#pickleball .main-grid-match:not(.x-event-item)').count() === 0 && await p.locator('#pickleball .x-event-item').count() > 0);
  await p.goto(BASE + '/lich-thi-dau?q=ceo', { waitUntil: 'networkidle' });
  ok('header search finds matches', await p.locator('#view .main-grid-match').count() > 0);
  await ctx.close();
}

// 7. No horizontal overflow; 8. screenshots.
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => { localStorage.setItem('4s.cart', JSON.stringify([{ id: 1, qty: 1 }])); });
  const { p } = await open(ctx, '/');
  const live = await p.getAttribute('.x-act-live', 'href');
  const pages = ['/', '/giai-dau/17', '/giai-dau/201/bang-xep-hang', '/giai-dau/6/so-do-thi-dau', '/shop', '/shop/thanh-toan', '/quan-tri', live, '/ket-qua', '/tuyen-dung', '/dang-nhap'];
  const over = [];
  if (process.env.SHOTS) mkdirSync(process.env.SHOTS, { recursive: true });
  for (const w of [1440, 1024, 768, 390]) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const u of pages) {
      await p.goto(BASE + u, { waitUntil: 'networkidle' });
      const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      if (sw > iw) over.push(`${u}@${w} (${sw})`);
      if (process.env.SHOTS && (w === 1440 || w === 390)) await p.screenshot({ path: `${process.env.SHOTS}/${u.replace(/\W+/g, '_') || 'home'}-${w}.png`, fullPage: true });
    }
  }
  ok('no horizontal overflow', !over.length, over.join(', '));
  await ctx.close();
}

await browser.close();
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
