// Small helpers shared by the Worker modules.
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
export const fail = (status, error) => json({ ok: false, error }, status);
export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
export const bad = msg => new HttpError(400, msg);

export const vnToday = (now = Date.now()) => new Date(now + 7 * 3600000).toISOString().slice(0, 10);
export const nowIso = () => new Date().toISOString();

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const randomHex = (n = 32) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function body(req, max = 200000) {
  const text = await req.text();
  if (text.length > max) throw bad('Dữ liệu gửi lên quá lớn');
  try { return text ? JSON.parse(text) : {}; } catch { throw bad('Dữ liệu không hợp lệ'); }
}

// ---- value cleaners (never trust the admin form) ----
export const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
export const optStr = (v, max = 300) => { const s = str(v, max); return s || null; };
export const int = (v, { min = 0, max = 1e9 } = {}) => {
  if (v === '' || v == null) return null;
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
export const date = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
export const time = v => (/^\d{2}:\d{2}$/.test(String(v || '')) ? String(v) : null);
// http(s) links only; `local` also allows in-site paths such as /shop/abc or /media/x.jpg
export const url = (v, local = false) => {
  const s = str(v, 600);
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  if (local && /^\/(?!\/)[^\s"'<>]*$/.test(s)) return s;
  return null;
};
export const color = v => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : null);
export const slugify = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
