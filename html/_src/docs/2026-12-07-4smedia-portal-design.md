# 4S Media: cổng thể thao đa môn (bản demo chào khách)

Ngày: 07/12/2026 · Trạng thái: chờ duyệt

## 1. Mục đích

Đây là bản demo để chào khách, không phải hệ thống chạy thật. Khách cần thấy 4S Media làm được một cổng thể thao kiểu xoilac nhưng hợp pháp. Cổng gồm:
- lịch và tỉ số nhiều môn
- xem trực tiếp ngay trên web
- ảnh và highlight
- bảng xếp hạng
- shop dụng cụ
- tuyển dụng
- một trang quản trị để ban tổ chức tự nhập trận

Lúc demo, khách sẽ tự bấm thử trang quản trị và giỏ hàng, nên hai phần này phải có tác dụng thật lên các trang còn lại trên cùng trình duyệt.

## 2. Mục tiêu (theo danh sách của anh)

1. **Bố cục theo xoilac:**
   - menu chữ trên cùng
   - hàng tab môn thể thao
   - dải banner
   - băng trượt ngang các trận sắp đá
   - 3 cột: lọc và danh sách giải bên trái, thẻ trận ở giữa, BXH bên phải
2. **Link xem live:** trận đang đá hoặc sắp đá có nút "Xem live". Trận đã kết thúc có nút "Xem lại".
3. **Link ảnh:** trận đã kết thúc có link ảnh trên Google Drive, đặt cạnh link YouTube.
4. **Thẻ tỉ số kiểu xoilac:**
   - dòng trên: tên giải và giờ
   - dòng giữa: đội nhà, tỉ số hoặc "VS", đội khách
   - dòng dưới: tỉ số hiệp 1, thẻ, và nút live, ảnh
5. **Bốn môn:** Bóng đá, Pickleball, Tennis, Bóng chuyền.
6. **Xem trực tiếp trên web:** trang xem trận nhúng YouTube (`youtube-nocookie.com/embed/...`), cạnh khung video là thông tin trận và các trận khác.
7. **Pickleball không có tỉ số:** chỉ có trang giải, gồm link xem, link ảnh và thông tin giải, không có danh sách trận.
8. **Trang quản trị** (`/quan-tri`), gồm:
   - đăng nhập demo
   - danh sách trận, lọc theo môn và giải
   - sửa tỉ số, trạng thái, link YouTube, link ảnh Drive, thẻ vàng và thẻ đỏ (có thể bỏ trống)
   - thêm trận giao hữu
   - sửa link xem và link ảnh của giải pickleball
   - quản lý banner quảng cáo
9. **Banner quảng cáo dụng cụ thể thao** đặt ở vị trí xoilac đặt banner cá cược. Bấm vào thì dẫn tới shop.
10. **Shop** (`/shop`):
    - danh sách sản phẩm, lọc theo môn
    - trang chi tiết sản phẩm
    - giỏ hàng riêng (`/shop/gio-hang`) và trang thanh toán riêng (`/shop/thanh-toan`), có form giao hàng, chọn COD hoặc chuyển khoản (hiện mã QR mẫu), và trang xác nhận đơn
11. **Tuyển dụng** (`/tuyen-dung`): danh sách vị trí và trang chi tiết có form ứng tuyển. Form chỉ báo gửi thành công, không gửi đi đâu.
12. **Highlight** (`/highlight`): lưới video YouTube lọc theo môn. Bấm vào thì phát ngay trên trang.
13. **Bảng xếp hạng và kết quả** (`/bang-xep-hang`, `/ket-qua`): chọn giải trong danh sách, gồm cả giải đã kết thúc lẫn giải đang diễn ra.
14. **Sửa màu logo** cho đúng bản khách gửi. Cần anh gửi file hoặc mã màu, xem mục 9.
15. **Giao hữu:** có loại trận "Giao hữu", không thuộc giải nào, không tính vào BXH, có bộ lọc riêng.
16. **Thẻ vàng và thẻ đỏ là tuỳ chọn:** chỉ hiện khi trận có nhập dữ liệu thẻ.

## 3. Những gì không làm

- Không có backend, database hay cổng thanh toán thật. Không gửi email hay SMS. Không đăng nhập thật.
- Không có kèo, tỉ lệ cược hay nhà cái. Không sao chép hình ảnh, logo hay nội dung của xoilac, chỉ học bố cục.
- Không có livescore cập nhật theo giây. Trạng thái trận lấy theo dữ liệu đã có hoặc do admin nhập.

**Coi là thất bại** nếu:
- sửa trận ở trang quản trị mà trang chủ hoặc trang giải không đổi theo;
- giỏ hàng mất khi chuyển trang;
- có link chết;
- trên mobile bị tràn ngang.

## 4. Ràng buộc

- Chỉ dùng HTML, CSS và JS thuần, không framework. Đặt lên hosting tĩnh là chạy, ví dụ Vercel hiện tại.
- Giữ các URL đang có (353 trang): `/giai-dau/{id}/...`, `/lich-thi-dau`, `/bang-xep-hang`, `/dang-nhap`…
- Giữ thương hiệu 4S Media và quy tắc của DESIGN.md: không viền nặng, không glow, không emoji, icon dạng SVG, chữ Barlow Condensed và Be Vietnam Pro.
- Responsive ở 1440, 1024, 768 và 390. Trên mobile, cột trái và cột phải gập vào bộ lọc hoặc tab.
- Bộ sinh trang và tài liệu nằm trong thư mục `_src/` của repo. Lần trước file sinh trang để ở thư mục tạm nên đã bị mất. Không thêm `node_modules` vào repo.

## 5. Các hướng đã cân nhắc

- **A. Mọi trang dựng bằng JS từ một bộ dữ liệu demo, admin và giỏ hàng lưu ở localStorage.** Đây là hướng anh đã chọn. Sửa ở đâu cũng hiện ở mọi nơi.
- B. Giữ cách sinh HTML tĩnh cũ rồi gắn thêm trang. Làm nhanh hơn, nhưng sửa ở admin không hiện trên các phần đã sinh sẵn, khách dễ nhận ra là giả.
- C. Backend Node và database. Đây là hệ thống thật, cần server, quá mức cần thiết cho một bản demo.

## 6. Thiết kế đã quyết

**Dữ liệu**
- `assets/data/db.json` là "database" demo. Nội dung:
  - `sports`
  - `tournaments` (có `sport` và `format`: league, cup, custom hoặc `event` cho pickleball)
  - `teams`, `matches`, `players`
  - `highlights`, `products`, `jobs`, `banners`
- Mỗi trận có thêm:
  - `sport`
  - `friendly` (true/false)
  - `youtubeUrl`, `photosUrl` (link Drive)
  - `htScore` (tỉ số hiệp 1, có thể bỏ trống)
  - `cards` (có thể bỏ trống)
- Dữ liệu bóng đá lấy từ 10 giải thật đang có trong `assets/data/t*.json`.
- Tennis, bóng chuyền, pickleball, giao hữu, highlight, sản phẩm và tuyển dụng là dữ liệu mẫu do mình soạn: tên đội và người chơi Việt, ở Đà Nẵng, ngày quanh tháng 12/2026.
- Link YouTube mẫu dùng một vài video công khai có sẵn. Link Drive mẫu là link giả trỏ về một thư mục mẫu.

**Lớp dữ liệu (`assets/js/store.js`)**
- Đọc `db.json`, rồi áp phần đã sửa ở admin (localStorage `4s.overrides`) đè lên trên.
- Các trang chỉ lấy dữ liệu qua lớp này.
- Giỏ hàng lưu ở `4s.cart`, đơn hàng ở `4s.orders`.
- Có nút "Khôi phục dữ liệu demo" để xoá các phần đã sửa.

**Dựng trang**
- Mỗi URL vẫn là một file `index.html` riêng. Mỗi file có sẵn title, meta và khung trang (header, banner, footer) để SEO và chia sẻ link vẫn đẹp.
- Phần nội dung do `render.js` dựng ra trên trình duyệt.
- `render.js` được viết lại theo từng khối: thẻ trận, băng trượt, cột lọc, BXH, khung xem trận, thẻ sản phẩm…
- Logic BXH, vua phá lưới, thẻ phạt và sơ đồ nhánh của bản trước được giữ lại.

**Trang mới**
- `/truc-tiep/{matchId}`: xem trực tiếp hoặc xem lại.
- `/the-thao/{sport}`: trang chủ theo môn, chính là các tab trên cùng.
- `/giao-huu`, `/highlight`, `/ket-qua`
- `/shop`, `/shop/{slug}`, `/shop/gio-hang`, `/shop/thanh-toan`, `/shop/dat-hang-thanh-cong`
- `/tuyen-dung`, `/tuyen-dung/{slug}`
- `/quan-tri` và các trang con

**Giao diện**
- Bố cục theo xoilac. Màu dùng hệ màu 4S: nền sáng cho nội dung, khung xanh đậm cho header và footer, đỏ cho live, vàng cho điểm nhấn.
- Không làm nền tối toàn trang như xoilac, vì anh từng góp ý xanh phủ kín trang rất mỏi mắt.

**Bộ sinh trang (`_src/build.mjs`)**
- Đọc `db.json`, rồi ghi ra các file `index.html` (khung) cho mọi URL.
- Chạy bằng `node _src/build.mjs`, chỉ dùng Node có sẵn, không cài thêm thư viện.

**Quyết định bổ sung (anh đã chốt ngày 07/12)**
- **Dữ liệu live:** dời lịch 10 giải bóng đá thật về quanh ngày demo. Đặt 2–3 trận ở trạng thái đang diễn ra và vài trận sắp đá. Tên đội và kết quả các trận đã đá giữ nguyên.
- **Trang cũ:** cả 353 trang chuyển sang giao diện mới và lấy dữ liệu từ cùng lớp dữ liệu. `/dang-nhap` vẫn là trang đăng nhập của người xem; trang quản trị có màn đăng nhập demo riêng tại `/quan-tri`.
- **Tennis và bóng chuyền:** trận lưu `sets: [[6,4],[3,6],[7,5]]`. Thẻ trận hiện số set thắng (ví dụ 2–1), dòng dưới ghi điểm từng set. BXH xếp theo số trận thắng, rồi hiệu số set. Admin nhập điểm từng set.
- **URL cho dữ liệu tạo ở admin:** trận hoặc giải mới chỉ có trong localStorage nên không có file HTML. Thêm `404.html` dùng chung một khung: JS đọc URL, dựng trang nếu có dữ liệu, không có thì hiện trang "không tìm thấy". Vercel và hầu hết hosting tĩnh đều trả `404.html` cho URL lạ, nên link tới trận mới tạo không bị chết.

## 7. Để người làm tự quyết

- Bố cục chi tiết từng khối, miễn là theo đúng mục 2 và quy tắc DESIGN.md.
- Số lượng dữ liệu mẫu. Gợi ý: mỗi môn có 1–2 giải, khoảng 12 sản phẩm, 4 vị trí tuyển dụng, 8 highlight.
- Cách chuyển 10 giải hiện có sang `db.json`.

## 8. Kiểm tra trước khi giao

- Tất cả URL cũ và mới đều trả về 200, không có link chết.
- Bấm thử các luồng:
  - sửa tỉ số ở admin, rồi xem lại trang chủ và trang giải
  - thêm trận giao hữu
  - thêm vào giỏ, rồi thanh toán, rồi tới trang xác nhận
  - xem trực tiếp
  - lọc theo môn
- Chụp màn hình ở 1440 và 390, không có trang nào bị tràn ngang.

## 9. Cần anh trả lời

- Logo: cần file gốc hoặc mã màu khách gửi để sửa cho đúng (mục 14).
