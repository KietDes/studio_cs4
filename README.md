# Hệ thống đăng ký mượn phòng Studio TTĐPT – Cơ sở 4 · Khoa CNTT, Đại học Lạc Hồng

Landing page **Studio ngành Truyền thông Đa phương tiện**: trình chiếu ảnh phòng, nội quy (NQ-STUDIO v1.0) dạng thẻ, quy trình mượn phòng và mượn thiết bị, nút **Đăng ký mượn** và **Xác nhận đã đọc nội quy** mở biểu mẫu Google Form ngay trên trang.

## Trang web đang chạy

- Web App (chính thức): https://script.google.com/macros/s/AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u/exec
- GitHub Pages: https://kietdes.github.io/studio_cs4/

Web App là Google Apps Script Web App, đọc `webapp.html` từ Google Drive. Ảnh trình chiếu và chữ trang bìa lấy từ trang **Cấu hình** của Google Sheet.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html` | Landing page (một file) — dùng được cho GitHub Pages |
| `build_webapp.py` | Tạo `webapp.html` (ảnh nhúng sẵn) từ `index.html` để đưa lên Drive cho Web App |
| `assets/` | Logo, favicon, ảnh studio, mã QR xác nhận đã đọc nội quy |
| `apps-script/Code.gs` | Mã Google Apps Script gắn với Google Sheet quản lý |
| `tai-lieu/` | Nội quy phòng Studio (PDF, bản in A3) và ảnh gốc cho trang bìa |

## Luồng hoạt động

1. Người mượn mở trang, đọc nội quy, bấm **Đăng ký mượn**.
2. Biểu mẫu thu: họ tên, mã SV/NV, email, đơn vị/khoa, số điện thoại, thời gian mượn, thời gian trả, lý do (tối thiểu 20 từ).
3. Mỗi lượt gửi ghi 1 dòng vào trang **Mượn phòng** (mã MP-xxxx, tự đánh dấu trùng lịch) và tạo ngay 1 sự kiện trên lịch Google **Mượn Studio CS4** (ai mượn, thời gian, làm gì, link xem chi tiết).
4. Hệ thống **chỉ chạy khi có lượt mượn**: hẹn đúng lúc cần thay vì chạy định kỳ.
   - Sau 10 phút (trang Cấu hình): gửi **3 email riêng** danh nghĩa Khoa CNTT – người mượn và 2 quản lý; Tình trạng `Chờ gửi mail` → `Đã gửi mail`.
   - Sau giờ trả phòng 30 phút: gửi **email khảo sát** bấm chọn.
   - Không còn việc (tất cả Xong/Hủy/đã gửi khảo sát): không hẹn, không chạy.
5. Người mượn trả lời khảo sát → Tình trạng tự chuyển `Xong`. Quản lý tự chọn `Xong` khi không có khảo sát → cột Khảo sát ghi `Không khảo sát`.
6. Quản lý sửa giờ mượn/trả hoặc chọn `Hủy` → sự kiện trên lịch tự cập nhật / tự xóa (chỉ dòng được sửa).

## Google Sheet quản lý

| Trang tính | Vai trò |
| --- | --- |
| Cấu hình | Phiên bản nội quy, email quản lý, độ trễ gửi email, link biểu mẫu, ảnh trình chiếu, chữ trang bìa (`Trang web · …`) |
| Danh sách đã đọc | Sinh viên xác nhận đã đọc nội quy |
| Mượn phòng | Từng lượt đăng ký, trạng thái email, Tình trạng, khảo sát |
| Khảo sát | Câu trả lời khảo sát sau khi sử dụng phòng |
| Báo cáo | Tự cập nhật theo năm, tháng, ngày, đơn vị/khoa |

## Cài đặt lại Apps Script (nếu cần)

1. Mở Google Sheet › **Tiện ích › Apps Script**, dán nội dung `apps-script/Code.gs`.
2. Chạy lần lượt: `caiDat`, `caiDatMuonPhong`, `caiDatTrinhChieu`, `caiDatTrangWeb`, `caiDatFavicon`, `caiDatLich`, `caiDatTuDong`.
3. Sửa giao diện: sửa `index.html`, chạy `python3 build_webapp.py`, thay file `webapp.html` trên Drive, chạy `lamMoiTrangWeb`.

## GitHub Pages (không bắt buộc)

**Settings › Pages › Source: Deploy from a branch › `main` / `(root)`** → `https://kietdes.github.io/studio_cs4/`. Bản Pages dùng ảnh và chữ mặc định trong `index.html` (không đọc trang Cấu hình).
