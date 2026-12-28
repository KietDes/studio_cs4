# Trạng thái (28/12/2026)

**Trang mới đã lên** https://kietdes.github.io/studio_cs4/ (nhánh `main`). Web App phiên bản 8 trên link cũ, đã dùng giao diện mới. Đăng nhập Google đã bật, công khai, người phụ trách đã vào được (dự án Google Cloud `phim-truong-lac-hong`, client "Trang muon studio_cs4"). Mật khẩu `admin` đã được người phụ trách đổi. DMS vẫn chạy song song, chưa chuyển dữ liệu.

Quay về bản cũ: Web App chọn phiên bản 6; GitHub dùng commit `1c72a4e`.

## Đã có
- `/` giới thiệu, hướng dẫn, nội quy, tìm kiếm.
- `/muon`: mượn thiết bị, mượn Studio theo lịch, lượt của tôi, gia hạn, báo sự cố, xác nhận đã đọc nội quy.
- `/admin`: tổng quan, phiếu, phòng, kho (thêm, sửa, dán từ Excel), sự cố, người mượn, báo cáo, góp ý, nội dung, tài khoản, cấu hình.
- Trợ lý hỏi đáp, bong bóng góp ý, nút Zalo.

## Còn lại
1. Thử thật (bước 7 trong [trien-khai.md](trien-khai.md)): một lượt thiết bị, một lượt Studio, email, lịch, ảnh trả. **Chưa ai thử.** Lượt Studio gửi email cho cả hai quản lý, phải hỏi trước khi thử.
2. Chuyển dữ liệu từ DMS bằng `ChuyenDMS.gs` (đã viết, đã thử với dữ liệu bịa). Số trên DMS ngày 28/12/2026 để đối chiếu: 92 loại, 227 thiết bị, 193 người dùng, 847 dòng mượn (9 dòng quá hạn), 9 sự cố đang mở. Chưa xuất dữ liệu thật, vì DMS còn đang dùng. Chưa tắt DMS trước khi đối chiếu đủ.
3. Đo tải thật với 100 người. Mới có bộ nhớ đệm, tự gửi lại, chống gửi trùng; Apps Script chạy tối đa khoảng 30 yêu cầu cùng lúc.
4. Các mục "Chờ chốt" trong [quyet-dinh.md](quyet-dinh.md).
5. In và dán bản nội quy 1.1 (`tai-lieu/phim-truong/Nội quy phòng Studio v1.1.pdf`, A3). QR trên đó mở trang mới, nên chỉ dán sau khi trang mới đã lên.
6. Mở quyền xem cho file PDF nội quy 1.1 trên Drive (Bất kỳ ai có liên kết), người phụ trách tự làm.
7. Theo dõi tốc độ: có một lần tải dữ liệu đầu tiên quá 50 giây (28/12/2026), chưa rõ nguyên nhân; các lần sau 3 đến 5 giây.
