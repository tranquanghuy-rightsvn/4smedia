// Shared string-HTML helpers for portal pages (Node + browser).
import { esc, icon as baseIcon } from './render.js';
export { esc };

// Tagged template: interpolations are escaped unless wrapped with safe(); arrays are joined.
const SAFE = Symbol('safe');
export const safe = s => ({ [SAFE]: String(s) });
const part = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(part).join('') : typeof v === 'object' && SAFE in v ? v[SAFE] : esc(v);
export const html = (strings, ...vals) => safe(strings.reduce((out, s, i) => out + s + (i < vals.length ? part(vals[i]) : ''), ''));
export const str = v => part(v);

const SVG = {
  'bong-da': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 8l3.5 2.5-1.3 4h-4.4l-1.3-4zM12 8V3.5m3.5 7 4.8-1.6m-6.1 5.6 2.7 4m-7.1-4-2.7 4m1.4-7.6L3.7 8.9',
  pickleball: 'M7 3h6a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm3 13v5m8-4a2 2 0 1 0 0 .01',
  tennis: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM5.6 5.6a9 9 0 0 1 0 12.8M18.4 5.6a9 9 0 0 0 0 12.8',
  'bong-chuyen': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3a9 9 0 0 1 0 9m0 0a9 9 0 0 1-7.8 4.5M12 12a9 9 0 0 0 7.8 4.5',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01',
  play: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8.5v7l5.5-3.5z',
  photo: 'M3 6h4l2-2h6l2 2h4v14H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  replay: 'M4 4v6h6M4.6 15a8 8 0 1 0 1.8-8.4L4 10',
  job: 'M3 7h18v13H3zM9 7V4h6v3M3 13h18',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
};
export const icon = name => SVG[name]
  ? safe(`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${SVG[name]}"/></svg>`)
  : safe(baseIcon(name).__html);

export const money = n => Number(n).toLocaleString('vi-VN') + 'đ';
export const dmy = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '';
export const dmyy = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
