# 4S Media Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild 4smedia as a multi-sport portal laid out like xoilac (live, scores, highlights, standings, shop, jobs, admin). Every page renders from one demo database that admin edits and the cart can change in the browser.

**Architecture:** `assets/data/db.json` is the seed database. `assets/js/store.js` loads it, shifts all dates so the demo is always "now", applies localStorage overrides, and answers queries. Page renderers are pure ES modules returning HTML strings. Node uses them at build time to prerender every URL into `index.html` (for SEO), and the browser reruns them through `assets/js/router.js` so overrides and interactions show up. `404.html` is the same shell, so URLs created in admin still resolve.

**Tech Stack:** Plain HTML/CSS/ES modules, Node ≥ 20 (`node:test`, `node:fs`) for build and unit tests, Playwright (installed outside the repo, in the scratch tool dir) for E2E and screenshots.

**Spec:** `_src/docs/2026-12-07-4smedia-portal-design.md`

## Global Constraints

- Plain HTML/CSS/JS only, no framework, no runtime deps. The site runs on any static host (currently Vercel).
- No `node_modules`, `package.json` or lockfile in the repo. All build and test code lives in `_src/`.
- Keep the existing URLs: `/`, `/giai-dau`, `/giai-dau/{id}[/{tab}]`, `/giai-dau/{id}/tran-dau/{m}`, `/giai-dau/{id}/doi-bong/{t}`, `/giai-dau/{id}/cau-thu/{p}`, `/lich-thi-dau`, `/bang-xep-hang`, `/truyen-thong`, `/cau-lac-bo`, `/dang-nhap`, `/dang-ky`, `/quen-mat-khau`.
- New URLs:
  - `/truc-tiep/{matchId}`
  - `/the-thao/{bong-da|pickleball|tennis|bong-chuyen}`
  - `/giao-huu`, `/highlight`, `/ket-qua`
  - `/shop`, `/shop/{slug}`, `/shop/gio-hang`, `/shop/thanh-toan`, `/shop/dat-hang-thanh-cong`
  - `/tuyen-dung`, `/tuyen-dung/{slug}`
  - `/quan-tri`
- Sports, in this order: Bóng đá, Pickleball, Tennis, Bóng chuyền.
- Brand is 4S Media; the slogan is "Trọn vẹn từng khoảnh khắc".
- DESIGN.md rules:
  - Barlow Condensed for scoreboard text, Be Vietnam Pro for UI.
  - Light content ground and green floodlit frame (header, footer, docks).
  - Red only for live and errors, gold only for active or leader.
  - Hairline `var(--line)` borders on large blocks.
  - No shadows, glow, emoji or decorative gradients (image scrims are allowed); icons are SVG.
- No betting or odds content. Do not copy xoilac's assets or copy; mimic layout only.
- "Today" is the Asia/Ho_Chi_Minh date.
- Seed anchor date: `2026-12-02`. On load, store.js shifts every date by (today − anchor) days.
- localStorage keys: `4s.overrides`, `4s.cart`, `4s.orders`, `4s.admin`.
- Cards (yellow and red) are optional: show them only when the match has them.
- Pickleball tournaments have no matches. They show info plus a watch link and a photos link.
- Tennis and volleyball scores are `sets: [[a,b],…]`. Cards show sets won, and the line below shows per-set scores. Standings sort by wins, then set difference.
- Friendlies (`friendly: true`) belong to no tournament and never count in standings.
- Responsive check at 1440, 1024, 768 and 390, with no horizontal overflow.

## Review Focus

1. **Corrupt or old localStorage** (invalid JSON, or an override for a match id that no longer exists): store ignores the bad parts and the site still renders. Test in Task 2.
2. **Admin-created URL opened in a browser without that override** (e.g. `/truc-tiep/9001`): shows the "Không tìm thấy" page with a link home, no JS error. Tests in Task 2 and Task 10.
3. **Match without `youtubeUrl` or `photosUrl`:** no "Xem live", "Xem lại" or "Ảnh" button is rendered, and never `href=""` or `#`. Test in Task 4.
4. **Cart edge cases:**
   - quantity typed as 0, negative or text → clamped to 1–99 (0 removes)
   - a product id no longer in the db → dropped
   - checkout with an empty cart → redirect to `/shop/gio-hang`

   Tests in Tasks 2 and 8.
5. **Day boundary:** with the clock at 23:30 or 00:10 Asia/Ho_Chi_Minh, "today" and live status follow Vietnam time, not UTC. Test in Task 2.

---

## File Structure

| File | Responsibility |
|---|---|
| `_src/build-db.mjs` | Reads `assets/data/t*.json` and `_src/seed/*.mjs`, then writes `assets/data/db.json` |
| `_src/seed/demo.mjs` | Hand-written demo data: tennis, volleyball and pickleball tournaments, friendlies, highlights, products, jobs, banners, photo links, live flags |
| `_src/build.mjs` | Imports `assets/js/pages/*.js` and writes `index.html` for every route, plus `404.html` |
| `_src/test/*.test.mjs` | `node --test` unit tests for store and renderers |
| `_src/test/e2e.mjs` | Playwright flows and screenshots. Run with `NODE_PATH` pointing at the scratch playwright |
| `assets/js/store.js` | Load, date shift, status, overrides, queries, cart, orders |
| `assets/js/html.js` | Tiny helpers: `esc`, `h`, `icon`, `fmtDate`, `money`. Re-exports the existing `icon` paths from `render.js` |
| `assets/js/ui/layout.js` | Top bar, sport tabs, ad banners, footer, mobile dock: `layout({active, sport, title}, body)` |
| `assets/js/ui/match.js` | `matchCard(m, ctx)`, `matchSlider(list)`, `scoreLine(m)` |
| `assets/js/pages/*.js` | One module per page family, each exporting `routes` and `view(ctx)` |
| `assets/js/router.js` | Browser entry. Picks the route, renders into `#app`, wires events |
| `assets/js/render.js` | Kept: football tournament model and tab bodies (standings, scorers, cards, bracket). Header and page chrome are removed from `page()` |
| `assets/css/style.css` | Fonts and tokens plus the new layout. The old `hx-*` and `v2-*` rules are removed |

Deleted at the end: `assets/js/app.js`, `main.js` and `data.js`, plus old per-tournament `assets/data/t*.json` (folded into `db.json`).

---

### Task 1: Demo database

**Files:**
- Create: `_src/build-db.mjs`, `_src/seed/demo.mjs`, `assets/data/db.json`
- Test: `_src/test/db.test.mjs`

**Interfaces:**
- Produces: `db.json`, shaped as
  `{ anchor:'2026-12-02', sports:[{key,name,slug}], tournaments:[T], friendlies:[M], highlights:[H], products:[P], jobs:[J], banners:[B] }`
  - `T` = `{id, sport, name, short, venue, startDate, endDate, format, cover, logo, watchUrl?, photosUrl?, D?}`
    - Football `D` keeps the `t*.json` `D` shape and adds `S` (sponsors) and `img` (the image map).
    - Tennis and volleyball `D` = `{teams, matches}`.
    - Pickleball has no `D`.
  - Match `M` adds `sport`, `tournamentId|null`, `friendly`, `photosUrl|null`, `ht:[h,a]|null`, `sets:[[a,b]]|null`, `cards:{home:{y,r},away:{y,r}}|null`, `live:boolean`.
  - `H` = `{id, sport, title, youtubeId, date, matchId?}`
  - `P` = `{id, slug, sport, name, price, salePrice?, image, desc, stock}`
  - `J` = `{slug, title, type, place, salary, desc, reqs:[]}`
  - `B` = `{id, image, title, sub, href}`

- [ ] **Step 1:** Write `db.test.mjs`. It asserts:
  - 4 sports, in the order listed above
  - every football tournament from `t*.json` is present with an unchanged team count
  - at least 2 tennis, 2 volleyball and 2 pickleball tournaments
  - pickleball tournaments have `watchUrl` and `photosUrl` and no `D`
  - at least 3 matches have `live:true`, with at least 1 football and at least 1 tennis or volleyball
  - at least 6 friendlies
  - at least 12 products, at least 4 jobs, at least 8 highlights, at least 2 banners
  - every finished match with `youtubeUrl` has `photosUrl` starting `https://drive.google.com/`
- [ ] **Step 2:** Run `node --test _src/test/db.test.mjs`. Expected: FAIL (`db.json` missing).
- [ ] **Step 3:** Write `demo.mjs` and `build-db.mjs`.
  - Football dates are shifted so t17 and t18 run over the anchor.
  - 2 t17 matches on the anchor date are marked `live` with a partial score.
  - 4 or more football matches go to anchor + 1..3 as upcoming.
  - `ht` and `cards` are filled for about half of the finished football matches.
  - Product images: copy royalty-free product photos into `assets/img/shop/`, or draw flat SVG product art.
- [ ] **Step 4:** Run `node _src/build-db.mjs && node --test _src/test/db.test.mjs`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: demo multi-sport database`.

### Task 2: Store

**Files:**
- Create: `assets/js/store.js`
- Test: `_src/test/store.test.mjs`

**Interfaces:**
- Produces:
  - `createStore(db, {now=Date.now(), storage=globalThis.localStorage}) → store`
  - `loadStore() → Promise<store>`, which fetches `/assets/data/db.json`
  - Store members:
    - `today:string` (YYYY-MM-DD, Asia/Ho_Chi_Minh)
    - `sports`, `tournaments(sport?)`, `tournament(id)`
    - `matches({sport, tournamentId, friendly, state:'live'|'upcoming'|'finished', date})`, `match(id)`, `matchState(m)`
    - `standings(tournamentId)`, for set sports only (football standings stay in `render.js`)
    - `highlights(sport?)`, `products(sport?)`, `product(slug)`, `jobs()`, `job(slug)`, `banners()`
    - `footballData(id) → {D,S,img}`, used by `render.js`
    - Cart: `cart() → [{product, qty}]`, `cartAdd(id, qty)`, `cartSet(id, qty)`, `cartClear()`, `cartTotal()`
    - Orders: `placeOrder(form) → order`, `orders()`
    - Admin: `saveMatch(patch)`, `addFriendly(m) → id`, `saveTournament(patch)`, `saveBanner(patch)`, `resetDemo()`, `adminLogin(user, pass)`, `isAdmin()`
- Rules:
  - Shift every date field by `daysBetween(db.anchor, today)`.
  - `matchState`: if `live` is set, or status is `'Đang diễn ra'`, the match is live. Otherwise, if it has a score or its status is `'Đã kết thúc'`, it is finished. Otherwise it is upcoming.
  - Overrides are stored as `{matches:{id:patch}, added:[M], tournaments:{id:patch}, banners:{id:patch}}`. They merge after the shift. A match created in admin is stored with absolute dates and is not shifted.
  - Demo admin credentials are `admin` / `4smedia`, kept in `_src/seed/demo.mjs` and shown on the login screen.

- [ ] **Step 1:** Write `store.test.mjs` (fake storage = a Map). Tests:
  - `shift`: with now = anchor + 5 days, t17's `startDate` moved +5.
  - `today vn`: `now = Date.UTC(2026,11,2,17,30)` → today is `'2026-12-03'`.
  - `live`: `matches({state:'live'}).length >= 3`.
  - `override`: `saveMatch({id, homeScore:9})`, then a fresh store on the same storage gives `match(id).homeScore === 9`.
  - `corrupt`: storage `4s.overrides = '{bad'` → no throw, data equals the seed.
  - `orphan override`: override for id 999999 → ignored.
  - `added friendly`: `addFriendly` returns an id ≥ 9000, and the match is in `matches({friendly:true})`.
  - `missing`: `match(424242) === null`.
  - `cart`: `cartSet(id, 0)` removes the item, `cartSet(id, -3)` → qty 1, `cartSet(id, 'x')` → qty 1, `cartSet(id, 500)` → 99; an unknown product id in stored cart is dropped. `cartTotal` uses `salePrice ?? price`.
  - `sets standings`: for a volleyball tournament, rows are sorted by wins then set difference, and a friendly match does not change them.
  - `placeOrder`: returns `{code:/^4S\d{6}$/}`, clears the cart, and the order appears in `orders()`.
- [ ] **Step 2:** Run `node --test _src/test/store.test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement `store.js`. It has no DOM use, so it runs under Node.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: client data store with overrides and cart`.

### Task 3: Layout shell and design tokens

**Files:**
- Create: `assets/js/html.js`, `assets/js/ui/layout.js`
- Modify: `assets/css/style.css`. Keep the `@font-face` block and `:root` tokens; replace the rest.
- Test: `_src/test/layout.test.mjs`

**Interfaces:**
- Produces: `layout({active, sport, title, store}, body) → string`. Contents:
  - **Top bar** (green): logo, then a text nav: Lịch thi đấu, Kết quả, Highlight, BXH, Giao hữu, Shop, Tuyển dụng. It also has search and the cart icon with a `data-cart-count` badge.
  - **Sport tab row** (`nav.sport-tabs`): 4 sports, each with a red "Live" mini-badge when that sport has live matches, plus a "Xem trực tiếp" CTA.
  - **Ad banner row** `aside.ad-row`: store banners, each linking to `/shop…`, in the position xoilac uses for betting ads.
  - `<main id="view">` with the body
  - **Footer**
  - **Mobile dock** at ≤900px: Trang chủ, Lịch, Live, Shop, Menu.
- Exact copy: footer tagline "Trọn vẹn từng khoảnh khắc", footer contact "Zalo 0905 056 188".

- [ ] **Step 1:** Write `layout.test.mjs`. It asserts the output contains:
  - the 4 sport tab links `/the-thao/{slug}`
  - `aria-current="page"` on the active nav item
  - ad banner hrefs that start with `/shop`
  - no `<img` without `alt`
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement `layout.js` and its CSS.
  - Content width is 1320px.
  - The 3-column grid is `260px minmax(0,1fr) 320px`. It becomes 2 columns at ≤1200 (the right column drops below) and 1 column at ≤900 (the left column becomes a horizontal chip filter).
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: portal layout shell`.

### Task 4: Match card, slider, home and sport pages

**Files:**
- Create: `assets/js/ui/match.js`, `assets/js/pages/home.js`
- Test: `_src/test/match.test.mjs`

**Interfaces:**
- Consumes: `store` (Task 2), `layout` (Task 3).
- Produces:
  - `matchCard(m, store) → string`. Card structure:
    - Top line: tournament short name (or "Giao hữu") · date · time · pitch.
    - Middle: home team with logo or badge, then the score pill. The pill shows `3 - 1`, sets `2 - 1`, `VS` when upcoming, or red `LIVE` plus the score when live. Then the away team.
    - Bottom line: `HT 1-0` if `ht`, cards (yellow and red icons with counts) if `cards`, set scores if `sets`.
    - Buttons: "Xem live" (live or upcoming with `youtubeUrl`) → `/truc-tiep/{id}`; "Xem lại" (finished with `youtubeUrl`) → `/truc-tiep/{id}`; "Ảnh" (finished with `photosUrl`) → `photosUrl` with `target=_blank rel=noopener`.
  - `matchSlider(list)`: a horizontally scrolling strip of compact cards.
  - Home `view(ctx)`:
    - The slider shows upcoming and live matches across sports.
    - The left column holds filters with counts: LIVE, Hôm nay, Ngày mai, Kết quả, Giao hữu, Tất cả. They use `data-filter` and are client-side. Below them is the tournament list, grouped by sport.
    - The centre column has tournament chips and the match cards, grouped by tournament.
    - The right column has the standings mini-table with a tournament `<select data-rank-pick>` (all sports, past and current), the top-scorers list, and the newest highlights.
  - `/the-thao/{slug}`: the same view filtered to that sport. The pickleball view lists events, each with "Xem" and "Ảnh" buttons, and has no score cards.

- [ ] **Step 1:** Write `match.test.mjs`. Tests:
  - a finished match with youtube and photos has both a `/truc-tiep/{id}` link and a drive link
  - a match without either has no `<a` with `href=""` and no "Xem lại" or "Ảnh"
  - a live match contains `LIVE`
  - a tennis match shows `2 - 1` and its set list `6-4 3-6 7-5`
  - a match with `cards:null` does not render the `.mc-cards` class
  - a friendly shows "Giao hữu"
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement `match.js`, `home.js` and the CSS.
- [ ] **Step 4:** Run it. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: match cards, home and sport pages`.

### Task 5: Watch page

**Files:**
- Create: `assets/js/pages/live.js`
- Test: append to `_src/test/match.test.mjs`

**Interfaces:**
- Produces: `/truc-tiep/{id}`. The page contains:
  - The player: `iframe src="https://www.youtube-nocookie.com/embed/{videoId}"` with `allowfullscreen`, a `title`, and `loading=lazy`. `videoId` is parsed from `watch?v=`, `youtu.be/`, `/live/` or `/embed/`.
  - The full scoreboard below the player.
  - "Ảnh trận đấu" (Drive) if the match has `photosUrl`.
  - A side list of other live and upcoming matches.
  - Fallbacks: no video → the message "Trận đấu chưa có link phát sóng"; unknown id → "Không tìm thấy trận đấu" with a link to `/`.
- [ ] **Step 1:** Add tests:
  - `ytId` on the 4 URL forms
  - no youtube → the fallback text
  - unknown id → not-found
- [ ] **Step 2:** Fail. **Step 3:** Implement. **Step 4:** Pass. **Step 5:** Commit `feat: in-site live/replay page`.

### Task 6: Tournament pages in the new layout

**Files:**
- Create: `assets/js/pages/tournament.js`
- Modify: `assets/js/render.js`:
  - Drop the `op-header`, `op-mobile-dock` and page chrome from `page()`.
  - Export `tournamentBody(M)` (hero, tabs and tab body). The model and tab logic stay as they are.
  - Read match `photosUrl` and `cards` where present.
- Test: `_src/test/tournament.test.mjs`

**Interfaces:**
- Consumes: `store.footballData(id)`, `store.tournament(id)`, `store.standings(id)`.
- Produces routes:
  - `/giai-dau`: all tournaments, filterable by sport.
  - `/giai-dau/{id}[/{tab}|/tran-dau/{m}|/doi-bong/{t}|/cau-thu/{p}]`, by sport:
    - **Football:** `tournamentBody`. All existing interactions are kept; their `data-*` handlers move from `app.js` into `pages/tournament.js` `mount(root, ctx)`.
    - **Tennis and volleyball:** hero, then tabs Lịch thi đấu and Bảng xếp hạng (W–L, sets for and against, set difference) and Thông tin, with matches rendered by `matchCard`.
    - **Pickleball:** hero, then a watch button (embedded on the page when the link is YouTube), "Xem ảnh" (Drive), and info. There are no tabs or matches.
  - `/cau-lac-bo`: all teams grouped by tournament.
- [ ] **Step 1:** Write tests:
  - football t17 standings contain the 4 teams of Bảng A in the original order: CEO FRIENDS, CEO ĐÀ NẴNG, SAO VÀNG FC, VIỆT HÙNG FC
  - a volleyball page contains "Bảng xếp hạng" and set columns
  - a pickleball page has no `.match-card` and has a drive link
- [ ] **Step 2:** Fail. **Step 3:** Implement. **Step 4:** Pass. **Step 5:** Commit `feat: tournament pages on portal layout`.

### Task 7: Schedule, results, standings, friendlies, highlights, media

**Files:**
- Create: `assets/js/pages/lists.js`
- Test: `_src/test/lists.test.mjs`

**Interfaces:**
- Produces:
  - `/lich-thi-dau`: upcoming and live matches, with date bands and sport chips.
  - `/ket-qua`: finished matches, newest first, with a `<select>` for tournament (past and current) and sport chips.
  - `/bang-xep-hang`: a tournament `<select>` covering every tournament with standings (football and set sports, past and current), with the full table below.
  - `/giao-huu`: friendlies only.
  - `/highlight`: a grid of YouTube thumbnails (`https://i.ytimg.com/vi/{id}/hqdefault.jpg`) filtered by sport. Clicking one swaps in the iframe in place (`data-hl`).
  - `/truyen-thong`: the media services section (copy kept from the current home `#media` block).
- [ ] **Step 1:** Write tests:
  - `/ket-qua` lists only finished matches
  - `/giao-huu` lists only `friendly` matches
  - `/bang-xep-hang` `<option>`s include a finished tournament (t6) and a current one (t17)
  - `/highlight` contains at least 8 `data-hl`
- [ ] **Step 2:** Fail. **Step 3:** Implement. **Step 4:** Pass. **Step 5:** Commit `feat: schedule, results, standings, friendlies, highlights`.

### Task 8: Shop

**Files:**
- Create: `assets/js/pages/shop.js`, `assets/img/shop/*`
- Test: `_src/test/shop.test.mjs`

**Interfaces:**
- Produces:
  - `/shop`: product grid with sport filter chips and sort (newest, price ascending, price descending). Each card has an "Thêm vào giỏ" button (`data-add`).
  - `/shop/{slug}`: gallery image, price with sale price, a quantity stepper, "Thêm vào giỏ" and "Mua ngay" (add, then go to checkout).
  - `/shop/gio-hang`: cart lines with steppers, remove, subtotal, shipping (30.000đ, free from 500.000đ), total, and "Thanh toán". An empty cart shows "Giỏ hàng trống" with a link to `/shop`.
  - `/shop/thanh-toan`: a form with Họ tên, Số điện thoại (pattern `^0\d{9}$`), Địa chỉ and Ghi chú, and a radio for COD or Chuyển khoản. Chuyển khoản shows a sample QR (SVG) and the text "Mã QR minh hoạ – bản demo". Submit calls `placeOrder` and goes to `/shop/dat-hang-thanh-cong?ma={code}`. An empty cart redirects to `/shop/gio-hang`.
  - `/shop/dat-hang-thanh-cong`: the order code, a summary, and "Tiếp tục mua sắm".
  - Money is formatted `1.250.000đ`, as `money(n)` in `html.js`.
- [ ] **Step 1:** Write tests:
  - `money(1250000) === '1.250.000đ'`
  - cart totals with free shipping at 500000
  - the checkout view with an empty cart returns a redirect marker `{redirect:'/shop/gio-hang'}`
- [ ] **Step 2:** Fail. **Step 3:** Implement. **Step 4:** Pass. **Step 5:** Commit `feat: sports shop with cart and checkout`.

### Task 9: Jobs

**Files:**
- Create: `assets/js/pages/jobs.js`
- Test: append to `_src/test/lists.test.mjs`

**Interfaces:**
- Produces:
  - `/tuyen-dung`: job rows showing title, type, place and salary.
  - `/tuyen-dung/{slug}`: description, requirements, and an apply form (Họ tên, SĐT, Email, link CV, Giới thiệu). On submit it shows "Đã nhận hồ sơ, 4S Media sẽ liên hệ trong 3 ngày làm việc." It sends nothing.
- [ ] Steps 1–5 as in the tasks above. The test checks that each job slug renders its title. Commit `feat: jobs pages`.

### Task 10: Admin

**Files:**
- Create: `assets/js/pages/admin.js`
- Test: `_src/test/admin.test.mjs`

**Interfaces:**
- Consumes: the store admin API from Task 2.
- Produces `/quan-tri`, a single client page with hash tabs:
  - **Login:** a card showing the demo credentials.
  - `#tran-dau`: a table filtered by sport, tournament and state. The edit drawer has:
    - status, scores or sets, HT
    - cards (an optional toggle)
    - youtubeUrl, photosUrl, live, date, time and pitch
    - "Lưu" calls `saveMatch`. The table shows a toast "Đã lưu" and a link "Xem trên trang" → `/truc-tiep/{id}`.
  - `#giao-huu`: a form to add a friendly (sport, both team names, date, time, pitch, links).
  - `#giai-dau`: edit the watch and photos links for pickleball and other tournaments.
  - `#banner`: edit the ad banners' title, sub and href.
  - "Khôi phục dữ liệu demo" calls `resetDemo`.
  - "Đăng xuất".
- [ ] **Step 1:** Write tests with a fake storage:
  - logged out, the view contains the login form
  - after `adminLogin('admin','4smedia')`, the view contains a row for a known match id
  - `adminLogin('admin','x')` is false
- [ ] **Step 2:** Fail. **Step 3:** Implement. **Step 4:** Pass. **Step 5:** Commit `feat: demo admin for matches, friendlies, tournaments, banners`.

### Task 11: Router, build, auth pages, cleanup, E2E

**Files:**
- Create: `assets/js/router.js`, `_src/build.mjs`, `404.html` (generated), `_src/test/e2e.mjs`, `_src/README.md`
- Modify: the auth pages, which move into `pages/auth.js` with the same form behaviour as `main.js`.
- Delete: `assets/js/app.js`, `main.js`, `data.js`, `assets/data/t*.json`, and stale generated folders that are no longer routed.

**Interfaces:**
- Each `pages/*.js` exports `routes: [{match: RegExp|string, view(ctx) → {title, description, html}|{redirect}, mount?(root, ctx)}]`.
- `router.js`:
  - `loadStore()`, then find the route for `location.pathname`.
  - Set `#view` innerHTML and `document.title`.
  - Call `mount`.
  - Intercept same-origin `<a>` clicks with `pushState` and handle `popstate`.
  - Update the `data-cart-count` badges.
- `_src/build.mjs`:
  - `createStore(db, {now: Date.parse(anchor+'T12:00:00+07:00'), storage: null})`.
  - For every concrete route (every tournament, tab, match, team and player id, product slug, job slug and static page), write `<path>/index.html` = head (title, description, canonical, og tags, fonts, css) + `layout(...)` + `<script type="module" src="/assets/js/router.js">`.
  - Also write `404.html` with an empty `#view` that the router fills.
- [ ] **Step 1:** Write `e2e.mjs` flows against `python3 -m http.server 4173`:
  1. **Every route answers 200.** Crawl all `<a href^="/">` from `/` breadth-first, with no 404s and no console errors.
  2. **Admin edit shows up everywhere.** Admin login, then edit the score of a t17 match to 7-7. `/` and `/giai-dau/17` both show `7 - 7`.
  3. **A new friendly gets a working page.** Admin adds a friendly. `/giao-huu` lists it, its `/truc-tiep/{id}` page (served by `404.html`) shows the teams, and a fresh context shows "Không tìm thấy trận đấu".
  4. **Shop checkout.** Add 2 products, set qty, then checkout with phone `0905000000`, which leads to the success page with the code. The cart badge is 0 afterwards.
  5. **Live page embed.** `/truc-tiep/{live id}` has an `iframe[src*="youtube-nocookie.com/embed/"]`.
  6. **Sport tabs.** `/the-thao/pickleball` has no `.match-card`.
  7. **No overflow.** At 1440, 1024, 768 and 390, `scrollWidth <= innerWidth` on `/`, `/giai-dau/17`, `/shop`, `/shop/thanh-toan`, `/quan-tri` and `/truc-tiep/{id}`.
  8. **Screenshots** of each page at 1440 and 390 into the scratch `shots/`.
- [ ] **Step 2:** Run `node _src/build-db.mjs && node _src/build.mjs && node --test _src/test/ && NODE_PATH=<scratch>/node_modules node _src/test/e2e.mjs`. Expected: all green.
- [ ] **Step 3:** Run `impeccable detect --json` on the root and fix any non-advisory findings.
- [ ] **Step 4:** Write `_src/README.md`: how to rebuild (`node _src/build-db.mjs && node _src/build.mjs`), demo admin credentials, and the localStorage keys.
- [ ] **Step 5:** Commit: `feat: router, static build, e2e`.
