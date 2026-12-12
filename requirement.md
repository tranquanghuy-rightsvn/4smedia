# Yêu cầu website 4S Media

App script: https://script.google.com/macros/s/AKfycbwrc9AasZKYre726IgQjb63J97zAMc55ZnJ-l9TQs8JXxxsIT2r_tcaNuC_2iBiK_fDHg/exec

Script ID: 17IKY7VldeysQtqLopX_ptwOfUDplc2-d5ZpMVk6f2Yn9OzNvNAuvm3GO

## Thứ tự làm

1. **Bước 1: sửa giao diện và chức năng (đang làm).** Vẫn dùng dữ liệu demo, lưu trên trình duyệt (localStorage).
2. **Bước 2: nối backend thật.**
   - Tin tức: dùng CMS cho website tĩnh (Google Apps Script + Google Sheets, skill `free-cms-static-site-pipeline`).
   - Giải đấu, trận đấu, shop, tài khoản quản trị: dùng Cloudflare D1 (cơ sở dữ liệu) và R2 (lưu ảnh).

## Menu chính

Trang chủ · Giải đấu ▾ · Tin tức · Tuyển dụng · Shop thể thao · Liên hệ truyền thông

- **Giải đấu ▾** là menu thả xuống gồm: Lịch thi đấu · Highlight · Bảng xếp hạng.
- **Liên hệ truyền thông** mở trang `/truyen-thong` như hiện tại, có SĐT và Zalo **0905 056 188**. Không dùng menu thả xuống.
- Vẫn giữ dãy tab môn (Bóng đá, Pickleball, Tennis, Bóng chuyền) như cũ.
- Menu trên điện thoại và thanh dưới cùng sắp xếp theo cùng cấu trúc.

## Trang cũ không có trên menu

- **Kết quả** gộp vào Lịch thi đấu, thành tab "Đã đá". Link `/ket-qua` cũ chuyển về đó.
- **Giao hữu** thành bộ lọc trong Lịch thi đấu. Link `/giao-huu` cũ chuyển về đó.
- **Trạng thái trận tự tính theo giờ thật** (không nhập tay): trước giờ đá là "Sắp diễn ra", từ giờ đá tới 120 phút sau là "Đang diễn ra", sau đó là "Đã kết thúc". Trận chỉ có ngày, không có giờ: "Sắp diễn ra" cả ngày đó, sang ngày sau là "Đã kết thúc". Giải đấu và giải pickleball: đang diễn ra trong các ngày từ ngày bắt đầu tới ngày kết thúc. Trang quản trị chỉ cần nhập đúng lịch.
- **Ảnh** và **Trực tiếp** được mở từ từng trận (nút "Xem live", "Xem lại", "Ảnh trận").
- **Câu lạc bộ:** bỏ trang này. Link cũ chuyển về Giải đấu.

## Chức năng

1. **Quản lý giải đấu và trận đấu.**
2. **Link của trận:** khi đang đá có link xem live (YouTube). Sau trận có thêm link ảnh (Google Drive).
3. **Xem live ngay trên trang:** video YouTube được nhúng vào trang trận đấu, người xem không phải sang YouTube.
4. **Trận thuộc giải** có tỉ số, thẻ vàng/đỏ, điểm trên bảng xếp hạng và vua phá lưới. Các số liệu này do quản trị **nhập tay theo từng trận**: tỉ số, người ghi bàn (tên, số áo, số bàn) và thẻ của từng cầu thủ. Bảng xếp hạng (điểm) và vua phá lưới tự tính từ các trận đã nhập.
5. **Trận giao hữu** chỉ có đội, ngày giờ, sân, tỉ số, link live và link ảnh. Không có thẻ, không tính điểm, không tính vua phá lưới, không vào bảng xếp hạng.
6. **Pickleball** không có tỉ số và không có từng trận. Chỉ quản lý theo giải, mỗi giải có link xem và link ảnh.
7. **Bảng xếp hạng** xem được cả giải đang diễn ra và các giải đã kết thúc.
8. **Highlight:** danh sách video, bấm vào là xem ngay trên trang.
9. **Tin tức:** danh sách bài viết và trang chi tiết bài. Bước 2 lấy bài từ CMS.
10. **Tuyển dụng:** danh sách vị trí và trang chi tiết.
11. **Shop thể thao** (quần áo, đồ thể thao…): khách thêm vào giỏ hàng rồi điền form đặt hàng (tên, SĐT, địa chỉ) và trả tiền khi nhận hàng. Bước 2 lưu đơn vào D1.
12. **Trang quản trị** `/quan-tri` có 3 quyền:

| Quyền | Được làm |
|---|---|
| **Root** | Mọi việc của Admin, cộng thêm quản lý tài khoản (tạo, xóa, đổi quyền) |
| **Admin** | Tạo và sửa giải, trận, giao hữu, shop, tuyển dụng, highlight, banner |
| **Editor** | Chỉ cập nhật trận: lịch (ngày giờ), tỉ số, thẻ, người ghi bàn, link live và link ảnh |

## Đã bỏ

- Mục 9 cũ (ghi "Có" nhưng không có nội dung): bỏ qua.
