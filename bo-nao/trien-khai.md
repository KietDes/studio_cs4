# Đưa lên chạy thật

Làm đúng thứ tự. Chưa xong bước 5 thì chưa đẩy GitHub và chưa chạy `build_webapp.py` không tham số, vì trang mới cần phần xử lý mới.

1. **Mã xử lý.** Mở Google Sheet › Tiện ích mở rộng › Apps Script. Dán đè `Code.gs`, tạo thêm `HeThong`, `NoiDung`, `DuLieuDau`, `ChuyenDMS` với nội dung trong `apps-script/`. Bản đang chạy vẫn còn trong Deploy › Manage deployments, dùng để quay về khi cần. Không chạy `clasp pull` lúc này: lệnh đó lấy mã cũ trên mạng ghi đè mã mới ở máy.
2. **Cài đặt.** Chạy hàm `caiDatHeThong`, cấp quyền khi được hỏi. Hàm tạo các trang tính, nạp thiết bị, nội dung, tài khoản admin.
3. **Đăng nhập Google.** Vào console.cloud.google.com › APIs & Services › Credentials, tạo OAuth client loại Web application, thêm nguồn `https://kietdes.github.io`. Chép Client ID vào Sheet "Cấu hình", ô "Google Client ID", và vào `he-thong/cau-hinh.js`. Đây là mã công khai, không phải mật khẩu.
4. **Triển khai.** Apps Script › Deploy › Manage deployments › sửa bản đang chạy › New version. Không tạo deployment mới, để giữ link.
5. **Đổi mật khẩu admin ngay.** Trước khi đẩy GitHub, chạy thử trang ở máy rồi mở `/admin` (không thêm `?thu`), đăng nhập `admin`, đặt mật khẩu mới.
6. **Đẩy GitHub**, chờ Pages cập nhật. Chạy `python build_webapp.py` rồi chạy hàm `lamMoiTrangWeb` để Web App cũng dùng giao diện mới. Chạy lại `caiDatFavicon` để đổi biểu tượng.
7. **Thử thật một lượt** thiết bị và một lượt Studio: email, lịch, giao, nhận lại, ảnh trong `du-lieu/anh-tra`.
8. **AI (không bắt buộc).** Apps Script › Project Settings › Script properties, thêm `CLAUDE_API_KEY`. Model, giới hạn số câu nằm trong admin › Cấu hình.

## Chuyển dữ liệu từ DMS (ngày ngừng dùng DMS)
DMS vẫn đang có người mượn, nên chỉ xuất dữ liệu vào đúng ngày chuyển.

1. Thông báo ngừng nhận mượn trên DMS.
2. Đăng nhập DMS, lưu 4 danh sách mà trang tải về (`/api/v1/devices/`, `users/`, `borrow/`, `maintenance/`) thành `devices.json`, `users.json`, `borrow.json`, `maintenance.json` trong `du-lieu/dms/`.
3. Chạy `nhapTuDms`, so bảng đối chiếu trong nhật ký với số trên DMS. Cần đủ số dòng; xem các thiết bị "khongCoTrenDms", số dòng thiếu người, thiếu máy.
4. Trực kho gọi những người đang trễ hạn. Phiếu trễ từ DMS không tự nhắc; bấm nhắc trong admin là khóa mượn ngay.
5. Ảnh lúc trả cũ vẫn nằm trên kho ảnh của DMS, phiếu chỉ giữ link. Cần giữ ảnh thì tải về trước khi tắt.
6. Xóa `ChuyenDMS.gs`, sau đó mới tắt DMS.

## Khi có sự cố
| Hiện tượng | Cách xử lý |
| --- | --- |
| Quên mật khẩu admin | Chạy hàm `datLaiMatKhauAdmin`, đăng nhập lại và đổi mật khẩu |
| "Đang có nhiều người dùng" | Trang tự thử lại 5 lần. Còn lặp lại thì xem Apps Script › Executions |
| Sửa tay Sheet mà trang chưa đổi | Chờ tối đa 2 phút hoặc tải lại trang |
| Cần quay về bản cũ | Apps Script › Manage deployments chọn version trước; GitHub dùng lịch sử commit |
