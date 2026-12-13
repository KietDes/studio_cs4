# Mượn phòng Studio – Cơ sở 4 · Khoa CNTT, Đại học Lạc Hồng

Landing page đăng ký mượn phòng Studio Cơ sở 4: hiển thị **Nội quy phòng Studio (NQ-STUDIO v1.0)**, quy trình mượn – trả phòng và nút **Đăng ký mượn** mở biểu mẫu Google Form ngay trên trang.

## Trang web đang chạy

https://script.google.com/macros/s/AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u/exec

(Google Apps Script Web App, đọc `webapp.html` từ Google Drive — bản `index.html` có ảnh nhúng sẵn.)

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html` | Landing page (một file, không cần build) — dùng cho GitHub Pages |
| `webapp.html` | Cùng trang, ảnh nhúng sẵn — dùng cho Web App Apps Script |
| `assets/` | Logo, ảnh studio, mã QR xác nhận đã đọc nội quy |
| `apps-script/Code.gs` | Mã Google Apps Script gắn với Google Sheet quản lý |

## Luồng hoạt động

1. Người mượn mở trang, đọc nội quy, bấm **Đăng ký mượn**.
2. Biểu mẫu "Đăng ký mượn phòng Studio – Cơ sở 4" (nhúng trong trang) thu: họ tên, mã SV/NV, email, đơn vị/khoa, số điện thoại, thời gian mượn, thời gian trả, lý do mượn (tối thiểu 20 từ).
3. Mỗi lượt gửi ghi 1 dòng vào trang tính **Mượn phòng** (tự đánh dấu trùng lịch, thời gian sai).
4. Trình kích hoạt chạy mỗi 10 phút. Đăng ký nào đã chờ ≥ 10 phút thì gửi **3 email riêng**, danh nghĩa **Khoa CNTT – Phòng Studio**:
   - Người mượn: thông tin mượn phòng, nhắc chụp hình trước khi nhận và sau khi trả, toàn văn 24 điều nội quy (kèm PDF).
   - 2 email quản lý trong trang **Cấu hình** (bản "[Quản lý]" có thêm ghi chú hệ thống như trùng lịch).
   - Gửi xong, cột **Tình trạng** tự chuyển `Chờ gửi mail` → `Đã gửi mail`.
5. Sau giờ trả phòng 30 phút, hệ thống gửi **email khảo sát** cho người mượn: bấm chọn điểm 1–5 để mở phiếu đã điền sẵn mã lượt mượn, rồi bấm chọn đánh giá không gian, phông nền, ánh sáng, âm thanh, vệ sinh, thủ tục.
6. Người mượn gửi khảo sát → ghi vào trang **Khảo sát**, cột Tình trạng tự chuyển `Đã khảo sát`.
7. `Hủy` và `Xong` do quản lý tự chọn. Lượt `Hủy` không được gửi email.

## Google Sheet quản lý

| Trang tính | Vai trò |
| --- | --- |
| Cấu hình | Phiên bản nội quy, email quản lý, độ trễ gửi email, link biểu mẫu |
| Danh sách đã đọc | Sinh viên xác nhận đã đọc nội quy (quét QR) |
| Mượn phòng | Từng lượt đăng ký (mã MP-xxxx), trạng thái email, Tình trạng: Chờ gửi mail / Đã gửi mail / Đã khảo sát / Xong / Hủy, điểm khảo sát |
| Khảo sát | Câu trả lời khảo sát sau khi sử dụng phòng |
| Báo cáo | Tự cập nhật: tổng lượt, tổng giờ, điểm hài lòng TB, theo năm, tháng, ngày, đơn vị/khoa, lịch sắp tới |

## Cài đặt lại Apps Script (nếu cần)

1. Mở Google Sheet › **Tiện ích › Apps Script**, dán nội dung `apps-script/Code.gs`.
2. Chạy `caiDat` (biểu mẫu xác nhận đã đọc) và `caiDatMuonPhong` (biểu mẫu mượn phòng, trang Mượn phòng, Báo cáo, trình kích hoạt).
3. Lấy giá trị **Link nhúng biểu mẫu mượn phòng** trong trang Cấu hình, dán vào biến `FORM_URL` trong `index.html`.

## Đăng lên GitHub Pages

**Settings › Pages › Source: Deploy from a branch › `main` / `(root)`**. Trang sẽ có địa chỉ `https://kietdes.github.io/studio_cs4/`.
