// Local static server that mimics the production host: /path → /path/index.html, unknown → 404.html.
// Usage: node _src/dev/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const port = Number(process.argv[2] || 4173);

async function file(p) {
  try { const s = await stat(p); return s.isDirectory() ? file(join(p, 'index.html')) : p; } catch { return null; }
}

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let p = await file(join(ROOT, path)), status = 200;
  if (!p) { p = join(ROOT, '404.html'); status = 404; }
  res.writeHead(status, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(p));
}).listen(port, () => console.log(`http://localhost:${port}`));
