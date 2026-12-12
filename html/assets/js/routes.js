// Route table shared by the browser router and the static build.
// resolve(store, url) → { view: {body,title,active,sport,description} | {redirect}, mod } — never null.
import * as home from './pages/home.js';
import * as live from './pages/live.js';
import * as tournament from './pages/tournament.js';
import * as lists from './pages/lists.js';
import * as shop from './pages/shop.js';
import * as jobs from './pages/jobs.js';
import * as admin from './pages/admin.js';
import * as auth from './pages/auth.js';
import * as news from './pages/news.js';
import { html, str } from './html.js';

// Old URLs merged into other pages (requirement.md "Trang cũ không có trên menu").
const MOVED = [
  [/^\/ket-qua$/, q => '/lich-thi-dau?' + new URLSearchParams({ ...q, tab: 'da-da' })],
  [/^\/giao-huu$/, q => '/lich-thi-dau?' + new URLSearchParams({ ...q, loai: 'giao-huu' })],
  [/^\/cau-lac-bo$/, () => '/giai-dau'],
];
export const movedTo = (path, query = {}) => MOVED.find(([re]) => re.test(path))?.[1](query) || null;

const ROUTES = [
  [/^\/$|^\/the-thao\/[^/]+$/, home],
  [/^\/truc-tiep\/[^/]+$/, live],
  [/^\/giai-dau(\/|$)/, tournament],
  [/^\/(lich-thi-dau|bang-xep-hang|highlight|anh|truyen-thong)$/, lists],
  [/^\/tin-tuc(\/|$)/, news],
  [/^\/shop(\/|$)/, shop],
  [/^\/tuyen-dung(\/|$)/, jobs],
  [/^\/quan-tri$/, admin],
  [/^\/(dang-nhap|dang-ky|quen-mat-khau)$/, auth],
];

export const DESC = 'Lịch thi đấu, tỉ số trực tiếp, livestream và hình ảnh bóng đá, pickleball, tennis, bóng chuyền phong trào Đà Nẵng – 4S Media.';

const missing = () => ({
  body: str(html`<div class="nf"><h1>Không tìm thấy trang</h1><p>Trang này không tồn tại hoặc đã được chuyển đi.</p><p><a class="btn btn-gold" href="/">Về trang chủ</a></p></div>`),
  title: 'Không tìm thấy trang', active: '',
});

export function resolve(store, url, hash = '') {
  const [raw, qs = ''] = url.split('?');
  const path = raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  const query = Object.fromEntries(new URLSearchParams(qs));
  const params = path.split('/').filter(Boolean);
  const moved = movedTo(path, query);
  if (moved) return { view: { redirect: moved }, mod: null };
  const hit = ROUTES.find(([re]) => re.test(path));
  const mod = hit?.[1];
  const view = mod && mod.view({ store, path, params, query, hash });
  return view ? { view, mod } : { view: missing(), mod: null };
}

export const fullTitle = t => (t ? `${t} | 4S Media` : '4S Media – Lịch thi đấu, tỉ số và livestream thể thao phong trào');
