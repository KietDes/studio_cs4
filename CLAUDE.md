# CLAUDE.md – Quản lý thiết bị và Studio CS4 (Phim Trường Lạc Hồng)

Người phụ trách: Nguyễn Tuấn Kiệt (kietnt@lhu.edu.vn, 0971 367 503) – Khoa CNTT, Đại học Lạc Hồng.
Trả lời và viết nội dung bằng **tiếng Việt**. Giao diện tối giản, không "giống AI làm", dễ dùng trên điện thoại. Logo và màu theo bộ nhận diện Phim Trường Lạc Hồng: xanh `#203C9E`, vàng `#F5C048`, nền `#F5F6FA`, font Be Vietnam Pro.

**Bắt đầu phiên: đọc `bo-nao/trang-thai.md` và nhật ký mới nhất. Kết thúc phiên: ghi `bo-nao/`.**

## Luật bắt buộc
- Mọi file dự án và dữ liệu vận hành chỉ nằm trong thư mục Drive này. Cần ổ C thì chỉ chép tạm, xong phải xóa.
- Repo công khai: không đưa tên người mượn, mã số, mật khẩu, khóa API lên git. `tai-lieu/thiet-bi/` và `du-lieu/` đã chặn trong `.gitignore`.
- Không gửi email thử tới nmson@lhu.edu.vn khi chưa được phép.
- Chỉ sửa góp ý khi được yêu cầu, và chỉ các góp ý trong `du-lieu/gop-y/can-sua.md`.
- `webapp.html` là file đang chạy thật (Apps Script đọc theo ID Drive): không dời, không xóa tạo lại, chỉ chạy `build_webapp.py` không tham số sau khi đã triển khai mã mới.

## Cấu trúc

```
studio_cs4/
├── index.html          trang giới thiệu, hướng dẫn, nội quy
├── muon/               trang người mượn
├── admin/              trang quản lý
├── rieng-tu/           quyền riêng tư (Google bắt buộc có), sửa khi đổi dữ liệu được lưu
├── he-thong/           JS, CSS dùng chung cho các trang
│   ├── he-thong.js     trang mượn và admin (phân biệt bằng data-trang)
│   ├── noi-dung.js     vẽ hướng dẫn, nội quy, hỏi đáp
│   ├── giao-dien.js    nền sáng tối, chuyển ngôn ngữ (nạp trong <head>)
│   ├── tieng-anh.js    từ điển, mỗi dòng `câu Việt = câu Anh`, # là số
│   ├── noi-dung-goc.js TỰ TẠO từ NoiDung.gs, đừng sửa
│   └── cau-hinh.js     link Web App, Google Client ID
├── apps-script/        một dự án Apps Script gắn với Google Sheet
│   ├── Code.gs         phòng Studio: biểu mẫu, email, lịch, khảo sát, báo cáo, doGet
│   ├── HeThong.gs      doPost cho trang mượn và admin
│   ├── NoiDung.gs      bản gốc quy trình, nội quy, hỏi đáp
│   ├── DuLieuDau.gs    danh mục thiết bị ban đầu
│   ├── BaoTri.gs      sao lưu tuần, lưu trữ quý, cảnh báo cột Sheet, cài lại từ đầu
│   └── ChuyenDMS.gs    nhập dữ liệu DMS, chạy một lần rồi xóa
├── assets/             logo, favicon, ảnh; thiet-bi/ (ảnh nhỏ 3KB, tên là 8 ký tự đầu của ID ảnh); canh-3d.mp4, .webp (hoạt cảnh đăng nhập, banner)
├── tai-lieu/           phim-truong/ (PDF, bản in, ảnh gốc) · thiet-bi/, video/ (nội bộ, không lên git)
├── du-lieu/            hệ thống tự tạo: anh-tra/, gop-y/, sao-luu/ (xlsx hằng tuần), goi-cai-dat/ (zip), anh-thiet-bi/ (ảnh gốc M0001.jpg…) (không lên git)
├── kiem-thu/           dịch vụ Google giả lập và bộ kiểm thử
├── bo-nao/             trạng thái, quyết định, triển khai, nhật ký
├── CAI-DAT-MOI.md      cài ở tài khoản khác; dong_goi.py tạo gói zip
├── build_webapp.py     index.html → webapp.html; NoiDung.gs → noi-dung-goc.js (--noi-dung)
├── build_noi_quy.py    ban-in.html → PDF nội quy A3 và mã QR
└── *.gsheet, *.gform   lối tắt tới Sheet, Form thật
```

## Cách hoạt động của HeThong.gs
- Bảng khai báo ở `HT_BANG` (thêm cột vào cuối), cấu hình ở `HT_CH`, việc và quyền ở `HT_VIEC` (0 ai cũng được, 1 quản lý, 2 quản trị).
- Ghi: luôn trong `voiKhoa_`, đọc bằng `docBang_`. Đọc hiển thị: `docNhanh_` (nhớ 120 giây, ghi xong tự bỏ bản cũ). Không lồng `voiKhoa_`.
- Khoa, đơn vị: chọn theo danh sách ở Cấu hình (`dsDonVi_`); mọi chỗ ghi đi qua `chuanDonVi_`, lớp qua `chuanLop_`. Không thêm ô gõ tự do.
- Trang gửi kèm `maYc`; gửi lại cùng mã thì trả kết quả cũ, không làm hai lần.
- Nội dung cho người dùng sửa trong Sheet "Nội dung", "Hỏi đáp" (admin › Nội dung); không viết cứng nội quy vào HTML hoặc email. Mỗi mục viết `câu ngắn || nguyên văn`.
- Trợ lý: có `CLAUDE_API_KEY` thì gọi Claude, không có hoặc lỗi thì tìm trong hỏi đáp và nội quy. Không gửi họ tên, mã số, email của người hỏi cho API.

- Tên chung: Phim trường Lạc Hồng. `phan` trong dữ liệu vẫn là "Mượn Studio", "Nội quy Studio" (khóa, đừng đổi), hiện ra qua `NoiDung.tenPhan`.
- Giới hạn cho người mượn: `HT_XA` 60 ngày, `HT_GIO_PHONG` 15 giờ. Trigger `khiDoiCauTruc` làm mới bộ nhớ khi Sheet bị thêm, xóa dòng.
- Sửa bất kỳ file nào trong `he-thong/` thì chạy `python build_webapp.py --noi-dung` để đổi số `?v=`, nếu không điện thoại còn dùng bản cũ.
- Chữ mới trên giao diện: thêm dòng dịch vào `tieng-anh.js`; tên người, chữ người dùng nhập thì bọc `translate="no"`.

## Từ bản góp ý lần 2 (29/12/2026)
- Không có bước giao máy, giao phòng: duyệt xong (hoặc tự duyệt) là "Đang mượn", số liệu tính ngay; phòng đến giờ tự thành "Đang sử dụng".
- Phòng trùng giờ: máy chủ trả `loi_` kèm `trung`, trang hiện giờ bận và giờ trống gần nhất. Không ghi dòng.
- Mã số, số điện thoại mỗi người là duy nhất (`luuHoSo_`, `nguoiCho_`); trùng thì gộp bằng `gopHoSo_`.
- Báo cáo, lịch sử đọc cả trang quý: dùng `phieuCaLuuTru_`, không đọc thẳng `phieu`.
- Nhóm thiết bị chọn từ `dsNhom` trong Cấu hình. Từ gần nghĩa khi tìm: `GAN_NGHIA` trong `he-thong.js`.
- Trong Zalo, Facebook không hiện nút Google (`TRONG_APP`): Google chặn, trang trắng. Đừng thêm lại.
- Ghi bảng `nguoiDung` trong `voiKhoa_` xong gọi `nhoLuon_(k, ds)` với cả bảng đúng như Sheet, để khỏi đọc lại. Bảng thêm vào `duLieu_` thì thêm vào `HT_NAP`.
- Đừng dùng dịch vụ Google cần quyền mới (vd. `Session.getEffectiveUser`): trigger và Web App ngừng chạy tới khi được cấp quyền lại.

## Từ đợt rà soát 01/01/2027
- Máy còn tính theo **khoảng giờ mượn**: `khoangGiu_`, `demGiu_(phieu, tu, den)`. Phiếu đặt cho ngày khác không chặn người mượn hôm nay. Máy chủ gửi `giu` (các khoảng giữ) theo từng máy, trang tự tính bằng `tinhRanh(khoang)`. Hai hàm phải giống nhau.
- `dangMuon` vẫn đếm mọi phiếu "Đang mượn" (số liệu tính ngay khi duyệt); `ngoai` là số đã đến giờ nhận.
- Ngày nghỉ ở Cấu hình (`ngayNghi`, "01/01" hằng năm hoặc "10/02/2027"): người mượn không chọn được, quản lý lập hộ thì được.
- Mỗi người tối đa `HT_PHIEU_MO` phiếu thiết bị đang mở, `HT_PHONG_MO` lượt phòng sắp tới. Phòng mở 7h–22h, máy chủ cũng kiểm.
- Nhận lại máy: `soHong` là số cái hỏng, mất trong dòng. Trả phòng sớm hơn 30 phút thì giờ trả trong trang Mượn phòng đổi thành lúc trả.
- Email phòng lỗi: ghi "Lỗi lần N: …", 15 phút sau gửi lại cho đúng người chưa nhận, tối đa 3 lần.
- Lỗi ngoài dự tính của `doPost` ghi vào trang Nhật ký, việc "Lỗi máy chủ" (`ghiLoi_`). Nhật ký thực thi của Apps Script không xem lại được.
- Trang web: chữ đang gõ trong `formPhong`, `formMuon`, `formCh` giữ qua mỗi lần `ve()` (`catNhap`, `traNhap`); gửi xong thì `boNhap.add(id)`. Thông báo `#bao` được đưa vào hộp thoại đang mở.
- Quy tắc nhập hồ sơ (chiều 01/01/2027): họ tên ít nhất 2 từ, chỉ chữ; số điện thoại 10 số đầu 03, 05, 07, 08, 09; mã sinh viên 8–10 chữ số; mục đích mượn phải có trong danh sách Cấu hình. Kiểm ở trang (`QT`, `kiemQt` trong `he-thong.js`, báo ngay dưới ô) và ở máy chủ (`tenDung_`, `sdtDung_`, `maSvDung_`). Sửa thì sửa cả hai nơi.
- Sao lưu: `viecNgay` 2 giờ sáng mỗi ngày, giữ 45 bản; `viecTuan` Chủ nhật chỉ lưu trữ quý khi vừa sao lưu được. Lỗi thì `baoLoiViec_` ghi Nhật ký và gửi email quản lý. Nút "Sao lưu ngay" ở admin › Cấu hình (`saoLuuNgay`, quyền quản trị).

## Chạy thử
Chạy `python -m http.server 8765 --bind 127.0.0.1` trong thư mục này, mở `http://localhost:8765/muon/?thu` hoặc `/admin/?thu` (dữ liệu giả, không gửi email). Kiểm thử: gõ `await import('/kiem-thu/kiem-thu.js'); await chayThu()` trong bảng điều khiển của trang mượn; phải ra "TẤT CẢ ĐẠT". Đo tương phản, tràn khung, câu chưa dịch: `kiem-thu/do-giao-dien.js`.

## Thành phần

| Thành phần | Vị trí / ID |
| --- | --- |
| Google Sheet quản lý | "Hệ thống đăng ký mượn phòng studio TTĐPT" · `1FOXSsSRTg57w-YC9Vkrz7gx3SQujNJE7bE4Ez1aw0Zg` |
| Apps Script (gắn với Sheet) | scriptId `1I4NhbWxkXPH4Etear3aelACy9l4922Hu7z0wE7coIag9p0z-IsnaQKcX` · mã nguồn: `apps-script/` |
| Web App (trang đang chạy) | https://script.google.com/macros/s/AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u/exec – chạy dưới tài khoản kiet.nt@share4happy.com, ai cũng truy cập được |
| File trang web trên Drive | `webapp.html` · Drive ID `1dvLtmt5GATmVMAjUZk3ur64N2FHSbVUM` (thư mục `studio_cs4` trên Drive, đồng bộ qua ổ G:) |
| Biểu mẫu mượn phòng | form ID `1q9yl3EfrMH8wabzN1YZ-XoKdX1xvYQPzs8KT93VzrO0` · nhúng: `…/1FAIpQLSd_K6QKq8PW7napNNeCpgOs9NyGvSUvjiO4_RS1k7Qlh1S6SQ/viewform?embedded=true` |
| Biểu mẫu xác nhận đã đọc nội quy | form ID `1iY54riRyvgFeTUvJJgQQythszph2nILVU7eQmBGsyy0` · `…/1FAIpQLSdRcFTz_npUCtq9Lgwp8iQfQCD89v9oSPllU0mlMm0ppH2jrA/viewform` |
| Biểu mẫu khảo sát sau khi mượn | form ID `1OVi_04DO3jX3SrbcTwNhhvnqGICxZjMJ-29ssJaelIE` |
| Lịch Google | "Mượn Studio CS4" (ID lưu ở trang Cấu hình, ô "ID lịch Google (tự động)") |
| Favicon | `assets/favicon.png` · ID `17gPTLyLM1XPtFMcPHFnMrk8ZyzBZYP4Z` (ID lưu ở Cấu hình) |
| Đăng nhập Google | Google Cloud dự án `phim-truong-lac-hong`, client "Trang muon studio_cs4"; Client ID ở Cấu hình và `he-thong/cau-hinh.js` |
| GitHub | https://github.com/KietDes/studio_cs4 · Pages: https://kietdes.github.io/studio_cs4/ |
| Tài liệu gốc | `tai-lieu/phim-truong/` (nội quy PDF, bản A3, ảnh gốc). File `.gsheet`/`.gform` là lối tắt Drive, không đưa lên git |

## Luồng nghiệp vụ (đừng phá)

- Đăng ký (`khiDangKyMuon`) → 1 dòng ở trang **Mượn phòng** (mã MP-xxxx) → tạo sự kiện lịch ngay (`dongBoLich_([maLuot])`) → `henLanChayTiep_()`.
- **Chống trùng lịch**: đơn chồng giờ với lượt đang giữ phòng → Tình trạng `Trùng lịch`, email báo ngay (`guiEmailTrungLich_`), không tạo lịch, không gửi xác nhận/khảo sát, không tính vào báo cáo. Giờ nối tiếp (8–10h, 10–12h) không tính trùng. Giờ trả không sau giờ mượn → từ chối tương tự với Tình trạng `Sai giờ` (`guiEmailSaiGio_`). `Hủy`, `Trùng lịch`, `Sai giờ` không giữ chỗ (`khongGiuCho_`). Quản lý chọn lại `Chờ gửi mail` → nhận lại nếu giờ đã trống.
- **Không có trigger chạy định kỳ.** `henLanChayTiep_()` xóa trigger `guiEmailMuonDinhKy` cũ và chỉ hẹn 1 lần chạy (`timeBased().at()`) vào lúc gần nhất cần làm: đăng ký + "Gửi email sau khi đăng ký (phút)" hoặc giờ trả + "Gửi khảo sát sau giờ trả phòng (phút)". Hết việc → không hẹn.
- `guiEmailMuonDinhKy`: gửi 3 email riêng (người mượn + 2 email quản lý trong Cấu hình), Tình trạng `Chờ gửi mail` → `Đã gửi mail`; sau giờ trả gửi email khảo sát.
- Trả lời khảo sát → Tình trạng `Xong`. Quản lý chọn `Xong` mà chưa khảo sát → cột Khảo sát = `Không khảo sát` (simple trigger `onEdit`). `Hủy` do quản lý chọn → xóa sự kiện lịch.
- Trigger cài đặt: `khiDangKyMuon`, `khiTraLoiKhaoSat`, `khiGuiBieuMau` (form submit), `khiSuaMuonPhong` (on edit – chỉ đồng bộ lịch cho dòng/cột liên quan).
- Trang web: `doGet` đọc `webapp.html` từ Drive, cache 6 giờ (chia nhiều ô vì CacheService giới hạn 100KB/ô); ảnh trình chiếu + chữ trang bìa (`Trang web · …` trong Cấu hình, cụm trong `[ ]` được tô đỏ) cache 5 phút. Chèn vào chỗ `/*SLIDES*/[]` và `/*CFG*/{}`.

## Quy ước kỹ thuật

- Sheet dùng locale Việt Nam: công thức phải dùng dấu `;` (hàm `congThuc_` tự đổi).
- Đọc trang Cấu hình qua `banDoCauHinh_()` (có ghi nhớ `_ch` trong 1 lần chạy; `ghiCauHinh_`/`themCauHinhNeuThieu_` tự xóa ghi nhớ).
- Giờ: `Asia/Ho_Chi_Minh`.

## Sửa và triển khai

**Apps Script** (khuyên dùng clasp, `.clasp.json` đã có sẵn):
```bash
npm i -g @google/clasp && clasp login
# clasp pull GHI ĐÈ mã ở máy bằng mã trên mạng: chỉ dùng khi đã commit; chưa có appsscript.json thì chép tay từ trình chỉnh sửa
# sửa trong apps-script/
clasp push
clasp deploy -i AKfycbxfuxgxh_Ft8ylOFFU5-ESN2JiOEVMwDhWKmyBVyAasEMb0D5lmX2ntIVQrkw6UH00u -d "mô tả"   # giữ nguyên link web
```
Thêm quyền mới (vd. Calendar, Gmail) → chạy 1 hàm trong trình chỉnh sửa để cấp quyền.

**Bản GitHub Pages tự cập nhật theo Cấu hình**: `doGet(e)` có `?duLieu=1` trả JSON `{anh, nd}` (cache 5 phút, có CORS). `index.html` (khi không được Apps Script chèn dữ liệu) gọi endpoint này để lấy ảnh trình chiếu + chữ trang bìa → dán link ảnh vào Sheet là cả Web App lẫn GitHub Pages đổi theo, không cần push git. Ảnh trong `assets/trinh-chieu/` (giữa `<!--TRINH-CHIEU-->`) chỉ là ảnh dự phòng khi chưa tải xong; `build_webapp.py` thay khối này bằng 1 ảnh nhỏ cho Web App.

**Giao diện Web App**: sửa `index.html` → `python build_webapp.py` → chạy hàm `lamMoiTrangWeb`. Từng bước triển khai: `bo-nao/trien-khai.md`.

## Hàm cài đặt (chạy 1 lần, theo thứ tự)

Phần phòng (đã chạy): `caiDat` → `caiDatMuonPhong` → `caiDatTrinhChieu` → `caiDatTrangWeb` → `caiDatFavicon` → `caiDatLich` → `caiDatTuDong`. Phần hệ thống mới: `caiDatHeThong`.
