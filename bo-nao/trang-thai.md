# Trạng thái (28/12/2026)

**Đang triển khai.** Mã mới đã nạp vào Apps Script, đã cấp quyền, `caiDatHeThong` đã chạy: 92 loại thiết bị, 19 mục nội dung, 8 hỏi đáp, 1 tài khoản. Cấu hình đã là bản 1.1. Web App đã triển khai phiên bản 7 trên link cũ (quay về: chọn phiên bản 6). Chưa có Google Client ID vì Google Cloud bắt bật xác minh 2 bước. Tài khoản `admin` đang bị khóa có chủ ý; khi người phụ trách sẵn sàng đổi mật khẩu thì chạy `datLaiMatKhauAdmin` để mở. Trang công khai vẫn là bản cũ (nhánh `main`, commit `1c72a4e`). Xong việc thì xóa file `Tam` trong Apps Script.

## Đã có
- `/` giới thiệu, hướng dẫn, nội quy, tìm kiếm.
- `/muon`: mượn thiết bị, mượn Studio theo lịch, lượt của tôi, gia hạn, báo sự cố, xác nhận đã đọc nội quy.
- `/admin`: tổng quan, phiếu, phòng, kho (thêm, sửa, dán từ Excel), sự cố, người mượn, báo cáo, góp ý, nội dung, tài khoản, cấu hình.
- Trợ lý hỏi đáp, bong bóng góp ý, nút Zalo.

## Còn lại
1. Triển khai theo [trien-khai.md](trien-khai.md): bước 1, 2, 4 xong, đang ở bước 3 (chờ bật xác minh 2 bước để vào Google Cloud). Người phụ trách tự gõ mật khẩu Google và mật khẩu admin mới; các việc khác Claude làm.
2. Chuyển dữ liệu từ DMS bằng `ChuyenDMS.gs` (đã viết, đã thử với dữ liệu bịa). Số trên DMS ngày 28/12/2026 để đối chiếu: 92 loại, 227 thiết bị, 193 người dùng, 847 dòng mượn (9 dòng quá hạn), 9 sự cố đang mở. Chưa xuất dữ liệu thật, vì DMS còn đang dùng. Chưa tắt DMS trước khi đối chiếu đủ.
3. Đo tải thật với 100 người. Mới có bộ nhớ đệm, tự gửi lại, chống gửi trùng; Apps Script chạy tối đa khoảng 30 yêu cầu cùng lúc.
4. Các mục "Chờ chốt" trong [quyet-dinh.md](quyet-dinh.md).
5. In và dán bản nội quy 1.1 (`tai-lieu/phim-truong/Nội quy phòng Studio v1.1.pdf`, A3). QR trên đó mở trang mới, nên chỉ dán sau khi trang mới đã lên.
