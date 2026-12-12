import { matchCard, asHead, standingBody, playerItem, TOP_OPTS } from './tpl.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const later = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = {};
const json = (u) => (cache[u] ||= fetch(u).then((r) => r.json()));
const DB = () => json('/assets/data/matches.json');

// icons used by re-rendered parts (read from the server-rendered markup)
const ICONS = (() => {
  const head = $('.as-standing-page .as-dropdown-toggle__select__as-head svg');
  const down = head ? head.outerHTML : '';
  const up = down.replace(/<path d="[^"]*"/, '<path d="M5.00003 2.14986C5.17925 2.14986 5.35845 2.21829 5.49508 2.35486L9.79486 6.65468C10.0684 6.92821 10.0684 7.37167 9.79486 7.64509C9.52145 7.9185 9.07807 7.9185 8.80452 7.64508L5.00003 3.84037L1.19551 7.64495C0.921988 7.91836 0.478652 7.91836 0.205262 7.64495C-0.0683918 7.37154 -0.0683917 6.92807 0.205262 6.65455L4.50497 2.35473C4.64168 2.21814 4.82087 2.14986 5.00003 2.14986Z"');
  const g = (s) => { const e = $(s); return e ? e.outerHTML : ''; };
  return { chevDown: down, chevUp: up, perf: g('.as-column-performance svg'), asmenu: g('.as-menu svg') };
})();
let PICONS = null;
const playerIcons = async () => (PICONS ||= await json('/assets/data/icons-players.json'));

// ---------- slider ----------
{
  const box = $('.match-horizontals'), prev = $('#prevHoriMatchBtn'), next = $('#nextHoriMatchBtn');
  const items = $$('.match-horizontals-item', box); const STEP = 7; let i = 0;
  const go = () => {
    const it = items[i]; if (it) box.scrollTo({ left: it.offsetLeft - box.offsetLeft, behavior: 'smooth' });
    prev.disabled = i <= 0; next.disabled = i + STEP >= items.length;
  };
  next?.addEventListener('click', () => { if (i + STEP < items.length) { i += STEP; go(); } });
  prev?.addEventListener('click', () => { i = Math.max(0, i - STEP); go(); });
}

// ---------- sport tabs ----------
const hideLiveScore = () => {
  const btn = $$('.btn-livescore.active'); if (!btn.length) return;
  btn.forEach((b) => b.classList.remove('active'));
  $('#livescore').classList.remove('active', 'show');
  $$('.filter-row').forEach((f) => (f.style.display = ''));
};
$$('.sports-bars .nav-item').forEach((li) => li.addEventListener('click', async () => {
  const btn = $('.nav-link', li); const s = btn.getAttribute('aria-controls');
  hideLiveScore();
  await later(50);
  $$('.sports-bars .nav-link').forEach((b) => b.classList.toggle('active', b.getAttribute('aria-controls') === s));
  $$('#matches .tab-pane').forEach((p) => { p.classList.toggle('active', p.id === s); p.classList.toggle('show', p.id === s); });
  await later(150);
  $$('.filter-row').forEach((f) => f.classList.toggle('active', f.id === `filter-${s}` || f.id === `filter-top-${s}`));
  await later(100);
  $$('.nav.nav-tabs').forEach((n) => n.classList.toggle('hide-blur', ['tennis', 'basketball', 'football'].includes(s)));
  $('.match-horizontals-wrapper')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}));

// ---------- match lists ----------
const grid = (s) => $(`#${s} .grid-matches`);
let observer = null;
function renderChunks(s, ids, m) {
  const g = grid(s); observer?.disconnect();
  const chunks = []; for (let k = 0; k < ids.length; k += 50) chunks.push(ids.slice(k, k + 50));
  g.innerHTML = (chunks.shift() || []).map((id) => m[id] && matchCard(m[id])).filter(Boolean).join('');
  $(`#${s} .btn-loadmore`)?.closest('.clearfix')?.remove();
  if (!chunks.length) return;
  const sentinel = document.createElement('div'); sentinel.className = 'grid-sentinel'; g.after(sentinel);
  observer = new IntersectionObserver((ents) => {
    if (!ents[0].isIntersecting) return;
    const c = chunks.shift(); if (!c) { observer.disconnect(); sentinel.remove(); return; }
    const tmp = document.createElement('div'); tmp.innerHTML = c.map((id) => m[id] && matchCard(m[id])).filter(Boolean).join('');
    [...tmp.children].forEach((el) => { el.style.opacity = 0; el.style.transition = 'opacity .3s'; g.append(el); requestAnimationFrame(() => (el.style.opacity = 1)); });
    if (!chunks.length) { observer.disconnect(); sentinel.remove(); }
  }, { rootMargin: '200px' });
  observer.observe(sentinel);
}

$$('.list-filter a').forEach((a) => a.addEventListener('click', async (e) => {
  e.preventDefault();
  const row = a.closest('.filter-row'); const s = row.id.replace('filter-', '');
  $$('a', row).forEach((x) => x.classList.toggle('active', x === a));
  const { m, lists } = await DB();
  renderChunks(s, lists[s][a.dataset.filter] || [], m);
}));

$$('.btn-loadmore').forEach((b) => b.addEventListener('click', async (e) => {
  e.preventDefault();
  const s = b.dataset.sport, page = +b.dataset.page, n = +b.dataset.number;
  const { m, lists } = await DB();
  const ids = lists[s].seq.slice(page * n, (page + 1) * n);
  grid(s).insertAdjacentHTML('beforeend', ids.map((id) => matchCard(m[id])).join(''));
  b.dataset.page = page + 1;
  if ((page + 1) * n >= lists[s].seq.length) b.closest('.clearfix').remove();
}));

// league chips + dropdown
const leagueOf = (mm) => (mm.ll || '').split('/').slice(-1)[0].replace(/\.\w+$/, '');
$$('.custom-dropdown-trigger').forEach((t) => t.addEventListener('click', () => {
  $(`#matches__filter--leagues-${t.dataset.sport} .custom-dropdown-content`).classList.toggle('show-dropdown');
}));
$$('.custom-dropdown-close').forEach((c) => c.addEventListener('click', () => {
  $(`#matches__filter--leagues-${c.dataset.sport} .custom-dropdown-content`).classList.remove('show-dropdown');
}));
document.addEventListener('mouseup', (e) => {
  $$('.custom-dropdown-content.show-dropdown').forEach((d) => { if (!d.closest('.sl-leagues').contains(e.target)) d.classList.remove('show-dropdown'); });
});
$$('.custom-dropdown-option').forEach((o) => o.addEventListener('click', async () => {
  const row = o.closest('.filter-row'); const s = row.id.replace('filter-top-', '');
  const trig = $('.custom-dropdown-trigger', row);
  const name = $('.league-name span', o).textContent, img = $('.league-name img', o);
  $('span', trig).textContent = name;
  const ti = $('img', trig); if (img) ti.src = img.getAttribute('src'); else ti.src = '/assets/static/images/league.svg';
  $('.custom-dropdown-content', row).classList.remove('show-dropdown');
  $$('.custom-dropdown-option', row).forEach((x) => x.classList.toggle('active', x === o));
  $$('.list-filter a').forEach((x) => x.classList.remove('active'));
  const { m, lists } = await DB();
  const v = o.dataset.value;
  const ids = lists[s].all.filter((id) => m[id] && (v === 'all' || leagueOf(m[id]) === v || m[id].sp === v));
  renderChunks(s, ids, m);
}));

// livescore
$$('.btn-livescore').forEach((b) => b.addEventListener('click', async (e) => {
  e.preventDefault();
  const on = !b.classList.contains('active');
  if (!on) { hideLiveScore(); $('#football-tab').classList.add('active'); $('#football').classList.add('active', 'show'); return; }
  $$('.btn-livescore').forEach((x) => x.classList.add('active'));
  $$('.sports-bars .nav-link').forEach((x) => x.classList.remove('active'));
  $$('#matches .tab-pane').forEach((p) => p.classList.remove('active', 'show'));
  const ls = $('#livescore'); ls.classList.add('active', 'show');
  $$('.filter-row').forEach((f) => (f.style.display = 'none'));
  const { m, lists } = await DB();
  const ids = Object.values(lists).flatMap((l) => l.now);
  ls.innerHTML = `<div class="grid-matches_wrapper"><div class="grid-matches">${ids.map((id) => m[id] && matchCard(m[id])).filter(Boolean).join('')}</div></div>`;
}));

// commentator toggle (delegated: cards are re-rendered)
document.addEventListener('click', (e) => {
  const t = e.target.closest('.toggle-btn'); if (!t) return;
  t.closest('.gmd-match-footer__streamer')?.classList.toggle('active');
});

// ---------- right: standings ----------
const SP = $('.as-standing-page');
const st = { sid: SP?.dataset.sid, tab: 'all', full: false, data: null, open: false };
const renderStanding = () => {
  const body = $('.as-standing-page__body', SP);
  const tmp = document.createElement('div'); tmp.innerHTML = standingBody(st.data, st.tab, st.full, ICONS);
  body.replaceWith(tmp.firstElementChild);
};
const loadStanding = async () => { st.data = await json(`/assets/data/st/${st.sid}.json`); renderStanding(); };
SP?.addEventListener('click', async (e) => {
  const tab = e.target.closest('[data-st-tab]'); if (tab) { st.tab = tab.dataset.stTab; st.data ||= await json(`/assets/data/st/${st.sid}.json`); renderStanding(); return; }
  if (e.target.closest('[data-st-menu]')) { st.full = !st.full; st.data ||= await json(`/assets/data/st/${st.sid}.json`); renderStanding(); }
});

// generic Vue-like dropdown
async function dropdown(root, items, current, onPick) {
  const sel = $('.as-dropdown-toggle__select', root);
  const head = $('.as-dropdown-toggle__select__as-head', sel);
  const open = !$('.as-dropdown-toggle__select__as-body', sel);
  $$('.as-dropdown-toggle__select__as-body').forEach((b) => { b.previousElementSibling.querySelector('svg').outerHTML = ICONS.chevDown; b.replaceWith(document.createComment('')); });
  if (!open) return;
  head.querySelector('svg').outerHTML = ICONS.chevUp;
  const body = document.createElement('div'); body.className = 'as-dropdown-toggle__select__as-body';
  body.innerHTML = '<!---->' + items.map(([v, n, img]) => `<div class="as-item-dropdown${v === current ? ' as-active' : ''}" data-v="${v}">${img ? `<img src="${img}" alt="${n}">` : '<!---->'}<span>${n}</span></div>`).join('');
  head.after(body);
  body.addEventListener('click', (e) => { const it = e.target.closest('.as-item-dropdown'); if (!it) return; e.stopPropagation(); body.replaceWith(document.createComment('')); onPick(it.dataset.v); });
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.as-dropdown-toggle')) $$('.as-dropdown-toggle__select__as-body').forEach((b) => { b.previousElementSibling.querySelector('svg').outerHTML = ICONS.chevDown; b.replaceWith(document.createComment('')); });
});

const setHead = (root, img, name) => { $('.as-dropdown-toggle__select__as-head', root).outerHTML = asHead(img, name, false, ICONS); };
$('[data-dd="league"] .as-dropdown-toggle__select__as-head')?.parentElement.addEventListener('click', async (e) => {
  if (!e.target.closest('.as-dropdown-toggle__select__as-head')) return;
  const comps = await json('/assets/data/comps.json');
  const root = $('[data-dd="league"]');
  dropdown(root, comps, st.sid, async (sid) => {
    const c = comps.find((x) => x[0] === sid); st.sid = sid; st.tab = 'all';
    setHead(root, c[2], c[1]); await loadStanding();
  });
});

// ---------- right: top players ----------
const TP = $('.as-top-players-page');
const tp = { kind: 'value', sid: null };
async function renderTop() {
  const [P, comps, icons] = await Promise.all([json('/assets/data/players.json'), json('/assets/data/comps.json'), playerIcons()]);
  const name = TOP_OPTS.find((o) => o[0] === tp.kind)[1];
  setHead($('[data-dd="top"]', TP), null, name);
  $('.as-top-players-page__body__content-title span', TP).textContent = name;
  let list = '';
  if (tp.kind === 'scorer') {
    tp.sid ||= comps[0][0];
    const c = comps.find((x) => x[0] === tp.sid);
    list = `<div class="as-top-players-content-wrapper__body__list__item"><div class="as-dropdown-toggle" data-dd="scorer"><div class="as-dropdown-toggle__select">${asHead(c[2], c[1], false, ICONS)}<!----></div></div></div>` + (P.scorer[tp.sid] || []).map((p, i) => playerItem(p, i, 'scorer', icons)).join('');
  } else list = P[tp.kind].map((p, i) => playerItem(p, i, tp.kind, icons)).join('');
  $('.as-top-players-content-wrapper__body__list', TP).innerHTML = list;
}
TP?.addEventListener('click', async (e) => {
  const head = e.target.closest('.as-dropdown-toggle__select__as-head'); if (!head) return;
  const dd = head.closest('[data-dd]');
  if (dd.dataset.dd === 'top') dropdown(dd, TOP_OPTS.map(([v, n]) => [v, n]), tp.kind, (v) => { tp.kind = v; renderTop(); });
  else {
    const comps = await json('/assets/data/comps.json');
    dropdown(dd, comps, tp.sid, (sid) => { tp.sid = sid; renderTop(); });
  }
});

// ---------- header / misc ----------
$$('.navbar-toggler').forEach((b) => b.addEventListener('click', () => {
  const t = $(b.dataset.target); const open = !t.classList.contains('show');
  t.classList.toggle('show', open); b.setAttribute('aria-expanded', open); b.classList.toggle('collapsed', !open);
}));
document.addEventListener('click', (e) => {
  if (e.target.closest('.navbar-collapse, .navbar-toggler')) return;
  $$('.navbar-collapse.show').forEach((c) => c.classList.remove('show'));
});

$('.scrollTo')?.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('.toc_toggle a')?.addEventListener('click', (e) => {
  e.preventDefault(); const l = $('.toc_list'); const hide = l.style.display !== 'none';
  l.style.display = hide ? 'none' : ''; e.target.textContent = hide ? 'show' : 'hide';
});

$('.cbb')?.addEventListener('click', () => { $('.banner_ads-bdn-cofr').style.display = 'block'; });
$('[data-ad-yes]')?.addEventListener('click', () => $('#wap_bottombanner_content').remove());
$('[data-ad-no]')?.addEventListener('click', () => { $('.banner_ads-bdn-cofr').style.display = 'none'; });

$('.trigger-football-live')?.addEventListener('click', (e) => {
  e.preventDefault();
  $('#football-tab').click();
  setTimeout(() => { $('#filter-football .now').click(); $('#matches').scrollIntoView({ behavior: 'smooth' }); }, 350);
});
