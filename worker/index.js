// 4S Media Worker: static site (html/) + API on D1 + images on R2.
//   GET  /api/db                 whole site data (same shape as assets/data/db.json), cached per data version
//   POST /api/orders             place a shop order (COD)
//   /api/auth/*                  OTP login through the GAS CMS (worker/auth.js)
//   /api/admin/*                 admin writes, by role (worker/admin.js)
//   GET  /media/<key>            images uploaded from /quan-tri (R2)
import { fail, HttpError } from './lib.js';
import { dbResponse } from './data.js';
import { authRoute } from './auth.js';
import { adminRoute, placeOrder } from './admin.js';

// Old URLs merged into other pages (requirement.md); same table as assets/js/routes.js.
const MOVED = { '/ket-qua': ['/lich-thi-dau', { tab: 'da-da' }], '/giao-huu': ['/lich-thi-dau', { loai: 'giao-huu' }], '/cau-lac-bo': ['/giai-dau', {}] };

// Pages of records created in admin after the last static build: serve the app shell (404.html,
// which renders from /api/db in the browser) with status 200 when the record exists.
const DYNAMIC = [
  [/^\/truc-tiep\/(\d+)$/, (env, id) => env.DB.prepare('SELECT 1 FROM matches WHERE id = ?').bind(Number(id))],
  [/^\/giai-dau\/(\d+)(?:\/.*)?$/, (env, id) => env.DB.prepare('SELECT 1 FROM tournaments WHERE id = ?').bind(Number(id))],
  [/^\/shop\/([a-z0-9-]+)$/, (env, slug) => env.DB.prepare("SELECT 1 FROM items WHERE kind = 'product' AND json_extract(data, '$.slug') = ?").bind(slug)],
  [/^\/tuyen-dung\/([a-z0-9-]+)$/, (env, slug) => env.DB.prepare("SELECT 1 FROM items WHERE kind = 'job' AND key = ?").bind(slug)],
];

async function shell(req, env, status) {
  const r = await env.ASSETS.fetch(new Request(new URL('/404.html', req.url)));
  return new Response(r.body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

async function media(req, env, key) {
  if (!/^img\/[\w/-]+\.\w+$/.test(key)) return fail(404, 'Không tìm thấy');
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag);
  h.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(obj.body, { headers: h });
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    const path = u.pathname.replace(/\/+$/, '') || '/';
    try {
      if (path === '/api/db' && req.method === 'GET') return await dbResponse(env, ctx);
      if (path === '/api/orders' && req.method === 'POST') return await placeOrder(req, env);
      if (path.startsWith('/api/auth/')) return await authRoute(req, env, path);
      if (path.startsWith('/api/admin/')) return await adminRoute(req, env, path);
      if (path.startsWith('/api/')) return fail(404, 'Không tìm thấy');
      if (path.startsWith('/media/')) return await media(req, env, path.slice(7));
      if (MOVED[path]) {
        const [to, extra] = MOVED[path];
        const q = new URLSearchParams({ ...Object.fromEntries(u.searchParams), ...extra }).toString();
        return Response.redirect(new URL(to + (q ? '?' + q : ''), u.origin).toString(), 301);
      }
      // Static file missing (run_worker_first does not list these paths, so we only get here on a miss).
      for (const [re, q] of DYNAMIC) {
        const m = re.exec(path);
        if (m && await q(env, m[1]).first()) return shell(req, env, 200);
      }
      return shell(req, env, 404);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message);
      console.error(e);
      return fail(500, 'Lỗi máy chủ, vui lòng thử lại');
    }
  },
};
