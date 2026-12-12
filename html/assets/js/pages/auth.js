// /dang-nhap, /dang-ky, /quen-mat-khau — viewer accounts. The demo has no auth backend:
// submits end with a connection notice after the busy state (same behaviour as the old site).
import { html, str, icon, safe } from '../html.js';
import { BRAND } from '../render.js';

const G = '<svg class="g-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

const field = (label, type, name, ph, ac, extra = '') =>
  `<label>${label}<input type="${type}" name="${name}" required placeholder="${ph}" autocomplete="${ac}"${extra}></label>`;

const PAGES = {
  'dang-nhap': {
    title: 'Đăng nhập', lead: 'Theo dõi giải đấu và đội bóng của bạn.', mode: 'login', submit: 'Đăng nhập', google: true,
    fields: field('Địa chỉ Gmail', 'email', 'email', 'tenban@gmail.com', 'email') + field('Mật khẩu', 'password', 'password', 'Mật khẩu', 'current-password')
      + '<a class="forgot-password" href="/quen-mat-khau">Quên mật khẩu?</a>',
    sw: ['Chưa có tài khoản?', '/dang-ky', 'Đăng ký'],
  },
  'dang-ky': {
    title: 'Đăng ký tài khoản', lead: 'Tạo tài khoản để quản lý giải đấu của riêng bạn.', mode: 'signup', submit: 'Tạo tài khoản', google: true,
    fields: field('Họ và tên', 'text', 'name', 'Nguyễn Văn A', 'name') + field('Địa chỉ Gmail', 'email', 'email', 'tenban@gmail.com', 'email')
      + field('Mật khẩu', 'password', 'password', 'Tối thiểu 6 ký tự', 'new-password', ' minlength="6"') + field('Nhập lại mật khẩu', 'password', 'confirm', 'Nhập lại mật khẩu', 'new-password', ' minlength="6"'),
    sw: ['Đã có tài khoản?', '/dang-nhap', 'Đăng nhập'],
  },
  'quen-mat-khau': {
    title: 'Quên mật khẩu', lead: 'Nhập Gmail đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.', mode: 'forgot', submit: 'Gửi liên kết', google: false,
    fields: field('Địa chỉ Gmail', 'email', 'email', 'tenban@gmail.com', 'email'),
    sw: ['Nhớ mật khẩu rồi?', '/dang-nhap', 'Đăng nhập'],
  },
};

export function view({ params = [] }) {
  const p = PAGES[params[0]];
  if (!p) return null;
  const body = html`<div class="pt-wrap auth-page"><div class="auth-grid">
    <div class="auth-aside" data-floodlit aria-hidden="true"><img src="${BRAND.full}" alt="" width="320" height="320"></div>
    <section class="auth-dialog" aria-labelledby="auth-title">
      <a class="auth-close" href="/" aria-label="Về trang chủ">${icon('close')}</a>
      <h1 id="auth-title">${p.title}</h1><p>${p.lead}</p>
      ${p.google ? html`<button class="google-auth" type="button">${safe(G)} Tiếp tục bằng Google</button><div class="auth-divider"><span>hoặc</span></div>` : ''}
      <form data-auth="${p.mode}">${safe(p.fields)}<button type="submit">${p.submit}</button></form>
      <p class="auth-switch">${p.sw[0]} <a href="${p.sw[1]}">${p.sw[2]}</a></p>
    </section></div></div>`;
  return { body: str(body), title: p.title, active: '/' + params[0] };
}

const NETWORK = 'Chưa thể kết nối hệ thống đăng nhập. Vui lòng kiểm tra mạng và thử lại.';

export function mount(root) {
  const form = root.querySelector('form[data-auth]');
  if (!form) return;
  const dialog = form.closest('.auth-dialog'), submit = form.querySelector('button[type="submit"]');
  const message = (text, kind) => {
    dialog.querySelector('.auth-message')?.remove();
    if (!text) return;
    const box = document.createElement('div');
    box.className = 'auth-message ' + kind;
    box.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    box.textContent = text;
    dialog.insertBefore(box, dialog.querySelector('.auth-switch'));
  };
  dialog.querySelector('.google-auth')?.addEventListener('click', () =>
    message('Đăng nhập Google đang chờ kích hoạt. Bạn có thể dùng Gmail và mật khẩu bên dưới.', 'info'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (form.dataset.auth === 'signup' && form.password.value !== form.confirm.value) {
      message('Mật khẩu nhập lại không khớp.', 'error'); form.confirm.focus(); return;
    }
    const label = submit.textContent, buttons = dialog.querySelectorAll('button');
    message('');
    buttons.forEach(b => { b.disabled = true; });
    submit.textContent = 'Đang xử lý...';
    setTimeout(() => {
      buttons.forEach(b => { b.disabled = false; });
      submit.textContent = label;
      message(form.dataset.auth === 'forgot' ? 'Chưa thể gửi email lúc này. Vui lòng thử lại sau.' : NETWORK, 'error');
    }, 900);
  });
}
