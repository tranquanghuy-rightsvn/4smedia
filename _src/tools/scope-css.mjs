// Scope the old portal stylesheet under `.x-page` so inner pages keep their layout inside the
// xoilac shell without leaking into it. Usage: node _src/tools/scope-css.mjs <old-style.css> > _src/portal.css
import fs from 'node:fs';

const SCOPE = '.x-page';
let css = fs.readFileSync(process.argv[2], 'utf8');
css = css.replace(/@font-face\s*{[^}]*}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

const scopeSel = sel => sel.split(',').map(s => {
  s = s.trim();
  if (!s) return s;
  if (/^(:root|html|body)$/.test(s)) return SCOPE;
  if (/^(html|body)\s+/.test(s)) return s.replace(/^(html|body)\s+/, `${SCOPE} `);
  return `${SCOPE} ${s}`;
}).join(', ');

// Walk blocks; prefix selectors of style rules, recurse into @media/@supports, copy @keyframes.
function walk(src) {
  let out = '', i = 0;
  while (i < src.length) {
    const open = src.indexOf('{', i);
    if (open < 0) break;
    const head = src.slice(i, open).trim();
    let depth = 1, j = open + 1;
    while (j < src.length && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; }
    const body = src.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) out += `${head} {\n${walk(body)}}\n`;
    else if (head.startsWith('@')) out += `${head} {${body}}\n`;
    else if (head.includes('[data-floodlit]')) { /* old green-frame tokens: the dark tokens apply everywhere now */ }
    else out += `${scopeSel(head)} {${body}}\n`;
    i = j;
  }
  return out;
}
process.stdout.write(walk(css));
