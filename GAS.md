# GAS.md — CMS tin tức + tài khoản quản trị 4S Media

Nguồn chân lý cho mọi code trong `gas/` (Google Apps Script). Đọc file này TRƯỚC khi sửa
`gas/Code.js`, `app.html`, `js.html`, `css.html`, `index.html`. Đổi field/quy tắc nào thì sửa
cả code lẫn file này trong cùng 1 lượt.

- Playbook: skill `free-cms-static-site-pipeline`, dự án mẫu xevip.
- Script ID: `17IKY7VldeysQtqLopX_ptwOfUDplc2-d5ZpMVk6f2Yn9OzNvNAuvm3GO`
- URL web app (`/exec`, cố định qua các lần deploy): xem `html/assets/js/config.js` (`CMS_URL`).
- Thư mục `gas/` KHÔNG track git (gitignore). Đẩy lên bằng `npx -y @google/clasp@3 push`
  (clasp v2 lỗi `access_token`).

## 0. Phạm vi — đúng 3 việc

1. **Tin tức**: viết/sửa/xoá, publish thẳng lên GitHub. CI build lại trang `/tin-tuc`.
2. **Người dùng**: danh sách email được phép đăng nhập, kèm quyền. CHỈ root quản lý.
3. **Cổng xác thực cho Worker**: trang `/quan-tri` (giải đấu, trận, shop… lưu ở Cloudflare D1)
   dùng CHUNG danh sách tài khoản và OTP này, qua `doPost({api:"auth"})`.

Phần giải đấu/trận/shop KHÔNG nằm trong GAS mà nằm ở `worker/` + D1.

```
I. Đối với tính năng đăng nhập:
  1. Luồng: gửi OTP qua email -> nhập mã -> vào trang. Không mật khẩu.
  2. Chỉ email có trong sheet Users (hoặc chủ script) mới được gửi OTP.
  3. Chủ script (người deploy) luôn là root ngầm định, không cần dòng trong Users, không hiện
     trong UI quản lý người dùng.
  4. Phân quyền 3 cấp root > admin > editor:
     - editor : viết/sửa/xoá tin tức. Ở /quan-tri: chỉ cập nhật trận (tỉ số, ghi bàn, thẻ,
                trạng thái, link live/ảnh) + link pickleball.
     - admin  : như editor, thêm ở /quan-tri: giải đấu, đội, tạo/xoá trận, shop, đơn hàng,
                tuyển dụng, highlight, banner.
     - root   : như admin + quản lý người dùng (tab "Người dùng" trong CMS).
     CMS_MANAGEABLE_ROLES = ["admin", "editor"]; quyền root chỉ cấp bằng cách sửa tay Sheet.
  5. OTP sống 10 phút, cooldown 60 giây, tối đa 5 lần nhập sai. Token phiên CMS sống 30 ngày
     (localStorage). Phiên /quan-tri: cookie HttpOnly 30 ngày do Worker cấp, Worker hỏi lại
     quyền (op "role") mỗi 10 phút nên gỡ quyền trong Sheet có hiệu lực trong ≤10 phút.
  6. Server luôn tự kiểm tra quyền (requireRole_ ở GAS, requireRole ở Worker).
  7. Cổng xác thực Worker: POST text/plain JSON
       {api:"auth", secret, op:"request"|"verify"|"role", email, code}
     secret phải bằng Script Property AUTH_SECRET (cùng giá trị secret AUTH_SECRET của Worker).
     Trả {ok:true, email, role} hoặc {ok:false, error}. "request" dùng chung requestOtp,
     "verify" dùng chung checkOtp_ (đúng mã thì huỷ mã ngay).

II. Đối với viết tin tức (KHÔNG chia chuyên mục):
  1. Field có ô nhập:
     - Tiêu đề
     - URL (slug): tự sinh từ tiêu đề, bỏ dấu, bất biến sau lần Lưu đầu (mục III).
     - Mô tả: 1 ô, dùng cho cả thẻ tin ở /tin-tuc lẫn meta description.
     - Ảnh bìa: bắt buộc trước khi Lưu.
     - Nội dung: TinyMCE tự host (https://4smedia.vn/vendor/tinymce/, bản 6.8.5): đoạn văn,
       H2/H3/H4, đậm/nghiêng/gạch chân, danh sách, link, bảng, mã HTML.
       CÓ chèn ảnh trong nội dung: nút "Chèn ảnh" nhanh (quickimage, mở thẳng file picker),
       ảnh bọc <figure> + <figcaption>, alt tự theo caption hoặc tiêu đề.
  2. Server tự suy: date (ngày Lưu lần đầu, giữ nguyên khi sửa), seo_title
     ("<Tiêu đề> | 4S Media"), cover_alt, cover ("<slug>-cover.jpg"), updated_at.
  3. Danh sách trong CMS: GAS đọc data/news.json qua Contents API trong boot() (luôn mới nhất).
  4. Ảnh: nén ở client bằng canvas, cạnh dài ≤1600px, JPEG 0.85, publish thẳng GitHub ngay khi
     chọn. Ảnh RIÊNG 1-1 theo slug: bìa html/images/<slug>-cover.jpg, nội dung
     html/images/<slug>-content-<N>.jpg (N tăng dần, không đánh số lại). Trong content_html ảnh
     lưu dạng tuyệt đối "/images/<file>".

III. Đối với sửa tin:
   - Slug bất biến: chặn cả server lẫn client (disable ô). Tải ảnh bìa/chèn ảnh xong cũng khoá.
   - Lúc soạn, ảnh hiển thị qua raw.githubusercontent.com, lúc Lưu đổi lại "/images/...".
   - Mở form "tin mới" luôn reset trạng thái disabled của ô slug.

IV. Đối với xoá tin:
   - Xoá data/news/<slug>.json + gỡ khỏi data/news.json (ghi SAU CÙNG) + xoá ảnh bìa và mọi
     ảnh <slug>-content-* (ảnh riêng 1-1 nên xoá kèm an toàn).
   - Có popup xác nhận Huỷ/Xoá trước khi xoá.

V. Form công khai Liên hệ: Không áp dụng. Trang /truyen-thong chỉ có số điện thoại/Zalo
   0935.111.552.

VI. Form công khai Đơn hàng: Không áp dụng ở GAS. Đơn shop (COD) do Worker nhận
   (POST /api/orders, lưu D1, honeypot _hp, tối đa 5 đơn/10 phút/số điện thoại).

VII. UX chung (giữ nguyên như bản mẫu xevip):
   - Popup xác nhận và popup thông báo riêng biệt, không alert()/confirm() native.
   - Nút async có spinner; danh sách tự cập nhật sau Lưu/Xoá; chuyển tab không tải lại.
   - boot() 1 lượt; lần sau hiện từ cache rồi làm mới ngầm (stale-while-revalidate).
   - Key localStorage (trừ token) có hậu tố CLIENT_BUILD = MD5 của app.html + js.html, tự đổi
     mỗi khi sửa client, không cần tăng tay.
   - CMS nhúng iframe ở https://4smedia.vn/quan-tri/tin-tuc (html/_src/cms-embed.html), có
     link mở thẳng URL /exec khi nhúng treo.

VIII. Kiến trúc lưu trữ:
   - Google Sheet "4S Media CMS Data" (tự tạo lần đầu, id lưu vào SPREADSHEET_ID):
     Users: email | role   (role ∈ root, admin, editor)
   - GitHub repo tranquanghuy-rightsvn/4smedia (Contents API):
     data/news.json              index: [{slug,title,description,date,cover,cover_alt,updated_at}]
     data/news/<slug>.json       chi tiết: index + content_html, seo_title, breadcrumb
     html/images/<slug>-cover.jpg, html/images/<slug>-content-<N>.jpg
   - data/news.json luôn ghi SAU CÙNG. Mỗi commit lên master kích hoạt Cloudflare Workers Builds
     (repo đã nối Git trong dashboard Cloudflare, KHÔNG dùng GitHub Actions):
       Build command : node html/_src/build.mjs
       Deploy command: npx wrangler deploy
     build.mjs đổi cover "<file>" thành "/images/<file>", content_html thành content.
   - Độ trễ từ lúc Lưu tới lúc lên 4smedia.vn: khoảng 1–3 phút (thời gian Cloudflare build).

IX. Bug đã gặp ở dự án này:
   - clasp@2 pull lỗi "Cannot read properties of undefined (reading 'access_token')" — dùng
     `npx -y @google/clasp@3`.

X. Script Properties (Project Settings > Script Properties):
   - GITHUB_TOKEN   fine-grained token, quyền Contents: Read and write, chỉ repo 4smedia.
   - GITHUB_OWNER   tranquanghuy-rightsvn
   - GITHUB_REPO    4smedia
   - GITHUB_BRANCH  master
   - AUTH_SECRET    chuỗi bí mật dùng chung với Worker (wrangler secret put AUTH_SECRET).
   - SPREADSHEET_ID KHÔNG tự điền, code tự tạo.
```

## Triển khai (làm theo thứ tự)

1. `cd gas && npx -y @google/clasp@3 push --force`
2. Mở trình soạn Apps Script, chọn hàm `setup` → Chạy → cấp đủ quyền Google hỏi. Xem log:
   phải ra "GitHub: OK" và không còn dòng "THIẾU Script Properties".
3. Cập nhật bản deploy hiện có (giữ nguyên URL /exec):
   `npx -y @google/clasp@3 update-deployment AKfycbwrc9AasZKYre726IgQjb63J97zAMc55ZnJ-l9TQs8JXxxsIT2r_tcaNuC_2iBiK_fDHg`
   Trong Deploy > Manage deployments, bản này phải là "Execute as: Me", "Who has access: Anyone".
4. Đổi AUTH_SECRET: đặt cùng 1 giá trị ở Script Properties và `npx wrangler secret put AUTH_SECRET`.
