// Delegated client behaviours for portal pages (filters, chips, standings picker, menu).
function applyBoard(board) {
  const f = board.dataset.filterActive || 'all';
  const chip = board.dataset.chipActive || '*';
  let shown = 0;
  for (const g of board.querySelectorAll('.mgroup[data-group]')) {
    let n = 0;
    const chipOk = chip === '*' || g.dataset.group === chip;
    for (const r of g.querySelectorAll('.mrow')) {
      const ok = chipOk && r.dataset.keys.split(' ').includes(f);
      r.hidden = !ok; if (ok) n++;
    }
    g.hidden = n === 0; shown += n;
  }
  const empty = board.querySelector('[data-empty]');
  if (empty) empty.hidden = shown > 0;
}

export function initBehaviours(root = document) {
  const board = root.querySelector('[data-board]');
  if (board) applyBoard(board);

  root.addEventListener('click', e => {
    const board = root.querySelector('[data-board]');
    const f = e.target.closest('[data-filter]');
    if (f && board) {
      for (const b of root.querySelectorAll('[data-filter]')) b.setAttribute('aria-pressed', String(b === f));
      board.dataset.filterActive = f.dataset.filter; applyBoard(board); return;
    }
    const c = e.target.closest('[data-chip]');
    if (c && board) {
      for (const b of root.querySelectorAll('[data-chip]')) { const on = b === c; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); }
      board.dataset.chipActive = c.dataset.chip; applyBoard(board); return;
    }
    const hl = e.target.closest('[data-hl]');
    if (hl) {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${hl.dataset.hl}?autoplay=1&playsinline=1&rel=0`;
      f.title = hl.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.className = 'hl-frame'; hl.replaceWith(f); return;
    }
    const m = e.target.closest('[data-menu-toggle]');
    if (m) {
      e.preventDefault();
      const nav = document.getElementById('menu'), open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      for (const b of document.querySelectorAll('button[data-menu-toggle]')) b.setAttribute('aria-expanded', String(open));
    }
  });

  root.addEventListener('change', e => {
    const nav = e.target.closest('[data-nav-select]');
    if (nav) { location.assign(nav.value); return; }
    const sel = e.target.closest('[data-rank-pick]');
    if (!sel) return;
    const panel = sel.closest('.panel');
    for (const t of panel.querySelectorAll('[data-rank-table]')) t.hidden = t.dataset.rankTable !== sel.value;
    for (const a of panel.querySelectorAll('[data-rank-link]')) a.hidden = a.dataset.rankLink !== sel.value;
  });
}
