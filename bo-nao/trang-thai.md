# Trạng thái (28/12/2026)

**Đã viết và chạy thử trên máy với dịch vụ Google giả lập. Chưa đưa lên chạy thật, chưa commit.** Trang đang công khai vẫn là bản cũ.

## Đã có
- `/` giới thiệu, hướng dẫn, nội quy, tìm kiếm.
- `/muon`: mượn thiết bị, mượn Studio theo lịch, lượt của tôi, gia hạn, báo sự cố, xác nhận đã đọc nội quy.
- `/admin`: tổng quan, phiếu, phòng, kho (thêm, sửa, dán từ Excel), sự cố, người mượn, báo cáo, góp ý, nội dung, tài khoản, cấu hình.
- Trợ lý hỏi đáp, bong bóng góp ý, nút Zalo.

## Còn lại
1. Triển khai theo [trien-khai.md](trien-khai.md). Cần người phụ trách làm bước 1 đến 5.
2. Chuyển dữ liệu từ DMS bằng `ChuyenDMS.gs` (đã viết, đã thử với dữ liệu bịa). Số trên DMS ngày 28/12/2026 để đối chiếu: 92 loại, 227 thiết bị, 193 người dùng, 847 dòng mượn (9 dòng quá hạn), 9 sự cố đang mở. Chưa xuất dữ liệu thật, vì DMS còn đang dùng. Chưa tắt DMS trước khi đối chiếu đủ.
3. Đo tải thật với 100 người. Mới có bộ nhớ đệm, tự gửi lại, chống gửi trùng; Apps Script chạy tối đa khoảng 30 yêu cầu cùng lúc.
4. Các mục "Chờ chốt" trong [quyet-dinh.md](quyet-dinh.md).
5. Bản in nội quy (PDF, A3) vẫn dùng logo và màu cũ; mã QR trên đó vẫn mở biểu mẫu Google.
