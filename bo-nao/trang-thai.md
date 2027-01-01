# Trạng thái (01/01/2027)

**Trang mới đã lên** https://kietdes.github.io/studio_cs4/ (nhánh `main`). Web App phiên bản 15 trên link cũ (01/01/2027, commit `5a5857a`), đã dùng giao diện mới. Tên gọi thống nhất là Phim trường Lạc Hồng; có nền sáng, tối; tiếng Việt, tiếng Anh. Đăng nhập Google đã bật, công khai, người phụ trách đã vào được (dự án Google Cloud `phim-truong-lac-hong`, client "Trang muon studio_cs4"). Mật khẩu `admin` đã được người phụ trách đổi. DMS vẫn chạy song song, chưa chuyển dữ liệu. 11 lượt Studio cũ đã vào hệ thống; 89/92 thiết bị có ảnh.

Quay về bản cũ: về hệ thống cũ thì Web App chọn phiên bản 6, GitHub dùng commit `1c72a4e`. Chỉ lùi một bước thì phiên bản 14 và commit `c93fc44`.

Góp ý lần 2 đã sửa xong (xem nhật ký 29/12/2026). Còn chờ: ảnh 2 thiết bị (M0014 sạc flash, M0016 chân boom, nên tự chụp), 4 tệp dữ liệu DMS (đều phải tải về, cần người phụ trách cho phép).

Rà soát 01/01/2027: 34 điểm, đã sửa phần lớn (xem [ra-soat-2027-01-01.md](ra-soat-2027-01-01.md) và nhật ký 01/01/2027). Còn chờ: dọn dữ liệu thử trong Sheet, gộp thẻ thiết bị trùng tên.

## Đã có
- `/` giới thiệu, hướng dẫn, nội quy, tìm kiếm.
- `/muon`: mượn thiết bị, mượn Studio theo lịch, lượt của tôi, gia hạn, báo sự cố, xác nhận đã đọc nội quy.
- `/admin`: tổng quan, phiếu, phòng, kho (thêm, sửa, dán từ Excel), sự cố, người mượn, báo cáo, góp ý, nội dung, tài khoản, cấu hình.
- Trợ lý hỏi đáp, bong bóng góp ý, nút Zalo.
- Video người mượn 1 phút 22 giây trong trang Hướng dẫn; video quản lý 3 phút 25 giây ở `tai-lieu/video/` (không lên git).

## Còn lại
1. Thử thật (bước 7 trong [trien-khai.md](trien-khai.md)): một lượt thiết bị, một lượt Studio, email, lịch, ảnh trả. **Chưa ai thử.** Lượt Studio gửi email cho cả hai quản lý, phải hỏi trước khi thử.
2. Chuyển dữ liệu từ DMS bằng `ChuyenDMS.gs` (đã viết, đã thử với dữ liệu bịa). Số trên DMS ngày 28/12/2026 để đối chiếu: 92 loại, 227 thiết bị, 193 người dùng, 847 dòng mượn (9 dòng quá hạn), 9 sự cố đang mở. Chưa xuất dữ liệu thật, vì DMS còn đang dùng. Chưa tắt DMS trước khi đối chiếu đủ.
3. Đã đo 40 yêu cầu cùng lúc: khoảng 2 giây, không lỗi. Chưa đo với 100 người đăng nhập thật. Khoảng 2 giây là mức thấp nhất của Apps Script.
3b. Còn 3 thiết bị chưa có ảnh: M0014, M0016, M0026 (trang Panasonic chặn tải tự động).
3c. Ảnh trình chiếu: Facebook khoa chỉ cho xem vài ảnh đầu khi chưa đăng nhập, đều là ảnh trao giải, chưa có ảnh phim trường nào dùng được.
4. Các mục "Chờ chốt" trong [quyet-dinh.md](quyet-dinh.md).
5. In và dán bản nội quy 1.1 (`tai-lieu/phim-truong/Nội quy phòng Studio v1.1.pdf`, A3). QR trên đó mở trang mới, nên chỉ dán sau khi trang mới đã lên.
6. Mở quyền xem cho file PDF nội quy 1.1 trên Drive (Bất kỳ ai có liên kết), người phụ trách tự làm.
7. Theo dõi tốc độ: có một lần tải dữ liệu đầu tiên quá 50 giây (28/12/2026), chưa rõ nguyên nhân; các lần sau 3 đến 5 giây.
