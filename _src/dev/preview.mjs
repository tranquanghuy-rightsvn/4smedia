// Dev helper: render one portal view into _src/dev/out.html for screenshotting (not shipped).
import { readFileSync, writeFileSync } from 'node:fs';
import { createStore } from '../../assets/js/store.js';
import { layout } from '../../assets/js/ui/layout.js';
const db = JSON.parse(readFileSync(new URL('../../assets/data/db.json', import.meta.url)));
const store = createStore(db, { storage: null });
const [mod, fn = 'view', path = '/'] = process.argv.slice(2);
const body = mod ? (await import(new URL('../../assets/js/' + mod, import.meta.url)))[fn]({ store, path, params: path.split('/').filter(Boolean) }) : '<div class="pt-wrap"><p>preview</p></div>';
const v = typeof body === 'string' ? { body } : body;
writeFileSync(new URL('../../_preview.html', import.meta.url), `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/css/style.css"></head><body>${layout({ active: v.active || path, sport: v.sport, store }, v.body)}<script type="module">import { initBehaviours } from "/assets/js/ui/behave.js"; initBehaviours();</script></body></html>`);
console.log('ok');
