# CLAUDE.md – Hệ thống đăng ký mượn phòng Studio TTĐPT (Cơ sở 4)

Người phụ trách: Nguyễn Tuấn Kiệt (kietnt@lhu.edu.vn, 0971 367 503) – Khoa CNTT, Đại học Lạc Hồng.
Trả lời và viết nội dung bằng **tiếng Việt**. Giao diện tối giản, không "giống AI làm", màu: kem `#FAF7F1`, đỏ đô `#8A1C2C`, vàng `#E7B95A`, navy `#13233F`, font Be Vietnam Pro.

## Thành phần

| Thành phần | Vị trí / ID |
| --- | --- |
| Google Sheet quản lý | "Hệ thống đăng ký mượn phòng studio TTĐPT" · `1FOXSsSRTg57w-YC9Vkrz7gx3SQujNJE7bE4Ez1aw0Zg` |
| Apps Script (gắn với Sheet) | scriptId `1I4NhbWxkXPH4Etear3aelACy9l4922Hu7z0wE7coIag9p0z-IsnaQKcX` · mã nguồn: `apps-script/Code.gs` |
| Web App (trang đang chạy) | https://script.google.com/macros/s/AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u/exec – chạy dưới tài khoản kiet.nt@share4happy.com, ai cũng truy cập được |
| File trang web trên Drive | `webapp.html` · Drive ID `1dvLtmt5GATmVMAjUZk3ur64N2FHSbVUM` (thư mục `studio_cs4` trên Drive, đồng bộ qua ổ G:) |
| Biểu mẫu mượn phòng | form ID `1q9yl3EfrMH8wabzN1YZ-XoKdX1xvYQPzs8KT93VzrO0` · nhúng: `…/1FAIpQLSd_K6QKq8PW7napNNeCpgOs9NyGvSUvjiO4_RS1k7Qlh1S6SQ/viewform?embedded=true` |
| Biểu mẫu xác nhận đã đọc nội quy | form ID `1iY54riRyvgFeTUvJJgQQythszph2nILVU7eQmBGsyy0` · `…/1FAIpQLSdRcFTz_npUCtq9Lgwp8iQfQCD89v9oSPllU0mlMm0ppH2jrA/viewform` |
| Biểu mẫu khảo sát sau khi mượn | form ID `1OVi_04DO3jX3SrbcTwNhhvnqGICxZjMJ-29ssJaelIE` |
| Lịch Google | "Mượn Studio CS4" (ID lưu ở trang Cấu hình, ô "ID lịch Google (tự động)") |
| Favicon | file Drive `favicon-lhu.png` · ID `1qAmMEpkn3BWc7GUlw709JUPghvqimPK8` |
| GitHub | https://github.com/KietDes/studio_cs4 · Pages: https://kietdes.github.io/studio_cs4/ |
| Tài liệu gốc | `tai-lieu/` (nội quy PDF, bản A3, ảnh gốc). File `.gsheet`/`.gform` là lối tắt Drive, không đưa lên git |

## Luồng nghiệp vụ (đừng phá)

- Đăng ký (`khiDangKyMuon`) → 1 dòng ở trang **Mượn phòng** (mã MP-xxxx) → tạo sự kiện lịch ngay (`dongBoLich_([maLuot])`) → `henLanChayTiep_()`.
- **Không có trigger chạy định kỳ.** `henLanChayTiep_()` xóa trigger `guiEmailMuonDinhKy` cũ và chỉ hẹn 1 lần chạy (`timeBased().at()`) vào lúc gần nhất cần làm: đăng ký + "Gửi email sau khi đăng ký (phút)" hoặc giờ trả + "Gửi khảo sát sau giờ trả phòng (phút)". Hết việc → không hẹn.
- `guiEmailMuonDinhKy`: gửi 3 email riêng (người mượn + 2 email quản lý trong Cấu hình), Tình trạng `Chờ gửi mail` → `Đã gửi mail`; sau giờ trả gửi email khảo sát.
- Trả lời khảo sát → Tình trạng `Xong`. Quản lý chọn `Xong` mà chưa khảo sát → cột Khảo sát = `Không khảo sát` (simple trigger `onEdit`). `Hủy` do quản lý chọn → xóa sự kiện lịch.
- Trigger cài đặt: `khiDangKyMuon`, `khiTraLoiKhaoSat`, `khiGuiBieuMau` (form submit), `khiSuaMuonPhong` (on edit – chỉ đồng bộ lịch cho dòng/cột liên quan).
- Trang web: `doGet` đọc `webapp.html` từ Drive, cache 6 giờ (chia nhiều ô vì CacheService giới hạn 100KB/ô); ảnh trình chiếu + chữ trang bìa (`Trang web · …` trong Cấu hình, cụm trong `[ ]` được tô đỏ) cache 5 phút. Chèn vào chỗ `/*SLIDES*/[]` và `/*CFG*/{}`.

## Quy ước kỹ thuật

- Sheet dùng locale Việt Nam: công thức phải dùng dấu `;` (hàm `congThuc_` tự đổi).
- Đọc trang Cấu hình qua `banDoCauHinh_()` (có ghi nhớ `_ch` trong 1 lần chạy; `ghiCauHinh_`/`themCauHinhNeuThieu_` tự xóa ghi nhớ).
- Giờ: `Asia/Ho_Chi_Minh`.
- Không gửi email thử tới nmson@lhu.edu.vn khi chưa được phép.

## Sửa và triển khai

**Apps Script** (khuyên dùng clasp, `.clasp.json` đã có sẵn):
```bash
npm i -g @google/clasp && clasp login
clasp pull          # lần đầu: lấy appsscript.json + đồng bộ
# sửa apps-script/Code.gs
clasp push
clasp deploy -i AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u -d "mô tả"   # giữ nguyên link web
```
Thêm quyền mới (vd. Calendar, Gmail) → chạy 1 hàm trong trình chỉnh sửa để cấp quyền.

**Bản GitHub Pages tự cập nhật theo Cấu hình**: `doGet(e)` có `?duLieu=1` trả JSON `{anh, nd}` (cache 5 phút, có CORS). `index.html` (khi không được Apps Script chèn dữ liệu) gọi endpoint này để lấy ảnh trình chiếu + chữ trang bìa → dán link ảnh vào Sheet là cả Web App lẫn GitHub Pages đổi theo, không cần push git. Ảnh trong `assets/trinh-chieu/` (giữa `<!--TRINH-CHIEU-->`) chỉ là ảnh dự phòng khi chưa tải xong; `build_webapp.py` thay khối này bằng 1 ảnh nhỏ cho Web App.

**Giao diện**: sửa `index.html` → `python3 build_webapp.py` (tạo `webapp.html`, nhúng ảnh) → thay `webapp.html` trong thư mục `studio_cs4` trên Drive (giữ nguyên file/ID) → chạy hàm `lamMoiTrangWeb`.

## Hàm cài đặt (chạy 1 lần, theo thứ tự)

`caiDat` → `caiDatMuonPhong` → `caiDatTrinhChieu` → `caiDatTrangWeb` → `caiDatFavicon` → `caiDatLich` → `caiDatTuDong`.

## Việc còn mở

- Chưa thử một lượt mượn thật từ đầu đến cuối (email, lịch, khảo sát).
- Khung biểu mẫu trong cửa sổ bật lên: cần thử trên máy thật; đã có link "Mở tab mới" dự phòng.
- "Phòng F401, Cơ sở 4" (nơi nhận – trả thiết bị) lấy từ slide, cần xác nhận.
