// Browser entry. Every URL ships as a pre-rendered page (or 404.html for routes created in admin);
// on load we re-render from the live store so localStorage edits, the cart and today's date apply,
// then hand the view to its module's mount().
import { loadStore } from './store.js';
import { layout } from './ui/layout.js';
import { initBehaviours } from './ui/behave.js';
import { initShell } from './ui/shell.js';
import { resolve, fullTitle } from './routes.js';

const store = await loadStore();
const shell = document.getElementById('shell');

function render() {
  const { view, mod } = resolve(store, location.pathname + location.search, location.hash);
  if (view.redirect) return location.replace(view.redirect);
  // keep: the page body is only in the pre-rendered HTML (news articles); reuse it.
  const body = view.keep ? document.getElementById('view')?.innerHTML ?? '' : view.body;
  shell.innerHTML = layout({ active: view.active ?? location.pathname, sport: view.sport || '', home: view.home, store }, body);
  document.title = fullTitle(view.title);
  mod?.mount?.(document.getElementById('view'), { store, refresh: render, go: u => location.assign(u) });
}

render();
// Match states follow the clock: re-render when a match kicks off or ends, unless someone is
// typing (admin, cart, checkout forms keep their state).
setInterval(() => {
  if (!store.tick?.() || location.pathname.startsWith('/quan-tri')) return;
  if (document.activeElement?.closest?.('form, input, textarea, select')) return;
  const { view, mod } = resolve(store, location.pathname + location.search, location.hash);
  if (mod?.update?.(document.getElementById('view'), view.body)) { document.title = fullTitle(view.title); return; }
  render();
}, 60000);
initBehaviours(document);
initShell();
// Keep cart badges in sync when another tab changes the cart.
addEventListener('storage', e => {
  if (e.key !== '4s.cart') return;
  const n = JSON.parse(e.newValue || '[]').reduce((s, l) => s + l.qty, 0);
  for (const b of document.querySelectorAll('[data-cart-count]')) { b.textContent = n; b.hidden = !n; }
});
