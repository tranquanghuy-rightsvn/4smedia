// /tin-tuc and /tin-tuc/{slug}. Articles are written in the Google Apps Script CMS, committed to
// data/news*.json and pre-rendered by _src/build.mjs. The browser store only carries the list
// (assets/data/news.json); an article body stays as the pre-rendered HTML (view.keep).
import { html, str, safe, dmyy } from '../html.js';

const PAGE = 12;
const cover = a => a.cover || '/assets/brand/v2-stadium.webp';

export const newsCard = a => html`<li><a class="news-card" href="/tin-tuc/${a.slug}"><img src="${cover(a)}" alt="" width="480" height="270" loading="lazy"><span class="nc-body"><small>${dmyy(a.date)}</small><b>${a.title}</b>${a.description ? html`<p>${a.description}</p>` : ''}</span></a></li>`;

function list(store, q) {
  const all = store.news();
  const page = Math.max(1, Number(q.trang) || 1), pages = Math.max(1, Math.ceil(all.length / PAGE));
  const shown = all.slice((page - 1) * PAGE, page * PAGE);
  return html`<div class="pt-wrap list-page"><header class="page-title"><h1>Tin tức</h1><p>Tin giải đấu, hậu trường và hoạt động của 4S Media.</p></header>
    ${shown.length ? html`<ul class="news-grid">${shown.map(newsCard)}</ul>` : html`<p class="empty">Chưa có bài viết.</p>`}
    ${pages > 1 ? html`<nav class="x-tabs" aria-label="Trang">${Array.from({ length: pages }, (_, i) => html`<a href="/tin-tuc${i ? '?trang=' + (i + 1) : ''}"${i + 1 === page ? safe(' aria-current="page"') : ''}>${i + 1}</a>`)}</nav>` : ''}</div>`;
}

export function article(a, more = []) {
  return html`<div class="pt-wrap"><article class="news-article" data-article="${a.slug}">
    <h1>${a.title}</h1><p class="na-meta">${dmyy(a.date)} · 4S Media</p>
    ${a.cover ? html`<img class="na-cover" src="${a.cover}" alt="${a.title}" width="1200" height="675">` : ''}
    <div class="na-content">${safe(a.content || '')}</div></article>
    ${more.length ? html`<section class="panel" style="margin-top:28px"><header class="panel-head"><h2>Tin khác</h2><a href="/tin-tuc">Tất cả</a></header><ul class="news-grid">${more.map(newsCard)}</ul></section>` : ''}</div>`;
}

export function view({ store, path = '', params = [], query }) {
  const q = query || Object.fromEntries(new URLSearchParams(path.split('?')[1] || ''));
  if (!params[1]) return { body: str(list(store, q)), title: 'Tin tức', active: '/tin-tuc' };
  const a = store.newsItem(params[1]);
  if (!a) return { body: str(html`<div class="pt-wrap nf"><h1>Không tìm thấy bài viết</h1><p><a class="btn btn-gold" href="/tin-tuc">Xem tin tức khác</a></p></div>`), title: 'Không tìm thấy bài viết', active: '/tin-tuc' };
  const more = store.news().filter(x => x.slug !== a.slug).slice(0, 3);
  // In the browser the body is not in the store: keep the pre-rendered article.
  return { body: a.content == null ? null : str(article(a, more)), keep: a.content == null, title: a.title, description: a.description, image: a.cover, active: '/tin-tuc' };
}
