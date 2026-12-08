# Re-attach the 16 portal features to the xoilac-style clone

User decisions (2026-12-08): homepage data = 4S demo tournaments (drop xoilac scraped data);
logo = cut from client's `logo.jpeg`.

## Architecture
- Data/logic reused from the portal-demo branch (d0a583a): `_src/seed`, `_src/build-db.mjs` →
  `assets/data/db.json`; `assets/js/store.js` (overrides, cart, admin), `routes.js`, `router.js`,
  `pages/{live,shop,jobs,admin,auth,lists,tournament}.js`.
- Shell = xoilac header/footer/ads/bottom bar (`assets/js/ui/layout.js`, ported from
  `_src/build-home.mjs`). Sports: Bóng đá, Pickleball, Tennis, Bóng chuyền.
- Match card = xoilac `.main-grid-match` (`assets/js/tpl.js matchCard`) fed by an adapter
  `toX(m, store)` in `ui/match.js`; action links (Xem live / Xem lại / Ảnh trận) sit in the
  odds slot; yellow/red cards shown only when the match has card data.
- Home (`pages/home.js`) = xoilac home (slider, filters, chips/dropdown, cards, standings
  past+present, top scorers, highlights, news, SEO) built from the store; behaviours in
  `assets/js/main.js` work on store data (no fetch).
- Inner pages keep old markup; old portal CSS is re-skinned dark via tokens scoped to `.x-page`
  (`_src/brand.css`, appended by `make-css.mjs`).
- `_src/build.mjs` pre-renders every route (from `_src/build-site.old.mjs`) + 404.html.

## Feature checklist
2 live link · 2b Drive photos next to YouTube when finished · 3 xoilac scoreboard · 4 four sports ·
5 YouTube embed on /truc-tiep/{id} · 6 pickleball events (watch + photos, no score) · 8 admin
/quan-tri · 9 sports-gear banners on top · 10 shop + cart + checkout · 11 tuyển dụng ·
12 highlight · 13 BXH/kết quả past + current tournaments · 14 client logo · 15 giao hữu ·
16 optional yellow/red cards.
