// Login for /quan-tri. Accounts and OTP e-mails live in the Google Apps Script CMS (sheet Users,
// roles root > admin > editor): one account list for both the news CMS and the tournament admin.
// The Worker only keeps its own session (cookie 4s_s → D1 sessions) and re-checks the role every 10 minutes.
import { json, fail, sha256, randomHex, str, HttpError } from './lib.js';

const COOKIE = '4s_s';
const TTL = 30 * 86400; // seconds
const RECHECK = 10 * 60 * 1000;
export const RANK = { editor: 1, admin: 2, root: 3 };

async function gas(env, payload) {
  if (!env.GAS_URL || !env.AUTH_SECRET) throw new HttpError(503, 'Chưa cấu hình đăng nhập (GAS_URL / AUTH_SECRET)');
  const res = await fetch(env.GAS_URL, {
    method: 'POST', redirect: 'follow',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ api: 'auth', secret: env.AUTH_SECRET, ...payload }),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new HttpError(502, 'Máy chủ đăng nhập (Google Apps Script) không phản hồi đúng'); }
}

const readCookie = req => (req.headers.get('cookie') || '').split(/;\s*/).map(c => c.split('=')).find(([k]) => k === COOKIE)?.[1] || null;
const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// Current session or null. Drops sessions whose account was removed or demoted to nothing.
export async function session(req, env) {
  const token = readCookie(req);
  if (!token) return null;
  const hash = await sha256(token);
  const s = await env.DB.prepare('SELECT email, role, expires_at, checked_at FROM sessions WHERE token_hash = ?').bind(hash).first();
  if (!s || s.expires_at < Date.now()) return null;
  if (Date.now() - s.checked_at > RECHECK) {
    let r;
    try { r = await gas(env, { op: 'role', email: s.email }); } catch { return { email: s.email, role: s.role }; } // GAS down: keep the last known role
    if (!r.ok || !RANK[r.role]) { await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run(); return null; }
    await env.DB.prepare('UPDATE sessions SET role = ?, checked_at = ? WHERE token_hash = ?').bind(r.role, Date.now(), hash).run();
    return { email: s.email, role: r.role };
  }
  return { email: s.email, role: s.role };
}

export async function requireRole(req, env, min) {
  const s = await session(req, env);
  if (!s) throw new HttpError(401, 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại');
  if ((RANK[s.role] || 0) < RANK[min]) throw new HttpError(403, 'Tài khoản của bạn không có quyền làm việc này');
  return s;
}

export async function authRoute(req, env, path) {
  if (path === '/api/auth/me' && req.method === 'GET') {
    const s = await session(req, env);
    return json({ ok: true, user: s });
  }
  if (req.method !== 'POST') return fail(405, 'Method not allowed');
  const b = await req.json().catch(() => ({}));
  const email = str(b.email, 120).toLowerCase();
  if (path === '/api/auth/request') {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, 'Email không hợp lệ');
    const r = await gas(env, { op: 'request', email });
    return r.ok ? json({ ok: true }) : fail(400, r.error || 'Không gửi được mã');
  }
  if (path === '/api/auth/verify') {
    const code = str(b.code, 12);
    const r = await gas(env, { op: 'verify', email, code });
    if (!r.ok || !RANK[r.role]) return fail(400, r.error || 'Mã không đúng');
    const token = randomHex(32);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
      env.DB.prepare('INSERT INTO sessions (token_hash, email, role, expires_at, checked_at) VALUES (?, ?, ?, ?, ?)')
        .bind(await sha256(token), email, r.role, Date.now() + TTL * 1000, Date.now()),
    ]);
    return json({ ok: true, user: { email, role: r.role } }, 200, { 'set-cookie': cookie(token, TTL) });
  }
  if (path === '/api/auth/logout') {
    const token = readCookie(req);
    if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  }
  return fail(404, 'Không tìm thấy');
}
