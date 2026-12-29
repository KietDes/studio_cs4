# Cài hệ thống ở tài khoản khác

Dùng khi đổi người quản lý, đổi email hoặc mất tài khoản cũ. Làm một lần, khoảng một buổi.

**Cách nhẹ nhất:** giải nén gói này vào một thư mục, mở thư mục đó bằng Claude Code, rồi nhắn: *"Đọc CAI-DAT-MOI.md và cài giúp tôi từng bước. Bước nào cần đăng nhập hay cấp quyền thì dừng lại để tôi làm."*

## Cần có
- Một tài khoản Google (nên là Google Workspace: gửi được nhiều email mỗi ngày hơn Gmail thường).
- Một tài khoản GitHub để đặt trang web.
- Bản sao lưu mới nhất `du-lieu/sao-luu/sao-luu-….xlsx` trên Drive, nếu muốn giữ dữ liệu cũ. Gói này **không** chứa tên người mượn, mật khẩu hay khóa bí mật.

## Các bước
1. **Bảng tính.** Tạo một thư mục trên Drive.
   - Giữ dữ liệu cũ: tải file sao lưu lên thư mục, mở bằng Google Sheet, chọn Tệp › Lưu dưới dạng Google Trang tính.
   - Bắt đầu lại: tạo một Google Sheet trống trong thư mục đó.
2. **Mã xử lý.** Trong bảng tính: Tiện ích mở rộng › Apps Script. Tạo các tệp `Code`, `HeThong`, `NoiDung`, `DuLieuDau`, `BaoTri` và dán nội dung từng tệp trong `apps-script/`. Cài đặt dự án: chọn múi giờ Hồ Chí Minh.
3. **Cài đặt.** Chọn hàm `caiDatTuDau`, bấm Chạy, đồng ý cấp quyền. Hàm tự tạo các trang tính, biểu mẫu, lịch, lịch sao lưu. Nếu dừng giữa chừng vì quá giờ: xem lỗi trong nhật ký, xóa các trình kích hoạt ở mục Trình kích hoạt rồi chạy lại.
4. **Đường dẫn xử lý.** Triển khai › Tùy chọn triển khai mới › Ứng dụng web. Thực thi dưới tên: tôi. Người có quyền truy cập: bất kỳ ai. Chép link kết thúc bằng `/exec`.
5. **Đăng nhập Google.** Vào console.cloud.google.com, tạo dự án, tạo OAuth client loại Web application, thêm nguồn `https://<tên GitHub>.github.io`. Chép Client ID.
6. **Điền link mới vào mã.**
   - `he-thong/cau-hinh.js`: `api` (link bước 4), `clientId` (bước 5).
   - `index.html`: dòng `const WEB_APP = …` (link bước 4).
   - `build_webapp.py` và các trang `.html`: thay `kietdes.github.io` bằng địa chỉ GitHub mới.
   - Bảng tính, trang Cấu hình: ô Google Client ID, Link trang mượn, Link trang quản lý, Người phụ trách, Email quản lý.
7. **Đưa trang lên GitHub.** Tạo repo `studio_cs4`, chép mọi thứ trong gói lên (trừ `du-lieu/`, `tai-lieu/video/`), bật Pages ở nhánh `main`.
8. **Trang quản lý.** Bắt đầu lại từ đầu: vào `/admin`, đăng nhập `admin` / `admin`, hệ thống bắt đổi mật khẩu ngay. Dùng dữ liệu cũ: mật khẩu cũ vẫn dùng được; quên thì chạy hàm `datLaiMatKhauAdmin`.
9. **Thử.** Mượn 1 thiết bị, đăng ký 1 lượt phim trường, xem email và lịch, rồi hủy cả hai.

## Lưu ý
- Ảnh thiết bị trên trang lấy từ Drive cũ. Ảnh gốc có sẵn trong `du-lieu/anh-thiet-bi/`; nếu Drive cũ bị xóa thì thêm lại ảnh ở trang quản lý › Kho.
- Trợ lý AI cần khóa riêng: Cài đặt dự án › Thuộc tính tập lệnh › `CLAUDE_API_KEY`. Không có khóa thì trợ lý vẫn trả lời theo nội quy và hỏi đáp.
- Tạo lại gói này khi có thay đổi lớn: `python -X utf8 dong_goi.py`.
