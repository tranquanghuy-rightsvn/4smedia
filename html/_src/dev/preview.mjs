// Dev helper: render one portal view into _src/dev/out.html for screenshotting (not shipped).
import { readFileSync, writeFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { layout } from '../../assets/js/ui/layout.js';
const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { storage: null });
if (process.env.CART) for (const id of process.env.CART.split(',')) store.cartAdd(Number(id), 1);
const [mod, fn = 'view', path = '/'] = process.argv.slice(2);
const body = mod ? (await import(new URL('../../assets/js/' + mod, import.meta.url)))[fn]({ store, path, params: path.split('/').filter(Boolean) }) : '<div class="pt-wrap"><p>preview</p></div>';
const v = typeof body === 'string' ? { body } : body;
const cart = JSON.stringify(store.cart().map(l => ({ id: l.product.id, qty: l.qty })));
writeFileSync(new URL('../../_preview.html', import.meta.url), `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/css/style.css"></head><body>${layout({ active: v.active || path, sport: v.sport, store }, v.body)}<script>localStorage.setItem("4s.cart", ${JSON.stringify(cart)});</script><script type="module">import { initBehaviours } from "/assets/js/ui/behave.js"; initBehaviours();${mod ? `import * as M from "/assets/js/${mod}"; import { loadStore } from "/assets/js/store.js"; if (M.mount) M.mount(document.getElementById("view"), { store: await loadStore(), refresh: () => {} });` : ""}</script></body></html>`);
console.log('ok');
