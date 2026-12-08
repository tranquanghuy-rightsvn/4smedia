// /tuyen-dung, /tuyen-dung/{slug}
import { html, str, icon } from '../html.js';

const perks = ['Lịch làm việc linh hoạt theo lịch giải', 'Làm việc cùng đội ngũ trẻ, mê thể thao', 'Được đào tạo thiết bị livestream chuyên nghiệp'];

function list(store) {
  return html`<div class="pt-wrap list-page jobs">
    <header class="page-title"><h1>Tuyển dụng</h1><p>4S Media đang tìm người cùng làm livestream, hình ảnh và dữ liệu cho thể thao phong trào Đà Nẵng.</p></header>
    <ul class="job-list">${store.jobs().map(j => html`<li><a class="job-row" href="/tuyen-dung/${j.slug}"><span class="job-main"><b>${j.title}</b><small>${j.desc}</small></span>
      <span class="job-meta"><span>${j.type}</span><span>${j.place}</span><strong>${j.salary}</strong></span>${icon('arrow')}</a></li>`)}</ul></div>`;
}

function detail(store, j) {
  return html`<div class="pt-wrap list-page jobs">
    <header class="page-title"><nav class="crumbs" aria-label="Đường dẫn"><a href="/tuyen-dung">Tuyển dụng</a><span>${j.title}</span></nav><h1>${j.title}</h1>
      <p class="job-tags"><span>${j.type}</span><span>${j.place}</span><strong>${j.salary}</strong></p></header>
    <div class="job-grid"><article class="job-body">
      <h2>Mô tả công việc</h2><p>${j.desc}</p>
      <h2>Yêu cầu</h2><ul>${j.reqs.map(r => html`<li>${r}</li>`)}</ul>
      <h2>Quyền lợi</h2><ul>${perks.map(r => html`<li>${r}</li>`)}</ul></article>
    <form class="co-form job-form" data-apply novalidate><fieldset><legend>Ứng tuyển</legend>
      <label><span>Họ tên</span><input name="name" autocomplete="name" required></label>
      <label><span>Số điện thoại</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required></label>
      <label><span>Email</span><input name="email" type="email" autocomplete="email"></label>
      <label><span>Link CV</span><input name="cv" type="url" placeholder="Google Drive, PDF..."></label>
      <label><span>Giới thiệu ngắn</span><textarea name="intro" rows="4"></textarea></label>
      <p class="co-err" data-co-err role="alert" hidden></p>
      <button class="btn btn-gold btn-block" type="submit">Gửi hồ sơ</button></fieldset>
      <p class="apply-ok" data-apply-ok role="status" hidden>Đã nhận hồ sơ, 4S Media sẽ liên hệ trong 3 ngày làm việc.</p></form></div></div>`;
}

export function view({ store, params = [] }) {
  if (String(params[0] || '').split('?')[0] !== 'tuyen-dung') return null;
  if (!params[1]) return { body: str(list(store)), title: 'Tuyển dụng', active: '/tuyen-dung' };
  const j = store.job(params[1]);
  if (!j) return { body: str(html`<div class="pt-wrap list-page"><header class="page-title"><h1>Không tìm thấy vị trí</h1></header><p><a class="btn btn-gold" href="/tuyen-dung">Xem các vị trí đang tuyển</a></p></div>`), title: 'Không tìm thấy vị trí', active: '/tuyen-dung' };
  return { body: str(detail(store, j)), title: j.title + ' – Tuyển dụng', active: '/tuyen-dung' };
}

// Demo only: nothing is sent.
export function mount(root) {
  root.addEventListener('submit', e => {
    const f = e.target.closest('[data-apply]');
    if (!f) return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), err = f.querySelector('[data-co-err]');
    const bad = !d.name?.trim() ? 'Vui lòng nhập họ tên.' : !/^0\d{9}$/.test((d.phone || '').replace(/\s/g, '')) ? 'Số điện thoại cần 10 số, bắt đầu bằng 0.' : '';
    if (bad) { err.textContent = bad; err.hidden = false; return; }
    f.querySelector('fieldset').hidden = true;
    f.querySelector('[data-apply-ok]').hidden = false;
  });
}
