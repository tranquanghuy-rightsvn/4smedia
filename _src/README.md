# 4S Media — mã nguồn trang demo

Site là HTML tĩnh ở thư mục gốc; thư mục `_src/` chứa dữ liệu gốc, bộ build và test (không cần `node_modules`).

## Build lại

```sh
node _src/build-db.mjs   # seed → assets/data/db.json
node _src/build.mjs      # db.json → <route>/index.html + 404.html
```

`build.mjs` render sẵn mọi trang (SEO), trình duyệt sau đó render lại từ `db.json` + localStorage qua `assets/js/router.js`.
Trang không có file sẵn (ví dụ trận giao hữu thêm trong quản trị) được phục vụ bởi `404.html`; host cần trả `404.html` cho đường dẫn lạ (Vercel, Netlify mặc định đã làm vậy).

## Chạy thử

```sh
node _src/dev/serve.mjs 4173     # server tĩnh có fallback 404.html
node --test _src/test/           # unit test
NODE_PATH=<thư mục có playwright>/node_modules node _src/test/e2e.mjs   # e2e (cần server đang chạy)
```

`e2e.mjs` nhận thêm `BASE`, `CHROME` (đường dẫn trình duyệt) và `SHOTS` (thư mục lưu ảnh chụp).

## Quản trị demo

- Địa chỉ: `/quan-tri`
- Tài khoản: `admin` / `4smedia`
- Mọi thay đổi chỉ lưu trên trình duyệt đang dùng. Nút “Khôi phục dữ liệu demo” xoá chúng.

## Khoá localStorage

| Khoá | Nội dung |
| --- | --- |
| `4s.overrides` | Sửa trận, giải, banner và trận giao hữu thêm mới |
| `4s.cart` | Giỏ hàng `[{id, qty}]` |
| `4s.orders` | Đơn hàng demo đã đặt |
| `4s.admin` | Trạng thái đăng nhập quản trị |

## Cấu trúc

- `_src/seed/` — dữ liệu gốc: giải bóng đá thật (`football/t*.json`) và dữ liệu demo (`demo.mjs`).
- `assets/js/store.js` — lớp dữ liệu (dời ngày theo hôm nay, overrides, giỏ hàng).
- `assets/js/routes.js` — bảng route dùng chung cho build và trình duyệt.
- `assets/js/pages/*.js` — từng loại trang: `view()` trả HTML, `mount()` gắn hành vi.
- `_src/docs/` — thiết kế và kế hoạch triển khai.
