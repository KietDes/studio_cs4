# Mượn phòng Studio – Cơ sở 4 · Khoa CNTT, Đại học Lạc Hồng

Landing page đăng ký mượn phòng Studio Cơ sở 4: hiển thị **Nội quy phòng Studio (NQ-STUDIO v1.0)**, quy trình mượn – trả phòng và nút **Đăng ký mượn** mở biểu mẫu Google Form ngay trên trang.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html` | Landing page (một file, không cần build) |
| `assets/` | Logo, ảnh studio, mã QR xác nhận đã đọc nội quy |
| `apps-script/Code.gs` | Mã Google Apps Script gắn với Google Sheet quản lý |

## Luồng hoạt động

1. Người mượn mở trang, đọc nội quy, bấm **Đăng ký mượn**.
2. Biểu mẫu "Đăng ký mượn phòng Studio – Cơ sở 4" (nhúng trong trang) thu: họ tên, mã SV/NV, email, đơn vị/khoa, số điện thoại, thời gian mượn, thời gian trả, lý do mượn (tối thiểu 20 từ).
3. Mỗi lượt gửi ghi 1 dòng vào trang tính **Mượn phòng** (tự đánh dấu trùng lịch, thời gian sai).
4. Trình kích hoạt chạy mỗi 10 phút gửi email cho các đăng ký đã chờ ≥ 10 phút (tức 10–20 phút sau khi đăng ký), danh nghĩa **Khoa CNTT – Phòng Studio**:
   - Gửi tới email người mượn, đồng thời CC 2 email quản lý trong trang **Cấu hình**.
   - Nội dung: thông tin mượn phòng, nhắc chụp hình trước khi nhận và sau khi trả, toàn văn 24 điều nội quy, kèm PDF nội quy nếu có link.

## Google Sheet quản lý

| Trang tính | Vai trò |
| --- | --- |
| Cấu hình | Phiên bản nội quy, email quản lý, độ trễ gửi email, link biểu mẫu |
| Danh sách đã đọc | Sinh viên xác nhận đã đọc nội quy (quét QR) |
| Mượn phòng | Từng lượt đăng ký mượn phòng + trạng thái email + cột Tình trạng (Đã đăng ký / Đã nhận phòng / Đã trả phòng / Hủy) |
| Báo cáo | Tự cập nhật: tổng lượt, tổng giờ, theo năm, tháng, ngày, đơn vị/khoa, lịch sắp tới |

## Cài đặt lại Apps Script (nếu cần)

1. Mở Google Sheet › **Tiện ích › Apps Script**, dán nội dung `apps-script/Code.gs`.
2. Chạy `caiDat` (biểu mẫu xác nhận đã đọc) và `caiDatMuonPhong` (biểu mẫu mượn phòng, trang Mượn phòng, Báo cáo, trình kích hoạt).
3. Lấy giá trị **Link nhúng biểu mẫu mượn phòng** trong trang Cấu hình, dán vào biến `FORM_URL` trong `index.html`.

## Đăng lên GitHub Pages

**Settings › Pages › Source: Deploy from a branch › `main` / `(root)`**. Trang sẽ có địa chỉ `https://kietdes.github.io/studio_cs4/`.
