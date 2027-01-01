/* =====================================================================
 * HỆ THỐNG QUẢN LÝ THIẾT BỊ & STUDIO CS4 – phần xử lý cho trang muon/ (người mượn) và admin/ (quản lý)
 *
 * Cài đặt (1 lần): chạy "caiDatHeThong", điền "Google Client ID" trong trang Cấu hình,
 * rồi triển khai lại Web App. Chạy lại caiDatHeThong bao nhiêu lần cũng được.
 *
 * Trang web gửi POST { viec, phien, ...} → doPost → trả JSON { ok, ... } hoặc { loi }.
 * Phim trường dùng lại luồng có sẵn trong Code.gs (khiDangKyMuon, dongBoLich_, email, khảo sát).
 * ===================================================================== */

var HT_TZ = 'Asia/Ho_Chi_Minh';
var HT_QUYEN = { QT: 'Quản trị', KHO: 'Trực kho' };   // quyền của tài khoản trang admin; người mượn đăng nhập Google, không có quyền quản lý
var HT_TT = { CHO: 'Chờ duyệt', DUYET: 'Đã duyệt', MUON: 'Đang mượn', TRA: 'Đã trả', TUCHOI: 'Từ chối', HUY: 'Đã hủy' };
var HT_TB = { SAN: 'Sẵn sàng', CODINH: 'Cố định tại phòng', NGUNG: 'Ngừng dùng' };
var HT_TINH_TRANG_TRA = ['Tốt', 'Có lỗi', 'Hỏng', 'Mất'];

// [khóa, tiêu đề cột, kiểu: t = chữ, n = số, d = ngày giờ]
var HT_PHIEU_MO = 5, HT_PHONG_MO = 5;   // mỗi người: tối đa 5 phiếu thiết bị chưa trả xong, 5 lượt phòng sắp tới
var HT_XA = 60 * 864e5, HT_GIO_PHONG = 15 * 36e5;   // người mượn: đặt trước tối đa 60 ngày, một lượt phòng tối đa 15 giờ (7h – 22h)
var HT_BANG = {
  thietBi: { ten: 'Thiết bị', cot: [['ma', 'Mã'], ['ten', 'Tên thiết bị'], ['nhom', 'Nhóm'], ['soLuong', 'Số lượng', 'n'], ['ngung', 'SL tạm ngưng (hỏng, mất)', 'n'],
    ['trangThai', 'Trạng thái'], ['maTaiSan', 'Mã tài sản / Serial'], ['donVi', 'Đơn vị sở hữu'], ['viTri', 'Vị trí'], ['anh', 'Link ảnh'], ['ghiChu', 'Ghi chú'], ['maCu', 'Mã DMS cũ']] },
  phieu: { ten: 'Phiếu mượn thiết bị', cot: [['id', 'Mã dòng'], ['phieu', 'Mã phiếu'], ['maTb', 'Mã thiết bị'], ['tenTb', 'Tên thiết bị'], ['soLuong', 'Số lượng', 'n'],
    ['email', 'Email người mượn'], ['hoTen', 'Họ và tên'], ['maSo', 'Mã SV/NV'], ['sdt', 'Số điện thoại'], ['donVi', 'Lớp / Đơn vị'],
    ['nhan', 'Giờ nhận dự kiến', 'd'], ['han', 'Hạn trả', 'd'], ['mucDich', 'Mục đích'], ['noiDung', 'Nội dung sử dụng'], ['trangThai', 'Trạng thái'], ['lyDoDuyet', 'Lý do cần duyệt'],
    ['tao', 'Lúc đăng ký', 'd'], ['nguoiDuyet', 'Người duyệt'], ['lucDuyet', 'Lúc duyệt', 'd'], ['nguoiGiao', 'Người giao'], ['lucGiao', 'Lúc giao', 'd'], ['ghiChuGiao', 'Ghi chú khi giao'],
    ['nguoiNhan', 'Người nhận lại'], ['lucTra', 'Lúc trả', 'd'], ['tinhTrangTra', 'Tình trạng khi trả'], ['ghiChuTra', 'Ghi chú khi trả'], ['anhTra', 'Ảnh khi trả (ID Drive)'],
    ['giaHan', 'Xin gia hạn đến', 'd'], ['nhacTruoc', 'Nhắc trước hạn', 'd'], ['soNhac', 'Số lần nhắc trễ', 'n'], ['nhacCuoi', 'Lần nhắc cuối', 'd'], ['lyDo', 'Lý do từ chối / hủy']] },
  nguoiDung: { ten: 'Người dùng', cot: [['email', 'Email'], ['hoTen', 'Họ và tên'], ['maSo', 'Mã SV/NV'], ['sdt', 'Số điện thoại'], ['lop', 'Lớp'], ['donVi', 'Đơn vị / Khoa'],
    ['loai', 'Loại'], ['khoa', 'Khóa mượn'], ['lyDoKhoa', 'Lý do khóa'], ['tao', 'Lúc tạo', 'd'], ['vao', 'Đăng nhập gần nhất', 'd']] },
  suCo: { ten: 'Sự cố', cot: [['ma', 'Mã sự cố'], ['maTb', 'Mã thiết bị'], ['tenTb', 'Thiết bị / Phòng'], ['soLuong', 'Số lượng tạm ngưng', 'n'], ['mucDo', 'Mức độ'], ['moTa', 'Mô tả'],
    ['phieu', 'Mã phiếu / lượt'], ['nguoiBao', 'Người báo'], ['lucBao', 'Lúc báo', 'd'], ['trangThai', 'Trạng thái'], ['ketQua', 'Kết quả xử lý'], ['chiPhi', 'Chi phí', 'n'], ['nguoiXuLy', 'Người xử lý'], ['lucXong', 'Lúc xong', 'd']] },
  theoDoi: { ten: 'Nhận trả phòng', cot: [['maLuot', 'Mã lượt mượn'], ['lucNhan', 'Lúc nhận phòng', 'd'], ['nguoiGiao', 'Người giao phòng'], ['ghiChuNhan', 'Ghi chú khi nhận'],
    ['lucTra', 'Lúc trả phòng', 'd'], ['nguoiNhan', 'Người nhận lại'], ['tinhTrang', 'Tình trạng khi trả'], ['ghiChuTra', 'Ghi chú khi trả'], ['anhTra', 'Ảnh khi trả (ID Drive)']] },
  taiKhoan: { ten: 'Tài khoản quản lý', cot: [['ten', 'Tên đăng nhập'], ['hoTen', 'Họ và tên'], ['quyen', 'Quyền'], ['muoi', 'Muối'], ['matKhau', 'Mật khẩu (đã mã hóa)'], ['phaiDoi', 'Phải đổi mật khẩu'], ['khoa', 'Khóa'], ['tao', 'Lúc tạo', 'd'], ['vao', 'Đăng nhập gần nhất', 'd']] },
  hoiDap: { ten: 'Hỏi đáp', cot: [['ma', 'Mã'], ['cauHoi', 'Câu hỏi'], ['traLoi', 'Trả lời'], ['hien', 'Hiện (Có/Không)']] },
  noiDung: { ten: 'Nội dung', cot: [['ma', 'Mã'], ['phan', 'Phần'], ['thuTu', 'Thứ tự', 'n'], ['tieuDe', 'Tiêu đề'], ['cacY', 'Các ý (mỗi dòng một ý)'], ['nhan', 'Nhãn nhấn mạnh'], ['hien', 'Hiện (Có/Không)']] },
  cauHoi: { ten: 'Câu hỏi đã nhận', cot: [['luc', 'Thời điểm', 'd'], ['hoi', 'Câu hỏi'], ['traLoi', 'Trả lời'], ['nguon', 'Nguồn trả lời']] },
  gopY: { ten: 'Góp ý', cot: [['ma', 'Mã'], ['luc', 'Thời điểm', 'd'], ['email', 'Tài khoản gửi'], ['hoTen', 'Người gửi'], ['phan', 'Phần góp ý'], ['noiDung', 'Nội dung'], ['noi', 'Trang và thiết bị lúc gửi'], ['trangThai', 'Trạng thái'], ['ghiChu', 'Ghi chú khi duyệt'], ['nguoiDuyet', 'Người duyệt'], ['lucDuyet', 'Lúc duyệt', 'd']] },
  nhatKy: { ten: 'Nhật ký', cot: [['luc', 'Thời điểm', 'd'], ['email', 'Người thực hiện'], ['viec', 'Việc'], ['doiTuong', 'Đối tượng'], ['chiTiet', 'Chi tiết']] }
};

var HT_LOAI = ['Sinh viên', 'Giảng viên', 'Nhân viên'];
// [khóa, nhãn trong trang Cấu hình, mặc định]
var HT_CH = [
  ['clientId', 'Google Client ID (đăng nhập trang quản lý)', ''],
  ['mailKho', 'Email nhận thông báo mượn thiết bị (cách nhau bằng dấu phẩy)', 'kietnt@lhu.edu.vn'],
  ['kenh', 'Kênh thông báo', 'Email'],
  ['tenMien', 'Tên miền email được đăng nhập (trống = tất cả)', ''],
  ['link', 'Link trang mượn', 'https://kietdes.github.io/studio_cs4/muon/'],
  ['linkAdmin', 'Link trang quản lý', 'https://kietdes.github.io/studio_cs4/admin/'],
  ['thuMuc', 'ID thư mục Drive của dự án (trống = thư mục chứa Google Sheet này)', ''],
  ['toiDaMon', 'Thiết bị · Số lượng tối đa mỗi phiếu tự duyệt', '2'],
  ['toiDaNgay', 'Thiết bị · Số ngày mượn tối đa tự duyệt', '3'],
  ['duyetQuaDem', 'Thiết bị · Mượn qua đêm phải chờ duyệt (Có/Không)', 'Có'],
  ['gioMo', 'Thiết bị · Giờ bắt đầu nhận trả', '8h00'],
  ['gioDong', 'Thiết bị · Giờ kết thúc nhận trả', '17h00'],
  ['ngayMo', 'Thiết bị · Ngày nhận trả', 'T2 T3 T4 T5 T6 T7'],
  ['ngayNghi', 'Ngày nghỉ, không nhận trả máy và không mượn phòng (ngày/tháng, cách nhau bằng dấu phẩy)', '01/01, 30/04, 01/05, 02/09'],
  ['nhacTruoc', 'Thiết bị · Nhắc trước hạn trả (giờ)', '24'],
  ['soNhacKhoa', 'Thiết bị · Số lần nhắc trễ thì khóa mượn', '2'],
  ['mucDich', 'Thiết bị · Danh sách mục đích (cách nhau bằng dấu ;)', 'Học tập, thực hành trên lớp; Đồ án, bài tập nhóm; Sự kiện, hoạt động CLB; Giảng dạy, thuyết trình; Công việc của Khoa, Trường'],
  ['dsDonVi', 'Hồ sơ · Danh sách khoa, đơn vị (cách nhau bằng dấu ;)', 'Khoa Công nghệ Thông tin; Khoa Cơ điện - Điện tử; Khoa Dược; Khoa Đông phương học; Khoa Khoa học và Công nghệ thực phẩm; Khoa Kỹ thuật Công trình; Khoa Ngôn ngữ Anh; Khoa Quản trị - Kinh tế Quốc tế; Khoa Tài chính Kế toán; Khoa Sau đại học; Phòng, ban, trung tâm; Đơn vị ngoài trường'],
  ['dsNhom', 'Kho · Danh sách nhóm thiết bị (cách nhau bằng dấu ;)', 'Máy ảnh, ống kính, gimbal; Đèn, ánh sáng; Chân máy, chân đèn; Âm thanh; Tín hiệu, livestream; Thẻ nhớ, pin, sạc; Bộ đàm; Phụ kiện; Khác'],
  ['nguoiPhuTrach', 'Người phụ trách', 'Nguyễn Tuấn Kiệt – 0971 367 503'],
  ['noiNhanTra', 'Trang web · Nơi nhận – trả thiết bị', 'Phòng F401, Cơ sở 4'],
  ['phienBan', 'Phiên bản', '1.1'],
  ['ngayBanHanh', 'Ngày ban hành', '28/12/2026'],
  ['webTieuDe', 'Trang web · Tiêu đề (cụm chữ trong [ ] được tô đỏ)', 'Phim trường [Lạc Hồng]'],
  ['webMoTa', 'Trang web · Mô tả', 'Phông vô cực, phông nền màu và hệ thống đèn cho học tập, quay dựng. Đọc nội quy trước khi đăng ký mượn phòng.'],
  ['aiBat', 'AI · Bật trợ lý (Có/Không)', 'Có'],
  ['aiModel', 'AI · Model', 'claude-opus-5-6'],
  ['aiNguoi', 'AI · Số câu tối đa mỗi người trong 6 giờ', '15'],
  ['aiNgay', 'AI · Tổng số câu tối đa mỗi ngày', '300']
];

/* ---------------- CÀI ĐẶT ---------------- */

function caiDatHeThong() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(HT_BANG).forEach(function (k) { bang_(k, ss); });
  HT_CH.forEach(function (x) { themCauHinhNeuThieu_(x[1], x[2]); });
  khoaPhien_();
  thuMucAnh_();
  if (!docBang_('thietBi').length) nhapThietBiBanDau();
  if (!docBang_('hoiDap').length) nhapHoiDapBanDau();
  if (!docBang_('noiDung').length) nhapNoiDungBanDau();
  if (!docBang_('taiKhoan').length) datLaiMatKhauAdmin();
  lamSau_('nhac');
  Logger.log('Xong. Điền "' + HT_CH[0][1] + '" trong trang Cấu hình rồi triển khai lại Web App.');
}

function cfgHT_() {
  var m = banDoCauHinh_(), o = {};
  HT_CH.forEach(function (x) { o[x[0]] = x[1] in m ? m[x[1]] : x[2]; });
  return o;
}
function so_(v, macDinh) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? macDinh : n; }
function dsEmail_(s) { return String(s || '').toLowerCase().split(/[,;\s]+/).filter(function (x) { return x.indexOf('@') > 0; }); }

/* ---------------- ĐỌC, GHI BẢNG ---------------- */

function bang_(k, ss) {
  var b = HT_BANG[k];
  ss = ss || SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(b.ten);
  if (sh) return sh;
  sh = ss.insertSheet(b.ten);
  sh.getRange(1, 1, 1, b.cot.length).setValues([b.cot.map(function (c) { return c[1]; })])
    .setFontWeight('bold').setBackground('#13233F').setFontColor('#FFFFFF').setWrap(true);
  sh.setFrozenRows(1);
  b.cot.forEach(function (c, i) {
    sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(c[2] === 'd' ? 'dd/MM/yyyy HH:mm' : c[2] === 'n' ? '0' : '@');
  });
  return sh;
}

function docBang_(k) { return docTrang_(k, bang_(k)); }
function docTrang_(k, sh) {
  var b = HT_BANG[k], n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, b.cot.length).getValues().map(function (r, i) {
    var o = { _dong: i + 2 };
    b.cot.forEach(function (c, j) {
      var v = r[j];
      o[c[0]] = c[2] === 'd' ? (v instanceof Date ? v : null) : c[2] === 'n' ? (Number(v) || 0) : String(v === null || v === undefined ? '' : v);
    });
    if (k === 'nguoiDung') o.email = o.email.trim().toLowerCase();   // email gõ tay trên Sheet có thể viết hoa
    if (/^(k|kh[oô]ng|no|0)$/i.test((o.khoa || '').trim())) o.khoa = '';   // gõ "Không" ở cột Khóa nghĩa là không khóa; "Khóa", "Có", "x" là khóa
    return o;
  }).filter(function (o) { return o[b.cot[0][0]] !== '' && o[b.cot[0][0]] !== null; });
}

/* Bộ nhớ đệm: 100 người mở trang cùng lúc thì chỉ người đầu đọc Sheet, những người sau đọc bản đã nhớ.
 * Mỗi bảng có một số phiên bản; ghi xong thì đổi số → bản cũ tự bị bỏ. Thao tác ghi luôn đọc lại Sheet (docBang_), không dùng bản nhớ.
 * Sửa tay trên Sheet: onEdit đổi số phiên bản (xoaNhoTheoTrang_). Hàm tự động (biểu mẫu, email) ghi xong gọi doiPhienBan_. */
var HT_NHO = 1800, _ban = {}, _nho = {}, _pb = null, _o = {};
var HT_NAP = ['cauHinh', 'nguoiDung', 'phieu', 'thietBi', 'phong', 'daDoc', 'hoiDap', 'noiDung'];
/** Đầu mỗi yêu cầu: lấy cả nhóm bảng hay dùng trong 2 lượt hỏi bộ nhớ, thay cho 3 lượt mỗi bảng. Thiếu gì thì nho_ tự lấy như thường. */
function napNho_() {
  _pb = null; _o = {};
  var c = CacheService.getScriptCache(), v = c.getAll(HT_NAP.map(function (k) { return 'pb:' + k; })), khoa = [];
  _pb = {};
  HT_NAP.forEach(function (k) { var p = v['pb:' + k]; if (p) { _pb[k] = p; khoa.push('nho:' + k + ':' + p + '#n', 'nho:' + k + ':' + p + '#0'); } });
  if (khoa.length) _o = c.getAll(khoa);
}
var KHO_NHO = {   // như ScriptCache, nhưng hỏi phần đã lấy sẵn trước
  get: function (k) { return _o[k] != null ? _o[k] : CacheService.getScriptCache().get(k); },
  getAll: function (ds) {
    var kq = {}, thieu = ds.filter(function (k) { if (_o[k] == null) return true; kq[k] = _o[k]; });
    return thieu.length ? Object.assign(kq, CacheService.getScriptCache().getAll(thieu)) : kq;
  }
};
/** Gọi trong voiKhoa_, sau khi ghi: ds là cả bảng đã đúng như trên Sheet → nhớ luôn, khỏi đọc lại. */
function nhoLuon_(k, ds) {
  SpreadsheetApp.flush(); doiPhienBan_(k); _nho[k] = ds; delete _ban[k];
  ghiCacheLon_(CacheService.getScriptCache(), 'nho:' + k + ':' + phienBan_(k), JSON.stringify(ds), HT_NHO);
}
function phienBan_(k) {
  if (_pb && _pb[k]) return _pb[k];
  var c = CacheService.getScriptCache(), v = c.get('pb:' + k);
  if (!v) { v = Utilities.getUuid().slice(0, 8); c.put('pb:' + k, v, 21600); }
  if (_pb) _pb[k] = v;
  return v;
}
function doiPhienBan_(k) { var v = Utilities.getUuid().slice(0, 8); delete _nho[k]; if (_pb) _pb[k] = v; CacheService.getScriptCache().put('pb:' + k, v, 21600); }
function xaNho_() { var ds = Object.keys(_ban); if (!ds.length) return; SpreadsheetApp.flush(); ds.forEach(doiPhienBan_); _ban = {}; }
function nho_(k, doc, hoi) {   // doc: hàm đọc thật; hoi: khôi phục từ JSON
  if (_nho[k]) return _nho[k];
  var c = CacheService.getScriptCache(), khoa = 'nho:' + k + ':' + phienBan_(k), s = docCacheLon_(KHO_NHO, khoa), v;
  if (s) v = hoi ? hoi(JSON.parse(s)) : JSON.parse(s);
  else { v = doc(); ghiCacheLon_(c, khoa, JSON.stringify(v), HT_NHO); }
  return (_nho[k] = v);
}
function docNhanh_(k) {
  var ngay = HT_BANG[k].cot.filter(function (c) { return c[2] === 'd'; }).map(function (c) { return c[0]; });
  return nho_(k, function () { return docBang_(k); }, function (ds) {
    ds.forEach(function (o) { ngay.forEach(function (n) { if (o[n]) o[n] = new Date(o[n]); }); });
    return ds;
  });
}
function docPhongNhanh_() { var bay = Date.now(), ds = nho_('phong', docPhong_); ds.forEach(function (p) { p.trangThai = ttPhong_(p, bay); }); return ds; }   // trạng thái theo giờ hiện tại, không theo lúc nhớ
function xoaNhoTheoTrang_(ten) {
  if (ten === TEN_CH) { doiPhienBan_('daDoc'); return doiPhienBan_('cauHinh'); }
  if (ten === TEN_DS) return doiPhienBan_('daDoc');
  if (ten === TEN_MP) return doiPhienBan_('phong');
  Object.keys(HT_BANG).forEach(function (k) { if (HT_BANG[k].ten === ten) { doiPhienBan_(k); if (k === 'theoDoi') doiPhienBan_('phong'); } });
}
/** Xóa dòng, chèn dòng trên Sheet không gọi onEdit → trình kích hoạt "khi thay đổi" này bỏ hết bản nhớ. Cài bằng caiDatTheoDoiSheet. */
function khiDoiCauTruc(e) { if (!e || e.changeType !== 'EDIT') Object.keys(HT_BANG).concat('phong', 'cauHinh', 'daDoc').forEach(doiPhienBan_); }
function caiDatTheoDoiSheet() {
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'khiDoiCauTruc'; })) ScriptApp.newTrigger('khiDoiCauTruc').forSpreadsheet(SpreadsheetApp.getActive()).onChange().create();
}

function hangGhi_(k, o) {
  return HT_BANG[k].cot.map(function (c) { var v = o[c[0]]; return v === null || v === undefined ? '' : v; });
}
function luuDong_(k, o) { danhDau_(k); bang_(k).getRange(o._dong, 1, 1, HT_BANG[k].cot.length).setValues([hangGhi_(k, o)]); }
function themDong_(k, ds) {
  if (!ds.length) return;
  danhDau_(k);
  var sh = bang_(k), d = sh.getLastRow() + 1;
  if (d + ds.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), ds.length + 200);
  sh.getRange(d, 1, ds.length, HT_BANG[k].cot.length).setValues(ds.map(function (o) { return hangGhi_(k, o); }));
}
function danhDau_(k) { _ban[k] = 1; if (k === 'theoDoi') _ban.phong = 1; }
function maMoi_(ds, khoa, tienTo) {
  var max = 0;
  ds.forEach(function (o) { var m = String(o[khoa]).match(/(\d+)$/); if (m && String(o[khoa]).indexOf(tienTo) === 0) max = Math.max(max, Number(m[1])); });
  return tienTo + ('0000' + (max + 1)).slice(-Math.max(4, String(max + 1).length));
}
function nhatKy_(u, viec, doiTuong, chiTiet) {
  themDong_('nhatKy', [{ luc: new Date(), email: u.email, viec: viec, doiTuong: doiTuong, chiTiet: chiTiet || '' }]);
}

/** Chữ do người dùng nhập: gọn khoảng trắng, giới hạn độ dài, bỏ ký tự đầu có thể bị Sheet hiểu là công thức. */
function chu_(v, dai) {
  return String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F]/g, ' ').replace(/^[\s=+\-@]+/, '').trim().slice(0, dai || 300);
}
function sdt_(v) { return String(v || '').replace(/^\s*\+84/, '0').replace(/[^\d]/g, '').slice(0, 12); }
function ngay_(v, ten) {
  var d = new Date(Number(v));
  if (!v || isNaN(d.getTime())) loi_('Chưa chọn ' + ten + '.');
  return d;
}
/** Lỗi ngoài dự tính ghi vào trang Nhật ký để quản lý xem được (nhật ký của Apps Script không xem lại được). Không ghi dữ liệu người dùng gửi lên. */
function ghiLoi_(viec, err) {
  try { voiKhoa_(function () { themDong_('nhatKy', [{ luc: new Date(), email: 'hệ thống', viec: 'Lỗi máy chủ', doiTuong: String(viec || ''), chiTiet: String(err && err.stack || err).slice(0, 600) }]); }); } catch (e) {}
}
function loi_(s, ban, them) { var e = new Error(s); e.nguoiDung = true; e.ban = ban === true; e.them = them; throw e; }
function tim_(ds, khoa, gt, ten) {
  for (var i = 0; i < ds.length; i++) if (ds[i][khoa] === gt) return ds[i];
  loi_('Không tìm thấy ' + ten + '.');
}
function voiKhoa_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (err) { var b = new Error('Hệ thống đang có nhiều người dùng, vui lòng thử lại sau ít giây.'); b.nguoiDung = b.ban = true; throw b; }
  try { return fn(); } finally { try { SpreadsheetApp.flush(); xaNho_(); } finally { lock.releaseLock(); } }   // lỗi giữa chừng cũng ghi xong hẳn rồi mới mở khóa
}
function xuat_(o) {   // Date → số mili giây, bỏ trường nội bộ
  var r = {};
  Object.keys(o).forEach(function (k) { if (k !== '_dong') r[k] = o[k] instanceof Date ? o[k].getTime() : o[k]; });
  return r;
}

/* ---------------- ĐĂNG NHẬP ---------------- */

function khoaPhien_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('KHOA_PHIEN');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('KHOA_PHIEN', k); }
  return k;
}
function ky_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, khoaPhien_())); }
function taoPhien_(ds, nho) {   // ds = ['gg', email] hoặc ['nv', tên đăng nhập, dấu mật khẩu]; nho = quản lý chọn "Ghi nhớ đăng nhập"
  var s = [ds[0], ds[1], Date.now() + (ds[0] === 'nv' && !nho ? 12 : 720) * 36e5, ds[2] || ''].join('|');
  return Utilities.base64EncodeWebSafe(s) + '.' + ky_(s);
}
/** Đọc phiên → người dùng hiện tại (người mượn hoặc nhân viên), null nếu hết hạn. */
function docPhien_(phien) {
  var p = String(phien || '').split('.'), s;
  if (p.length !== 2) return null;
  try { s = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString(); } catch (err) { return null; }
  if (ky_(s) !== p[1]) return null;
  var x = s.split('|');
  if (Number(x[2]) < Date.now()) return null;
  if (x[0] === 'gg') return nguoiDung_(x[1]);
  var t = docNhanh_('taiKhoan').filter(function (k) { return k.ten === x[1]; })[0];
  return t && !t.khoa && dauMk_(t) === x[3] ? nhanVien_(t) : null;   // đổi mật khẩu hoặc khóa tài khoản → phiên cũ hết hiệu lực
}

/* Máy đã từng đăng nhập đúng (giữ dấu "tb") đếm số lần sai riêng: người lạ gõ sai cố ý không khóa được quản lý ở máy quen. */
/* ----- Tài khoản trang admin (tên đăng nhập + mật khẩu) ----- */
function bamMk_(mk, muoi) {
  var h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(String(mk), muoi));
  for (var i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + mk, muoi));
  return 'h' + h;
}
function dauMk_(t) { return ky_(t.matKhau).slice(0, 10); }
function nhanVien_(t) { return { nv: true, email: t.ten, ten: t.ten, hoTen: t.hoTen || t.ten, quyen: t.quyen === HT_QUYEN.QT ? HT_QUYEN.QT : HT_QUYEN.KHO, phaiDoi: !!t.phaiDoi, duHoSo: true }; }
function datMk_(t, mk, phaiDoi) { t.muoi = Utilities.getUuid(); t.matKhau = bamMk_(mk, t.muoi); t.phaiDoi = phaiDoi ? 'Có' : ''; }

/** Chạy trong Apps Script khi quên mật khẩu: đưa tài khoản admin về admin / admin, lần đăng nhập kế tiếp phải đổi. */
function datLaiMatKhauAdmin() {
  var t = docBang_('taiKhoan').filter(function (x) { return x.ten === 'admin'; })[0] || { ten: 'admin', hoTen: 'Quản trị', tao: new Date() };
  t.quyen = HT_QUYEN.QT; t.khoa = ''; datMk_(t, 'admin', true);
  if (t._dong) luuDong_('taiKhoan', t); else themDong_('taiKhoan', [t]);
  xaNho_();
}
function dangNhapQL_(y) {
  var ten = String(y.ten || '').trim().toLowerCase().slice(0, 40), c = CacheService.getScriptCache(), dau = ky_('tb|' + ten), kSai = (y.tb === dau ? 'saitb:' : 'sai:') + ten, sai = Number(c.get(kSai)) || 0;
  if (sai >= 5) loi_('Nhập sai quá 5 lần. Vui lòng thử lại sau 10 phút.');
  var t = docNhanh_('taiKhoan').filter(function (x) { return x.ten === ten; })[0];
  if (!t || t.khoa || bamMk_(String(y.matKhau || '').slice(0, 200), t.muoi) !== t.matKhau) {
    c.put(kSai, String(sai + 1), 600);
    loi_('Tên đăng nhập hoặc mật khẩu chưa đúng.');
  }
  c.remove(kSai);
  voiKhoa_(function () { var d = tim_(docBang_('taiKhoan'), 'ten', ten, 'tài khoản'); d.vao = new Date(); luuDong_('taiKhoan', d); });
  return { tb: dau, phien: taoPhien_(['nv', ten, dauMk_(t)], y.nho === true), duLieu: duLieu_(nhanVien_(t)) };
}
function doiMatKhau_(u, y) {
  if (!u.nv) loi_('Tài khoản Google không dùng mật khẩu ở đây.');
  var moi = String(y.moi || '');
  if (moi.length < 8 || moi.length > 200) loi_('Mật khẩu mới cần ít nhất 8 ký tự.');
  if (moi.toLowerCase().indexOf(u.ten) >= 0) loi_('Mật khẩu mới không được chứa tên đăng nhập.');
  var t;
  voiKhoa_(function () {
    t = tim_(docBang_('taiKhoan'), 'ten', u.ten, 'tài khoản');
    if (bamMk_(String(y.cu || ''), t.muoi) !== t.matKhau) loi_('Mật khẩu hiện tại chưa đúng.');
    datMk_(t, moi, false); luuDong_('taiKhoan', t);
    nhatKy_(u, 'Đổi mật khẩu', u.ten);
  });
  return { phien: taoPhien_(['nv', u.ten, dauMk_(t)], y.nho === true), duLieu: duLieu_(nhanVien_(t)) };
}
function dsTaiKhoan_() { return { ds: docBang_('taiKhoan').map(function (t) { return { ten: t.ten, hoTen: t.hoTen, quyen: t.quyen, khoa: !!t.khoa, phaiDoi: !!t.phaiDoi, vao: t.vao ? t.vao.getTime() : null }; }) }; }
function luuTaiKhoan_(u, y) {
  var ten = String(y.ten || '').trim().toLowerCase(), mk = String(y.matKhau || '');
  if (!/^[a-z0-9._-]{3,40}$/.test(ten)) loi_('Tên đăng nhập gồm 3 đến 40 ký tự: chữ thường không dấu, số, dấu chấm, gạch.');
  voiKhoa_(function () {
    var ds = docBang_('taiKhoan'), t = ds.filter(function (x) { return x.ten === ten; })[0];
    if (y.moi && t) loi_('Tên đăng nhập này đã có.');
    if (!t) t = { ten: ten, tao: new Date() };
    if (mk || !t._dong) { if (mk.length < 8) loi_('Mật khẩu cần ít nhất 8 ký tự.'); datMk_(t, mk, ten !== u.ten); }
    t.hoTen = chu_(y.hoTen, 80) || ten; t.quyen = y.quyen === HT_QUYEN.QT ? HT_QUYEN.QT : HT_QUYEN.KHO; t.khoa = y.khoa ? 'Có' : '';
    if (ten === u.ten && (t.khoa || t.quyen !== HT_QUYEN.QT)) loi_('Không thể tự khóa hoặc tự hạ quyền tài khoản đang dùng.');
    if (t._dong) luuDong_('taiKhoan', t); else themDong_('taiKhoan', [t]);
    nhatKy_(u, 'Lưu tài khoản quản lý', ten, t.quyen + (t.khoa ? ', khóa' : ''));
  });
  return dsTaiKhoan_();
}

function dangNhap_(y) {
  var cfg = cfgHT_();
  if (!cfg.clientId) loi_('Hệ thống chưa cài Google Client ID.');
  var t0 = Date.now();
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(y.idToken || '')), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) loi_('Google không xác nhận được đăng nhập. Vui lòng thử lại.');
  var t = JSON.parse(res.getContentText());
  if (t.aud !== cfg.clientId || String(t.email_verified) !== 'true' || Number(t.exp) * 1000 < Date.now()) loi_('Phiên đăng nhập Google không hợp lệ.');
  var email = String(t.email).toLowerCase(), mien = String(cfg.tenMien).toLowerCase().split(/[,;\s]+/).filter(String);
  if (mien.length && mien.indexOf(email.split('@')[1]) < 0) loi_('Vui lòng dùng email ' + mien.join(', ') + '.');
  var cu = nguoiDung_(email), t1 = Date.now();
  if (cu) { if (!cu.vao || Date.now() - cu.vao.getTime() > 864e5) lamSau_('vao', email); }   // ghi giờ vào: tối đa 1 lần mỗi ngày, làm ở nền để không ai phải chờ
  else voiKhoa_(function () {
    var ds = docBang_('nguoiDung'), u;
    if (ds.some(function (x) { return x.email === email; })) return nhoLuon_('nguoiDung', ds);
    u = dongTrong_('nguoiDung'); u.email = email; u.hoTen = chu_(t.name, 80); u.loai = HT_LOAI[0]; u.tao = u.vao = new Date();
    themDong_('nguoiDung', [u]); u._dong = bang_('nguoiDung').getLastRow(); ds.push(u);
    nhoLuon_('nguoiDung', ds);
  });
  var t2 = Date.now(), kq = { phien: taoPhien_(['gg', email]), duLieu: duLieu_(nguoiDung_(email)) };
  console.log('Đăng nhập (ms): hỏi Google ' + (t1 - t0) + ', ghi người mới ' + (cu ? 0 : t2 - t1) + ', gom dữ liệu ' + (Date.now() - t2));
  return kq;
}
function dongTrong_(k) { var o = { _dong: 0 }; HT_BANG[k].cot.forEach(function (c) { o[c[0]] = c[2] === 'd' ? null : c[2] === 'n' ? 0 : ''; }); return o; }
function ghiVao_(email) {
  voiKhoa_(function () {
    var ds = docBang_('nguoiDung'), u = ds.filter(function (x) { return x.email === email; })[0];
    if (u) { u.vao = new Date(); luuDong_('nguoiDung', u); nhoLuon_('nguoiDung', ds); }
  });
}

function nguoiDung_(email) {
  var u = docNhanh_('nguoiDung').filter(function (x) { return x.email.toLowerCase() === email; })[0];
  if (!u) return null;
  u = Object.assign({}, u);
  u.email = email;
  u.duHoSo = !!(u.hoTen && u.maSo && u.sdt && u.donVi && (u.lop || u.loai !== HT_LOAI[0]));
  return u;
}
function laKho_(u) { return u.nv === true; }

/** Trang đăng nhập gọi trước: đọc sẵn mọi thứ duLieu_ cần vào bộ nhớ. Không trả dữ liệu nào ra ngoài. */
function napSan_() {
  docNhanh_('nguoiDung'); docNhanh_('phieu'); docNhanh_('thietBi'); docPhongNhanh_(); daDoc_(); noiDungCongKhai_();
  return {};
}

/* ---------------- CỔNG NHẬN YÊU CẦU ---------------- */

// việc: [mức quyền (0 người mượn, 1 trực kho, 2 quản trị), hàm, true = trả kèm dữ liệu mới]
var HT_VIEC = {
  taiLai: [0, function () { return {}; }, true],
  xuLySau: [0, xuLySau_],
  luuHoSo: [0, luuHoSo_, true],
  doiMatKhau: [0, doiMatKhau_],
  hoiAi: [0, hoiAi_],
  conTrong: [0, conTrong_],
  taoPhieu: [0, taoPhieu_, true],
  huyPhieu: [0, huyPhieu_, true],
  xinGiaHan: [0, xinGiaHan_, true],
  baoSuCo: [0, baoSuCo_, true],
  lichPhong: [0, lichPhong_],
  muonPhong: [0, muonPhong_, true],
  huyPhong: [0, huyPhong_, true],
  duyet: [1, duyet_, true],
  nhanLai: [1, nhanLai_, true],
  duyetGiaHan: [1, duyetGiaHan_, true],
  nhacTra: [1, nhacTra_, true],
  nhanPhong: [1, nhanPhong_, true],
  xuLySuCo: [1, xuLySuCo_, true],
  lichSu: [1, lichSu_],
  baoCao: [1, baoCao_],
  dsNguoiDung: [1, dsNguoiDung_],
  khoaMuon: [1, khoaMuon_],
  gopNguoi: [2, gopNguoi_],
  layAnh: [1, layAnh_],
  luuAnhTb: [1, luuAnhTb_, true],
  luuThietBi: [2, luuThietBi_, true],
  gopY: [0, gopY_],
  xacNhanDoc: [0, xacNhanDoc_, true],
  luuNoiDung: [2, luuNoiDung_, true],
  duyetGopY: [2, duyetGopY_, true],
  xuatGopY: [2, xuatGopY_],
  luuNhieuTb: [2, luuNhieuTb_, true],
  luuHoiDap: [2, luuHoiDap_, true],
  dsTaiKhoan: [2, dsTaiKhoan_],
  luuTaiKhoan: [2, luuTaiKhoan_],
  luuCauHinh: [2, luuCauHinh_, true],
  saoLuuNgay: [2, function () { return { ten: saoLuu() }; }, true]
};

function doPost(e) {
  var kq, y, c = CacheService.getScriptCache();
  _hang = [];
  try {
    napNho_();
    if (!_ch) _ch = nho_('cauHinh', banDoCauHinh_);
    y = JSON.parse(e.postData.contents);
    if (y.viec === 'dangNhap') kq = dangNhap_(y);
    else if (y.viec === 'san') kq = napSan_();
    else if (y.viec === 'dangNhapQL') kq = dangNhapQL_(y);
    else {
      var v = HT_VIEC.hasOwnProperty(y.viec) ? HT_VIEC[y.viec] : null;
      if (!v) loi_('Yêu cầu không hợp lệ.');
      var u = docPhien_(y.phien);
      if (!u) kq = { loi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', hetPhien: true };
      else {
        if (v[0] >= 1 && !laKho_(u) || v[0] === 2 && u.quyen !== HT_QUYEN.QT) loi_('Bạn không có quyền làm việc này.');
        if (u.phaiDoi && y.viec !== 'doiMatKhau' && y.viec !== 'taiLai') loi_('Vui lòng đổi mật khẩu trước khi sử dụng.');
        // Trang tự gửi lại khi mạng chập chờn: cùng mã yêu cầu thì trả kết quả cũ, không làm hai lần
        var kYc = v[2] && /^[\w-]{8,40}$/.test(y.maYc || '') ? 'yc:' + u.email + ':' + y.maYc : null, cu = kYc && c.get(kYc);
        if (cu === '"dang"') loi_('Yêu cầu đang được xử lý, vui lòng chờ.', true);   // lần gửi trước còn đang chạy: trang chờ rồi hỏi lại
        if (cu) kq = JSON.parse(cu);
        else {
          if (kYc) c.put(kYc, '"dang"', 400);
          try { kq = v[1](u, y) || {}; } catch (err) { if (kYc) c.remove(kYc); throw err; }
          xaNho_();
          if (kYc) c.put(kYc, JSON.stringify(kq), 600);
        }
        if (v[2]) kq.duLieu = duLieu_(u.nv ? u : nguoiDung_(u.email));
      }
    }
    if (!kq.loi) kq.ok = true;
  } catch (err) {
    if (!err.nguoiDung) { console.error(err.stack || err); ghiLoi_(y && y.viec, err); }
    kq = Object.assign({ loi: err.nguoiDung ? err.message : 'Hệ thống gặp lỗi: ' + err.message, ban: err.ban === true }, err.them);
  }
  try { kq.sau = catHang_(kq.duLieu); } catch (err) { console.error('Hàng chờ: ' + err); }
  return ContentService.createTextOutput(JSON.stringify(kq)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- VIỆC LÀM SAU: người dùng không phải chờ gửi email, ghi lịch, hẹn giờ ----------------
 * Trong lúc trả lời trang web, thongBao_ và lamSau_ chỉ bỏ việc vào _hang. catHang_ cất vào Script Properties rồi trả lời ngay;
 * trang gọi tiếp viec 'xuLySau' ở nền. Trang bị tắt giữa chừng thì lần tải kế tiếp của bất kỳ ai sẽ làm nốt (kq.sau = true).
 * Chạy ngoài doPost (trình kích hoạt, trình chỉnh sửa) thì _hang = null và mọi việc làm ngay như trước. */
var _hang = null, HT_SAU = { vao: function (email) { ghiVao_(email); }, nhac: function () { henNhac_(); }, lich: function (ma) { dongBoLich_([ma]); }, hen: function () { henLanChayTiep_(); }, thu: function (t) { return guiThu_(t[0], t[1], t[2], t[3]); } };
function lamSau_(loai, gt) {
  if (_hang) { if (!_hang.some(function (x) { return x[0] === loai && loai !== 'thu' && x[1] === gt; })) _hang.push([loai, gt]); }
  else HT_SAU[loai](gt);
}
function catHang_(coDuLieu) {
  var ds = _hang; _hang = null;
  var p = PropertiesService.getScriptProperties();
  if (!ds || !ds.length) return coDuLieu ? !!p.getProperty('sau') : undefined;
  var o = { sau: '1' }, k = 'sau:' + Date.now() + ':' + Utilities.getUuid().slice(0, 6) + ':', con = [];
  ds.forEach(function (x, i) { var s = JSON.stringify(x); if (s.length > 4000) con.push(x); else o[k + ('0' + i).slice(-2)] = s; });
  p.setProperties(o);
  con.forEach(function (x) { HT_SAU[x[0]](x[1]); });   // thư dài quá một ô nhớ: gửi luôn
  return true;
}
/** Nhận hết việc trong hàng (có khóa để hai người gọi cùng lúc không gửi trùng), rồi mới làm. Việc đang làm giữ dưới khóa "lam:",
 * xong mới xóa: máy chủ ngắt giữa chừng thì 10 phút sau có người nhận lại. Việc lỗi (hết hạn mức email, Lịch lỗi) để lại hàng, thử tiếp trong 2 ngày. */
function xuLySau_() {
  _hang = null;
  var p = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock(), ds = [], da = {};
  if (!p.getProperty('sau')) return { so: 0 };
  if (!lock.tryLock(10000)) return { so: 0 };
  try {
    p.deleteProperty('sau');   // xóa cờ trước khi đọc: việc cất thêm đúng lúc này vẫn giữ được cờ mới
    var o = p.getProperties();
    var bay = Date.now(), nhan = {}, bo = [];
    Object.keys(o).filter(function (k) { return k.indexOf('sau:') === 0 || k.indexOf('lam:') === 0 && bay - Number(k.split(':')[1]) > 6e5; }).sort().forEach(function (k, i) {
      var x = JSON.parse(o[k]), m = 'lam:' + bay + ':' + ('00' + i).slice(-3); x[2] = x[2] || bay; nhan[m] = JSON.stringify(x); bo.push(k); ds.push([m, x]);
    });
    if (ds.length) p.setProperties(nhan);
    bo.forEach(function (k) { p.deleteProperty(k); });
  } finally { lock.releaseLock(); }
  ds.forEach(function (y) {
    var x = y[1], k = x[0] + '|' + x[1];
    if (x[0] === 'thu' || !da[k]) {
      da[k] = 1;
      try { if (HT_SAU[x[0]](x[1]) === false) throw new Error('chưa gửi được'); }
      catch (err) {
        console.error('Việc sau ' + k.slice(0, 120) + ': ' + err);
        if (Date.now() - x[2] < 2 * 864e5) p.setProperty('sau:' + Date.now() + ':' + Utilities.getUuid().slice(0, 6) + ':00', JSON.stringify(x));   // không đặt cờ "sau": làm lại cùng lượt việc kế tiếp
      }
    }
    p.deleteProperty(y[0]);
  });
  return { so: ds.length };
}

/** Toàn bộ dữ liệu trang cần sau khi đăng nhập hoặc sau mỗi thao tác. */
function duLieu_(u) {
  var cfg = cfgHT_(), kho = laKho_(u), bay = new Date(), toi = xuat_(u);
  if (u.phaiDoi) return { toi: toi };
  var phieu = docNhanh_('phieu'), phong = docPhongNhanh_(), giu = demGiu_(phieu), dauTuan = new Date(bay.getTime() - 7 * 864e5).setHours(0, 0, 0, 0);
  if (!kho) toi.daDoc = !!daDoc_()[u.maSo];
  toi.kho = kho; toi.quanTri = u.quyen === HT_QUYEN.QT;
  var kq = {
    luc: bay.getTime(), coGiu: 1,   // có gửi các khoảng giữ máy: trang được tự tính số còn theo giờ
    toi: toi,
    cauHinh: {
      toiDaMon: so_(cfg.toiDaMon, 2), toiDaNgay: so_(cfg.toiDaNgay, 3), duyetQuaDem: !/^k/i.test(cfg.duyetQuaDem),
      gioMo: cfg.gioMo, gioDong: cfg.gioDong, ngayMo: cfg.ngayMo,
      mucDich: String(cfg.mucDich).split(';').map(function (x) { return x.trim(); }).filter(String),
      donVi: dsDonVi_(), nhom: dsNhom_(), noiNhanTra: cfgHT_().noiNhanTra, ngayNghi: dsNgayNghi_(cfg),
      diaDiemPhong: docCauHinhMap_('Địa điểm') || 'Phim trường Lạc Hồng – Cơ sở 4'
    },
    noiDung: noiDungCongKhai_(),
    thietBi: docNhanh_('thietBi').filter(function (t) { return kho || t.trangThai !== HT_TB.NGUNG; }).map(function (t) {
      var o = xuat_(t);
      var g = giu[t.ma] || { muon: 0, giu: 0, ve: null };
      o.dangMuon = g.muon;
      o.ranh = t.trangThai === HT_TB.SAN ? Math.max(0, t.soLuong - t.ngung - g.giu) : 0;
      if (g.ds && t.trangThai === HT_TB.SAN) o.giu = g.ds;   // [nhận, hạn (0 = quá hạn chưa trả), số cái]: trang tính số còn cho giờ người mượn chọn
      if (!o.ranh && g.ve > bay.getTime()) o.ve = g.ve;
      if (!kho) { delete o.ghiChu; delete o.maCu; }
      return o;
    }),
    lich: { tu: dauTuan, den: dauTuan + 42 * 864e5, ds: lichPhong_(u, { tu: dauTuan, den: dauTuan + 42 * 864e5 }).lich },
    cuaToi: kho ? { phieu: [], phong: [] } : {
      phieu: phieu.filter(function (p) { return p.email.toLowerCase() === u.email; }).slice(-150).map(xuat_),
      phong: phong.filter(function (p) { return p.email === u.email; }).slice(-80)
    }
  };
  if (kho) {
    var tuNgay = bay.getTime() - 7 * 864e5;
    kq.quanLy = {
      phieu: phieu.filter(function (p) { return p.trangThai === HT_TT.CHO || p.trangThai === HT_TT.DUYET || p.trangThai === HT_TT.MUON; }).map(xuat_),
      phong: phong.filter(function (p) { return p.tra >= tuNgay || p.trangThai === 'Đang sử dụng'; }),
      suCo: docNhanh_('suCo').filter(function (s) { return s.trangThai !== 'Đã xử lý' || s.lucXong && s.lucXong.getTime() > bay.getTime() - 30 * 864e5; }).map(xuat_),
      thongKe: thongKe_(phieu, phong, bay)
    };
  }
  if (toi.quanTri) { kq.hoiDap = docNhanh_('hoiDap').map(xuat_); kq.noiDungGoc = docNhanh_('noiDung').map(xuat_); }
  if (toi.quanTri) kq.gopY = docNhanh_('gopY').slice(-300).map(xuat_);
  if (toi.quanTri) kq.saoLuuCuoi = Number(PropertiesService.getScriptProperties().getProperty('saoLuuCuoi')) || 0;
  if (toi.quanTri) kq.cauHinhDayDu = HT_CH.map(function (x) { return { khoa: x[0], nhan: x[1], giaTri: cfg[x[0]] }; });
  return kq;
}

/** Số liệu cho trang Tổng quan: 14 ngày gần nhất và thiết bị mượn nhiều trong 90 ngày. */
function thongKe_(phieu, phong, bay) {
  var ngay = [], vt = {}, top = {}, gan = [];
  for (var i = 13; i >= 0; i--) { var d = ngayKey_(new Date(bay.getTime() - i * 864e5)); vt[d] = ngay.length; ngay.push({ ngay: d, tb: 0, ph: 0 }); }
  var tu = bay.getTime() - 15 * 864e5, tu90 = bay.getTime() - 90 * 864e5;
  phieu.forEach(function (p) {
    var luc = p.lucDuyet || p.lucGiao || p.nhan;   // tính từ lúc được duyệt: có phiếu là số liệu đổi ngay
    if (!luc || p.trangThai !== HT_TT.MUON && p.trangThai !== HT_TT.TRA) return;
    var t = luc.getTime();
    if (t > tu90) top[p.tenTb] = (top[p.tenTb] || 0) + p.soLuong;
    if (t > tu) { var k = ngayKey_(luc); if (k in vt) ngay[vt[k]].tb += p.soLuong; }
    if (t > tu) gan.push({ luc: t, viec: 'giao', ten: p.hoTen, gi: p.tenTb, ma: p.phieu });
    if (p.lucTra && p.lucTra.getTime() > tu) gan.push({ luc: p.lucTra.getTime(), viec: 'tra', ten: p.hoTen, gi: p.tenTb, ma: p.phieu });
  });
  phong.forEach(function (p) {
    if (!giuPhong_(p)) return;
    if (p.dk > tu) gan.push({ luc: p.dk, viec: 'phong', ten: p.hoTen, gi: 'phim trường', ma: p.ma });
    if (p.lucTra > tu) gan.push({ luc: p.lucTra, viec: 'tra', ten: p.hoTen, gi: 'phim trường', ma: p.ma });
    if (p.muon < tu) return;
    var k = ngayKey_(new Date(p.muon)); if (k in vt) ngay[vt[k]].ph++;
  });
  return { ngay: ngay, top: Object.keys(top).map(function (k) { return [k, top[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5), gan: gan.sort(function (a, b) { return b.luc - a.luc; }).slice(0, 7) };
}

/* ---------------- NGƯỜI DÙNG ---------------- */

/** Danh sách khoa, đơn vị cố định: sửa ở trang quản lý › Cấu hình. */
function dsNhom_() { return String(cfgHT_().dsNhom).split(';').map(function (x) { return x.trim(); }).filter(String); }
/** Nhóm thiết bị chỉ lấy trong danh sách; ghi khác kiểu chữ, dấu cách vẫn nhận ra. Không có thì trả rỗng. */
function chuanNhom_(v) { var t = boDau_(chu_(v, 60)).replace(/[^a-z0-9]/g, ''); return dsNhom_().filter(function (x) { return boDau_(x).replace(/[^a-z0-9]/g, '') === t; })[0] || ''; }
function dsDonVi_() { return String(cfgHT_().dsDonVi).split(';').map(function (x) { return x.trim(); }).filter(String); }
var HT_DON_VI_TAT = [[/cntt|công nghệ thông tin|truyền thông đa phương tiện|\bmc\b|\d\dmc\d/, 'công nghệ thông tin'], [/ngôn ngữ anh|tiếng anh|\d\dav\d/, 'ngôn ngữ anh'], [/đông phương/, 'đông phương'], [/dược/, 'dược'],
  [/cơ điện|điện tử/, 'cơ điện'], [/công trình|xây dựng/, 'kỹ thuật công trình'], [/thực phẩm/, 'thực phẩm'], [/quản trị|kinh tế quốc tế/, 'quản trị'], [/tài chính|kế toán/, 'tài chính'], [/sau đại học/, 'sau đại học']];
/** Đưa mọi cách ghi về đúng một tên trong danh sách ("CNTT,26MC111" → "Khoa Công nghệ Thông tin"). Không nhận ra thì giữ nguyên chữ đã ghi. */
function chuanDonVi_(v) {
  var goc = chu_(v, 80), t = goc.normalize('NFC').toLowerCase(), ds = dsDonVi_();
  var dung = ds.filter(function (x) { return x.toLowerCase() === t; })[0];
  if (dung || !t) return dung || '';
  for (var i = 0; i < HT_DON_VI_TAT.length; i++) if (HT_DON_VI_TAT[i][0].test(t)) return ds.filter(function (x) { return x.toLowerCase().indexOf(HT_DON_VI_TAT[i][1]) >= 0; })[0] || goc;
  return goc;
}
/** Mã lớp viết hoa, liền, có số (23CT111). Sai kiểu thì trả rỗng. */
/* Quy tắc nhập hồ sơ, kiểm ở cả trang web (oHoSo trong he-thong.js) và ở đây. Sửa thì sửa cả hai nơi. */
function tenDung_(s) { return /^[\p{L}][\p{L}.'\-]*(\s+[\p{L}][\p{L}.'\-]*)+$/u.test(s) && s.length <= 80; }   // ít nhất 2 từ, chỉ có chữ
function sdtDung_(s) { return /^0[35789]\d{8}$/.test(s); }                                              // di động Việt Nam: 10 số
function maSvDung_(s) { return /^\d{8,10}$/.test(s); }                                                  // mã sinh viên Lạc Hồng: 9 chữ số
function chuanLop_(v) { var t = chu_(v, 40).toUpperCase().replace(/\s+/g, ''); return /^(?=.*\d)[A-ZĐ0-9.\-]{4,12}$/.test(t) ? t : ''; }

function luuHoSo_(u, y) {
  if (u.nv) loi_('Tài khoản quản lý không có hồ sơ mượn.');
  var hoTen = chu_(y.hoTen, 80), sdt = sdt_(y.sdt), loai = HT_LOAI.indexOf(y.loai) > 0 ? y.loai : HT_LOAI[0], sv = loai === HT_LOAI[0];
  // Giảng viên, nhân viên không có mã: dùng phần đầu email, vì mã số là khóa để biết ai đã đọc nội quy
  var maSo = (chu_(y.maSo, 20) || (sv ? '' : u.email.split('@')[0])).toUpperCase();
  if (!tenDung_(hoTen)) loi_('Họ và tên: ghi đủ họ và tên, chỉ gồm chữ. Ví dụ: Nguyễn Văn An.');
  if (sv && !maSvDung_(maSo)) loi_('Mã sinh viên gồm 9 chữ số, ghi như trên thẻ sinh viên. Ví dụ: 123000456.');
  if (!sv && !/^[A-Z0-9._\-]{2,20}$/.test(maSo)) loi_('Mã cán bộ chỉ gồm chữ không dấu và số, viết liền.');
  if (!sdtDung_(sdt)) loi_('Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09. Ví dụ: 0912345678.');
  var donVi = chuanDonVi_(y.donVi), lop = sv ? chuanLop_(y.lop) : '';
  if (dsDonVi_().indexOf(donVi) < 0) loi_('Vui lòng chọn khoa, đơn vị trong danh sách.');
  if (sv && !lop) loi_('Lớp chưa đúng. Ghi mã lớp, ví dụ 23CT111.');
  voiKhoa_(function () {
    var ds = docBang_('nguoiDung'), d = tim_(ds, 'email', u.email, 'tài khoản');
    ds.forEach(function (x) {   // một mã số, một số điện thoại chỉ thuộc một người
      if (x.email === u.email) return;
      var tr = x.maSo && x.maSo.toUpperCase() === maSo ? 'Mã số ' + maSo : x.sdt && sdt_(x.sdt) === sdt ? 'Số điện thoại ' + sdt : '';
      if (tr) loi_(tr + ' đã có người dùng, email ' + cheEmail_(x.email) + '. Nếu là bạn, hãy đăng nhập bằng email đó. Nếu không phải, liên hệ quản lý ' + cfgHT_().nguoiPhuTrach + '.');
    });
    d.hoTen = chuanHoaTen_(hoTen); d.maSo = maSo; d.sdt = sdt;
    d.lop = lop; d.donVi = donVi;
    d.loai = loai;
    luuDong_('nguoiDung', d); nhoLuon_('nguoiDung', ds);
  });
}
function cheEmail_(e) { var p = String(e).split('@'); return p[0].slice(0, 2) + '***' + p[0].slice(-1) + '@' + p[1]; }

/* ----- Một người chỉ một hồ sơ: trùng mã số, hoặc trùng số điện thoại và họ tên, là cùng một người ----- */
/** Gộp hồ sơ bo vào giu: chuyển mọi lượt mượn, bù chỗ thiếu, chép nguyên hồ sơ cũ vào Nhật ký rồi mới bỏ dòng. Gọi bên trong voiKhoa_. */
function gopHoSo_(u, giu, bo) {
  ['hoTen', 'maSo', 'sdt', 'lop', 'donVi', 'loai'].forEach(function (k) { if (!giu[k]) giu[k] = bo[k]; });
  if (bo.khoa && !giu.khoa) { giu.khoa = bo.khoa; giu.lyDoKhoa = bo.lyDoKhoa; }
  if (bo.vao && (!giu.vao || bo.vao > giu.vao)) giu.vao = bo.vao;
  luuDong_('nguoiDung', giu);
  docBang_('phieu').forEach(function (p) { if (p.email.trim().toLowerCase() === bo.email) { p.email = giu.email; luuDong_('phieu', p); } });
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP), n = sh ? sh.getLastRow() - 1 : 0;
  if (n > 0) sh.getRange(2, C.email + 1, n, 1).getValues().forEach(function (r, i) { if (String(r[0]).trim().toLowerCase() === bo.email) sh.getRange(i + 2, C.email + 1).setValue(giu.email); });
  _ban.phong = 1;
  nhatKy_(u, 'Gộp hồ sơ trùng', bo.email + ' → ' + giu.email, JSON.stringify(xuat_(bo)));
  danhDau_('nguoiDung'); bang_('nguoiDung').deleteRow(bo._dong);
}
function gopNguoi_(u, y) {
  if (y.giu === y.bo) loi_('Chọn hai hồ sơ khác nhau.');
  voiKhoa_(function () { var ds = docBang_('nguoiDung'); gopHoSo_(u, tim_(ds, 'email', y.giu, 'hồ sơ giữ lại'), tim_(ds, 'email', y.bo, 'hồ sơ cần gộp')); });
  return dsNguoiDung_();
}
/** Tự gộp các hồ sơ chắc chắn là một người. Trùng số điện thoại nhưng khác tên thì để quản lý xem (trang Người mượn, lọc Trùng thông tin). */
function gopHoSoTrung() {
  var u = { email: 'Hệ thống' }, so = 0;
  voiKhoa_(function () {
    for (var lap = true; lap;) {   // bỏ một dòng thì số dòng đổi: đọc lại rồi tìm tiếp
      lap = false;
      var ds = docBang_('nguoiDung').sort(function (a, b) { return (b.vao || 0) - (a.vao || 0) || (b.tao || 0) - (a.tao || 0); });   // giữ hồ sơ đang dùng gần nhất
      for (var i = 0; i < ds.length && !lap; i++) for (var j = i + 1; j < ds.length && !lap; j++) {
        var a = ds[i], b = ds[j], ten = boDau_(a.hoTen).trim() === boDau_(b.hoTen).trim();
        if (ten && a.hoTen && (a.maSo && a.maSo.toUpperCase() === b.maSo.toUpperCase() || sdt_(a.sdt) && sdt_(a.sdt) === sdt_(b.sdt))) { gopHoSo_(u, a, b); so++; lap = true; }
      }
    }
  });
  Logger.log('Đã gộp ' + so + ' hồ sơ trùng');
  return so;
}
function dsNguoiDung_() {
  var cho = {}, nd = docNhanh_('nguoiDung'), dem = {}, khoa = function (x) { return [x.maSo && 'm' + x.maSo.toUpperCase(), sdt_(x.sdt) && 's' + sdt_(x.sdt)].filter(Boolean); };
  nd.forEach(function (x) { khoa(x).forEach(function (k) { dem[k] = (dem[k] || 0) + 1; }); });
  phieuCaLuuTru_(1).forEach(function (p) { var e = p.email.toLowerCase(); cho[e] = (cho[e] || 0) + 1; });   // tính cả phiếu đã lưu trữ theo quý
  return { ds: nd.map(function (x) {
    var o = xuat_(x); o.trung = khoa(x).some(function (k) { return dem[k] > 1; }); o.soLan = cho[x.email.toLowerCase()] || 0;
    return o;
  }) };
}
function khoaMuon_(u, y) {
  voiKhoa_(function () {
    var d = tim_(docBang_('nguoiDung'), 'email', y.email, 'người dùng');
    d.khoa = y.khoa ? 'Có' : ''; d.lyDoKhoa = y.khoa ? chu_(y.lyDo, 200) || 'Quản lý khóa' : '';
    luuDong_('nguoiDung', d);
    nhatKy_(u, y.khoa ? 'Khóa mượn' : 'Mở khóa mượn', y.email, d.lyDoKhoa);
  });
  return dsNguoiDung_();
}
function luuCauHinh_(u, y) {
  voiKhoa_(function () {
    HT_CH.forEach(function (x) {
      if (!y.gt || !(x[0] in y.gt) || x[0] === 'clientId') return;
      var v = String(y.gt[x[0]]).trim().replace(/^[=+@]+/, '').slice(0, 1000);
      if (v !== docCauHinhMap_(x[1])) { ghiCauHinh_(x[1], v); nhatKy_(u, 'Sửa cấu hình', x[1], v); }
    });
    _ban.cauHinh = _ban.daDoc = 1;
    CacheService.getScriptCache().remove('trangWebDuLieu');
  });
}

/* ---------------- THIẾT BỊ: TỒN KHO ---------------- */

/** Phiếu p giữ máy từ lúc nào đến lúc nào: [nhận, hạn]. Hạn = Infinity khi đã quá hạn mà chưa trả. null = không giữ.
 *  Phiếu chờ duyệt mà qua hạn trả thì tự nhả. */
function khoangGiu_(p, bay) {
  var muon = p.trangThai === HT_TT.MUON, han = p.han ? p.han.getTime() : 0;
  if (!muon && !((p.trangThai === HT_TT.CHO || p.trangThai === HT_TT.DUYET) && han > bay)) return null;
  return [p.nhan ? p.nhan.getTime() : 0, muon && han <= bay ? Infinity : han];
}
/** Đếm số cái bị giữ của từng thiết bị trong khoảng [tu, den) (không ghi thì là lúc này). Máy đặt cho tuần sau không chặn người mượn hôm nay.
 *  Cộng mọi phiếu chạm vào khoảng đó: có thể đếm dư, không bao giờ đếm thiếu. ve = lúc sớm nhất có máy về. ds = các khoảng giữ, trang tự tính cho giờ người mượn chọn. */
function demGiu_(phieu, tu, den) {
  var bay = Date.now(), kq = {};
  tu = tu ? +tu : bay; den = den ? +den : tu + 60000;
  phieu.forEach(function (p) {
    var k = khoangGiu_(p, bay);
    if (!k) return;
    var g = kq[p.maTb] = kq[p.maTb] || { muon: 0, ngoai: 0, giu: 0, ve: null, ds: [] };
    g.ds.push([k[0], k[1] === Infinity ? 0 : k[1], p.soLuong]);
    if (p.trangThai === HT_TT.MUON) { g.muon += p.soLuong; if (k[0] <= bay) g.ngoai += p.soLuong; }   // muon: mọi phiếu đã duyệt (số liệu tính ngay); ngoai: đã đến giờ nhận
    if (k[0] < den && k[1] > tu) { g.giu += p.soLuong; if (k[1] > bay && k[1] !== Infinity && (g.ve === null || k[1] < g.ve)) g.ve = k[1]; }
  });
  return kq;
}
function soRanh_(t, phieu, tu, den, giu) {
  return t.trangThai === HT_TB.SAN ? Math.max(0, t.soLuong - t.ngung - ((giu || demGiu_(phieu, tu, den))[t.ma] || { giu: 0 }).giu) : 0;
}
function conTrong_(u, y) {
  var tu = ngay_(y.nhan, 'giờ nhận'), den = ngay_(y.han, 'hạn trả'), phieu = docNhanh_('phieu'), kq = {};
  if (den <= tu) loi_('Hạn trả phải sau giờ nhận.');
  var giu = demGiu_(phieu, tu, den);
  docNhanh_('thietBi').forEach(function (t) { kq[t.ma] = soRanh_(t, phieu, tu, den, giu); });
  return { ranh: kq };
}
/** Ngày nghỉ ghi ở Cấu hình: "01/01" là hằng năm, "10/02/2027" là đúng ngày đó. */
function dsNgayNghi_(cfg) {
  return String(cfg.ngayNghi || '').split(/[,;\s]+/).map(function (x) { var m = x.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/); return m ? ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + (m[3] ? '/' + m[3] : '') : ''; }).filter(String);
}
function laNgayNghi_(d, cfg) {
  var ds = dsNgayNghi_(cfg);
  return ds.indexOf(Utilities.formatDate(d, HT_TZ, 'dd/MM')) >= 0 || ds.indexOf(Utilities.formatDate(d, HT_TZ, 'dd/MM/yyyy')) >= 0;
}

function phut_(s, macDinh) { var m = String(s).match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i); return m ? Number(m[1]) * 60 + Number(m[2] || 0) : macDinh; }
function ngayKey_(d) { return Utilities.formatDate(d, HT_TZ, 'yyyy-MM-dd'); }
function kiemGio_(d, ten, cfg) {
  var p = Number(Utilities.formatDate(d, HT_TZ, 'H')) * 60 + Number(Utilities.formatDate(d, HT_TZ, 'm'));
  if (p < phut_(cfg.gioMo, 480) || p > phut_(cfg.gioDong, 1020)) loi_(ten + ' phải trong giờ nhận trả ' + cfg.gioMo + ' – ' + cfg.gioDong + '.');
  var thu = Number(Utilities.formatDate(d, HT_TZ, 'u')), nhan = thu === 7 ? 'CN' : 'T' + (thu + 1);
  if (String(cfg.ngayMo).toUpperCase().split(/[\s,;]+/).indexOf(nhan) < 0) loi_(ten + ' rơi vào ngày không nhận trả thiết bị (' + nhan + ').');
  if (laNgayNghi_(d, cfg)) loi_(ten + ' rơi vào ngày nghỉ (' + Utilities.formatDate(d, HT_TZ, 'dd/MM') + '). Vui lòng chọn ngày khác.');
}

/* ---------------- THIẾT BỊ: PHIẾU MƯỢN ---------------- */

/** Người mượn đăng ký, hoặc quản lý lập phiếu tại quầy (y.choEmail). */
function taoPhieu_(u, y) {
  var cfg = cfgHT_(), taiQuay = laKho_(u), bay = new Date();
  var nhan = taiQuay && y.giaoNgay ? bay : ngay_(y.nhan, 'giờ nhận'), han = ngay_(y.han, 'hạn trả');
  if (han <= nhan) loi_('Hạn trả phải sau giờ nhận.');
  if (!taiQuay && han.getTime() - bay.getTime() > HT_XA) loi_('Chỉ đăng ký trong vòng 60 ngày tới.');
  if (nhan.getTime() < bay.getTime() - 15 * 60000) loi_('Giờ nhận đã qua.');
  if (!taiQuay) { kiemGio_(nhan, 'Giờ nhận', cfg); kiemGio_(han, 'Hạn trả', cfg); }
  var mucDich = chu_(y.mucDich, 120), noiDung = chu_(y.noiDung, 500);
  if (!mucDich) loi_('Chưa chọn mục đích mượn.');
  var dsMd = String(cfg.mucDich).split(';').map(function (x) { return x.trim(); }).filter(String);
  if (dsMd.length && dsMd.indexOf(mucDich) < 0) loi_('Mục đích mượn không có trong danh sách. Hãy tải lại trang rồi chọn lại.');
  var gop = {};
  (y.mon || []).forEach(function (m) { var n = Math.floor(Number(m.soLuong)); if (n > 0) gop[m.ma] = (gop[m.ma] || 0) + n; });
  var ma = Object.keys(gop);
  if (!ma.length) loi_('Chưa chọn thiết bị nào.');
  if (ma.length > 40) loi_('Một phiếu tối đa 40 loại thiết bị.');

  var kq = voiKhoa_(function () {
    var ng = u;
    if (taiQuay) {
      ng = nguoiCho_(y);
    } else if (!u.duHoSo) loi_('Vui lòng bổ sung hồ sơ trước khi mượn.');
    if (ng.khoa) loi_((taiQuay ? 'Người này' : 'Bạn') + ' đang bị khóa mượn thiết bị: ' + (ng.lyDoKhoa || 'liên hệ quản lý') + '.');

    var tb = docBang_('thietBi'), phieu = docBang_('phieu'), tong = 0, giuLuc = demGiu_(phieu, nhan, han);
    if (!taiQuay) {   // phiếu chưa trả xong cũng giữ máy: mỗi người tối đa HT_PHIEU_MO phiếu đang mở
      var mo = {};
      phieu.forEach(function (p) { if (p.email.toLowerCase() === ng.email.toLowerCase() && khoangGiu_(p, bay.getTime())) mo[p.phieu] = 1; });
      if (Object.keys(mo).length >= HT_PHIEU_MO) loi_('Bạn đang có ' + Object.keys(mo).length + ' phiếu chưa trả xong. Trả máy hoặc hủy bớt phiếu rồi đăng ký tiếp.');
    }
    var mon = ma.map(function (m) {
      var t = tim_(tb, 'ma', m, 'thiết bị ' + m), r = soRanh_(t, phieu, nhan, han, giuLuc);
      if (r < gop[m]) loi_(t.ten + (r ? ' chỉ còn ' + r + ' trong giờ bạn chọn.' : ' đã có người mượn trong giờ bạn chọn. Hãy đổi giờ hoặc chọn máy khác.'));
      tong += gop[m];
      return t;
    });
    var ly = [];
    // Tính cả máy đang giữ ở phiếu khác, để không chia nhỏ thành nhiều phiếu mà qua được mức tự duyệt
    var giu = phieu.reduce(function (s, p) { return s + (p.email.toLowerCase() === ng.email.toLowerCase() && (p.trangThai === HT_TT.MUON || (p.trangThai === HT_TT.CHO || p.trangThai === HT_TT.DUYET) && p.han > bay) ? p.soLuong : 0); }, 0);
    if (tong + giu > so_(cfg.toiDaMon, 2)) ly.push((giu ? 'Đang giữ ' + giu + ', mượn thêm ' : 'Mượn ') + tong + ' thiết bị (quy định ' + cfg.toiDaMon + ')');
    if (han - nhan > so_(cfg.toiDaNgay, 3) * 864e5) ly.push('Mượn quá ' + cfg.toiDaNgay + ' ngày');
    if (ngayKey_(nhan) !== ngayKey_(han) && !/^k/i.test(cfg.duyetQuaDem)) {
      ly.push('Mượn qua đêm');
      if (ngayKey_(nhan) === ngayKey_(bay)) ly.push('Chưa đăng ký trước 1 ngày');
    }
    var tt = !taiQuay && ly.length ? HT_TT.CHO : HT_TT.MUON;   // được duyệt là tính đang mượn ngay, không có bước giao máy
    var so = maMoi_(phieu, 'phieu', 'TB-');
    var ds = mon.map(function (t, i) {
      return { id: so + '.' + (i + 1), phieu: so, maTb: t.ma, tenTb: t.ten, soLuong: gop[t.ma], email: ng.email, hoTen: ng.hoTen, maSo: ng.maSo, sdt: ng.sdt,
        donVi: [ng.lop, ng.donVi].filter(String).join(' · '), nhan: nhan, han: han, mucDich: mucDich, noiDung: noiDung, trangThai: tt, lyDoDuyet: ly.join('; '), tao: bay,
        nguoiDuyet: tt === HT_TT.CHO ? '' : taiQuay ? u.email : 'Tự động', lucDuyet: tt === HT_TT.CHO ? null : bay,
        nguoiGiao: taiQuay ? u.email : '', lucGiao: tt === HT_TT.MUON ? nhan : null, ghiChuGiao: tt === HT_TT.MUON ? chu_(y.ghiChuGiao, 300) : '', soNhac: 0 };
    });
    themDong_('phieu', ds);
    nhatKy_(u, 'Lập phiếu mượn', so, tt);
    return ds;
  });
  var p = kq[0], cho = p.trangThai === HT_TT.CHO;
  baoPhieu_(p.email, cho ? 'Đã nhận phiếu mượn, đang chờ duyệt' : taiQuay && y.giaoNgay ? 'Đã giao thiết bị' : 'Phiếu mượn thiết bị đã được duyệt', kq,
    cho ? 'Phiếu cần quản lý duyệt: ' + p.lyDoDuyet + '. Bạn sẽ nhận email khi có kết quả.' : taiQuay && y.giaoNgay ? 'Vui lòng giữ gìn và trả đúng hạn.' : 'Đến nhận đúng giờ và mang theo thẻ sinh viên hoặc thẻ cán bộ.');
  if (!taiQuay) dsEmail_(cfg.mailKho).forEach(function (q) { baoPhieu_(q, cho ? '[Quản lý] Phiếu mượn cần duyệt' : '[Quản lý] Phiếu mượn mới', kq, cho ? 'Lý do cần duyệt: ' + p.lyDoDuyet + '.' : 'Phiếu đúng quy định, hệ thống đã tự duyệt.'); });
  if (p.trangThai === HT_TT.MUON) lamSau_('nhac');
  return { phieu: p.phieu, trangThai: p.trangThai, lyDoDuyet: p.lyDoDuyet };
}

/** Quản lý lập phiếu hộ: tìm người mượn theo email, chưa có thì tạo hồ sơ. Gọi bên trong voiKhoa_. */
function nguoiCho_(y) {
  var em = String(y.choEmail || '').trim().toLowerCase();
  if (!/^[^\s@,;=+|]+@[^\s@,;|]+\.[^\s@,;|]+$/.test(em)) loi_('Email người mượn chưa đúng.');
  var ds = docBang_('nguoiDung'), maSo = chu_(y.maSo, 20).toUpperCase(), sdt = sdt_(y.sdt), ten = chu_(y.hoTen, 80);
  var ng = ds.filter(function (x) { return x.email.toLowerCase() === em; })[0];
  if (ng && ng.hoTen && ng.maSo && ng.sdt) return ng;
  ng = ng || { email: em, loai: 'Sinh viên', tao: new Date() };
  ng.hoTen = ng.hoTen || (ten && chuanHoaTen_(ten)); ng.maSo = ng.maSo || maSo; ng.sdt = ng.sdt || sdt;
  if (!ng.hoTen || !ng.maSo || !ng.sdt) loi_('Hồ sơ người mượn chưa đủ. Ghi thêm họ tên, mã số và số điện thoại.');
  if (!tenDung_(ng.hoTen)) loi_('Họ và tên: ghi đủ họ và tên, chỉ gồm chữ.');
  if (!sdtDung_(sdt_(ng.sdt))) loi_('Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.');
  ds.forEach(function (x) {
    if (x.email !== em && (x.maSo.toUpperCase() === ng.maSo.toUpperCase() || sdt_(x.sdt) === sdt_(ng.sdt))) loi_('Mã số hoặc số điện thoại này là của ' + x.hoTen + ', email ' + x.email + '. Hãy chọn email đó.');
  });
  if (ng._dong) luuDong_('nguoiDung', ng); else themDong_('nguoiDung', [ng]);
  return ng;
}

/** Lúc duyệt: trong giờ của phiếu, số máy chưa ai mượn phải đủ (không tính các phiếu còn chờ duyệt). */
function kiemTonThuc_(ds, tb, phieu) {
  var bay = Date.now();
  ds.forEach(function (p) {
    var t = tim_(tb, 'ma', p.maTb, 'thiết bị ' + p.tenTb), tu = p.nhan ? p.nhan.getTime() : bay, den = p.han.getTime();
    var ngoai = phieu.reduce(function (s, x) { var k = x.maTb === p.maTb && x.trangThai === HT_TT.MUON && khoangGiu_(x, bay); return s + (k && k[0] < den && k[1] > tu ? x.soLuong : 0); }, 0);
    var con = t.soLuong - t.ngung - ngoai;
    if (con < p.soLuong) loi_(p.tenTb + ' trong giờ này chỉ còn ' + Math.max(0, con) + ', chưa duyệt được.');
  });
}
function dongPhieu_(so, tt) {
  var ds = docBang_('phieu').filter(function (p) { return p.phieu === so; });
  if (!ds.length) loi_('Không tìm thấy phiếu ' + so + '.');
  var loc = ds.filter(function (p) { return tt.indexOf(p.trangThai) >= 0; });
  if (!loc.length) loi_('Phiếu ' + so + ' đang ở trạng thái "' + ds[0].trangThai + '", không làm được việc này.');
  return loc;
}

function huyPhieu_(u, y) {
  var ds = voiKhoa_(function () {
    var ds = dongPhieu_(y.phieu, [HT_TT.CHO, HT_TT.DUYET, HT_TT.MUON]);
    if (ds[0].email.toLowerCase() !== u.email && !laKho_(u)) loi_('Bạn không có quyền hủy phiếu này.');
    if (!laKho_(u) && ds[0].trangThai === HT_TT.MUON && ds[0].nhan <= new Date()) loi_('Đã đến giờ nhận máy, vui lòng liên hệ quản lý để hủy.');
    ds.forEach(function (p) { p.trangThai = HT_TT.HUY; p.lyDo = chu_(y.lyDo, 200) || 'Người mượn hủy'; luuDong_('phieu', p); });
    nhatKy_(u, 'Hủy phiếu', y.phieu, ds[0].lyDo);
    return ds;
  });
  if (ds[0].email.toLowerCase() !== u.email) baoPhieu_(ds[0].email, 'Phiếu mượn thiết bị đã bị hủy', ds, 'Lý do: ' + ds[0].lyDo);
  lamSau_('nhac');
}
function duyet_(u, y) {
  var ds = voiKhoa_(function () {
    var ds = dongPhieu_(y.phieu, [HT_TT.CHO]), lyDo = chu_(y.lyDo, 200);
    if (!y.dongY && !lyDo) loi_('Vui lòng ghi lý do từ chối.');
    if (y.dongY && ds[0].han <= new Date()) loi_('Phiếu đã qua hạn trả. Hãy hủy và lập phiếu mới.');
    var bay = new Date();
    if (y.dongY) {
      var ng = docBang_('nguoiDung').filter(function (x) { return x.email === ds[0].email.toLowerCase(); })[0];
      if (ng && ng.khoa) loi_('Người này đang bị khóa mượn thiết bị: ' + (ng.lyDoKhoa || 'liên hệ quản lý') + '.');
      kiemTonThuc_(ds, docBang_('thietBi'), docBang_('phieu'));
    }
    ds.forEach(function (p) {
      p.trangThai = y.dongY ? HT_TT.MUON : HT_TT.TUCHOI; p.nguoiDuyet = u.email; p.lucDuyet = bay; p.lyDo = y.dongY ? '' : lyDo;
      if (y.dongY) { p.nguoiGiao = u.email; p.lucGiao = p.nhan > bay ? p.nhan : bay; }
      luuDong_('phieu', p);
    });
    nhatKy_(u, y.dongY ? 'Duyệt phiếu' : 'Từ chối phiếu', y.phieu, lyDo);
    return ds;
  });
  baoPhieu_(ds[0].email, y.dongY ? 'Phiếu mượn thiết bị đã được duyệt' : 'Phiếu mượn thiết bị không được duyệt', ds,
    y.dongY ? 'Đến nhận đúng giờ và mang theo thẻ sinh viên hoặc thẻ cán bộ.' : 'Lý do: ' + ds[0].lyDo);
  if (y.dongY) lamSau_('nhac');
}
/** y.mon = [{ id, tinhTrang, ghiChu }], y.anh = [base64 JPEG]. Trả từng phần được: chỉ gửi những dòng nhận lại. */
function nhanLai_(u, y) {
  var mon = y.mon || [], cho = {};
  if (!mon.length) loi_('Chưa chọn thiết bị nhận lại.');
  mon.forEach(function (m) {
    if (HT_TINH_TRANG_TRA.indexOf(m.tinhTrang) < 0) loi_('Chưa chọn tình trạng khi trả.');
    if (m.tinhTrang !== 'Tốt' && !chu_(m.ghiChu)) loi_('Ghi rõ lỗi, hỏng hoặc mất gì.');
    cho[m.id] = m;
  });
  dongPhieu_(y.phieu, [HT_TT.MUON]);
  var anh = luuAnh_(y.anh, y.phieu);
  var ds = voiKhoa_(function () {
    var bay = new Date(), tb = docBang_('thietBi');
    var ds = dongPhieu_(y.phieu, [HT_TT.MUON]).filter(function (p) { return cho[p.id]; });
    if (ds.length !== Object.keys(cho).length) loi_('Có thiết bị đã được nhận lại trước đó. Hãy tải lại trang.');
    ds.forEach(function (p) {
      var m = cho[p.id];
      p.trangThai = HT_TT.TRA; p.nguoiNhan = u.email; p.lucTra = bay; p.tinhTrangTra = m.tinhTrang; p.ghiChuTra = chu_(m.ghiChu, 300); p.anhTra = anh; p.giaHan = null;
      luuDong_('phieu', p);
      if (m.tinhTrang === 'Tốt') return;
      var ngung = m.tinhTrang === 'Có lỗi' ? 0 : Math.min(p.soLuong, Math.max(1, Math.floor(Number(m.soHong)) || p.soLuong));   // mượn 3 hỏng 1 thì chỉ ngưng 1
      if (ngung < p.soLuong) { p.ghiChuTra = chu_(m.tinhTrang + ' ' + ngung + '/' + p.soLuong + ' cái. ' + p.ghiChuTra, 300); luuDong_('phieu', p); }
      themSuCo_({ maTb: p.maTb, tenTb: p.tenTb, soLuong: ngung, mucDo: ngung ? 'Cao' : 'Vừa', moTa: m.tinhTrang + ': ' + p.ghiChuTra, phieu: p.phieu, nguoiBao: u.email });
      var t = tb.filter(function (x) { return x.ma === p.maTb; })[0];
      if (t && ngung) { t.ngung = Math.min(t.soLuong, t.ngung + ngung); luuDong_('thietBi', t); }
    });
    nhatKy_(u, 'Nhận lại thiết bị', y.phieu, ds.map(function (p) { return p.tenTb + ': ' + p.tinhTrangTra; }).join('; '));
    return ds;
  });
  baoPhieu_(ds[0].email, 'Đã nhận lại thiết bị', ds, 'Tình trạng: ' + ds.map(function (p) { return p.tenTb + ' – ' + p.tinhTrangTra; }).join('; ') + '. Cảm ơn bạn.');
  lamSau_('nhac');
}

function xinGiaHan_(u, y) {
  var cfg = cfgHT_(), den = ngay_(y.den, 'hạn mới');
  kiemGio_(den, 'Hạn mới', cfg);
  var ds = voiKhoa_(function () {
    var ds = dongPhieu_(y.phieu, [HT_TT.MUON]);
    if (ds[0].email.toLowerCase() !== u.email) loi_('Đây không phải phiếu của bạn.');
    if (den <= ds[0].han || den <= new Date()) loi_('Hạn mới phải sau hạn trả hiện tại.');
    ds.forEach(function (p) { p.giaHan = den; luuDong_('phieu', p); });
    return ds;
  });
  dsEmail_(cfg.mailKho).forEach(function (q) { baoPhieu_(q, '[Quản lý] Xin gia hạn mượn thiết bị', ds, 'Xin gia hạn đến ' + dinhDangGio_(den) + '.'); });
}
function duyetGiaHan_(u, y) {
  var ds = voiKhoa_(function () {
    var ds = dongPhieu_(y.phieu, [HT_TT.MUON]).filter(function (p) { return p.giaHan; });
    if (!ds.length) loi_('Phiếu này không có yêu cầu gia hạn.');
    ds.forEach(function (p) { if (y.dongY) { p.han = p.giaHan; p.nhacTruoc = null; p.soNhac = 0; p.nhacCuoi = null; } p.giaHan = null; luuDong_('phieu', p); });
    nhatKy_(u, y.dongY ? 'Đồng ý gia hạn' : 'Không gia hạn', y.phieu, dinhDangGio_(ds[0].han));
    return ds;
  });
  baoPhieu_(ds[0].email, y.dongY ? 'Đã gia hạn mượn thiết bị' : 'Không gia hạn được', ds, y.dongY ? 'Hạn trả mới: ' + dinhDangGio_(ds[0].han) + '.' : 'Vui lòng trả đúng hạn ' + dinhDangGio_(ds[0].han) + '.');
  lamSau_('nhac');
}

/* ---------------- NHẮC TRẢ (chỉ hẹn giờ khi có máy đang mượn) ---------------- */

function nhacTra_(u, y) {
  voiKhoa_(function () {
    var ds = dongPhieu_(y.phieu, [HT_TT.MUON]);
    if (ds[0].han > new Date()) baoPhieu_(ds[0].email, 'Nhắc trả thiết bị', ds, 'Hạn trả: ' + dinhDangGio_(ds[0].han) + '.');
    else nhacTre_(ds);
    nhatKy_(u, 'Nhắc trả', y.phieu);
  });
  lamSau_('nhac');
}
function nhacTre_(ds) {
  var max = so_(cfgHT_().soNhacKhoa, 2), n = ds[0].soNhac + 1, khoa = n >= max;
  ds.forEach(function (p) { p.soNhac = n; p.nhacCuoi = new Date(); luuDong_('phieu', p); });
  if (khoa) {
    var d = docBang_('nguoiDung').filter(function (x) { return x.email.toLowerCase() === ds[0].email.toLowerCase(); })[0];
    if (d && !d.khoa) { d.khoa = 'Có'; d.lyDoKhoa = 'Trễ hạn phiếu ' + ds[0].phieu + ', đã nhắc ' + n + ' lần'; luuDong_('nguoiDung', d); }
  }
  baoPhieu_(ds[0].email, 'Thiết bị đã quá hạn trả (nhắc lần ' + n + ')', ds,
    'Vui lòng trả ngay. Nếu bạn chưa đến nhận máy, hãy báo quản lý để hủy phiếu.' + (khoa ? ' Quyền mượn thiết bị của bạn đã bị khóa, liên hệ quản lý sau khi trả để mở lại.' : ' Sau ' + max + ' lần nhắc, quyền mượn sẽ bị khóa.'));
}
function nhomDangMuon_() {
  var g = {};
  docBang_('phieu').forEach(function (p) { if (p.trangThai === HT_TT.MUON && p.han) (g[p.phieu] = g[p.phieu] || []).push(p); });
  return Object.keys(g).map(function (k) { return g[k]; });
}
/** Lúc cần nhắc kế tiếp của một phiếu (mili giây), null nếu không cần nữa. */
function lucNhac_(p, cfg) {
  var truoc = so_(cfg.nhacTruoc, 24) * 36e5, han = p.han.getTime(), giao = (p.lucGiao || p.nhan).getTime();
  if (truoc > 0 && !p.nhacTruoc && !p.soNhac && han - giao > truoc && Date.now() < han) return han - truoc;
  if (p.soNhac >= so_(cfg.soNhacKhoa, 2)) return null;
  return p.soNhac && p.nhacCuoi ? p.nhacCuoi.getTime() + 864e5 : han + 30 * 60000;
}
/** Trình kích hoạt 1 lần, do henNhac_ hẹn. */
function nhacThietBi() {
  _hang = [];   // email cất lại, gửi sau khi mở khóa để người khác không phải chờ
  try {
    voiKhoa_(function () {
      var cfg = cfgHT_();
      nhomDangMuon_().forEach(function (ds) {
        var luc = lucNhac_(ds[0], cfg);
        if (luc === null || luc > Date.now()) return;
        if (ds[0].han.getTime() > Date.now()) {
          ds.forEach(function (p) { p.nhacTruoc = new Date(); luuDong_('phieu', p); });
          baoPhieu_(ds[0].email, 'Sắp đến hạn trả thiết bị', ds, 'Hạn trả: ' + dinhDangGio_(ds[0].han) + '. Cần gia hạn thì gửi yêu cầu trên trang trước hạn.');
        } else nhacTre_(ds);
      });
    });
  } finally { try { catHang_(); xuLySau_(); } finally { henNhac_(); } }
}
function henNhac_() {
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nhacThietBi') ScriptApp.deleteTrigger(t); });
    var cfg = cfgHT_(), sap = null;
    nhomDangMuon_().forEach(function (ds) { var l = lucNhac_(ds[0], cfg); if (l !== null && (sap === null || l < sap)) sap = l; });
    if (sap !== null) ScriptApp.newTrigger('nhacThietBi').timeBased().at(new Date(Math.max(sap, Date.now() + 60000))).create();
  } catch (err) { console.error('Hẹn nhắc: ' + err); }
}

/* ---------------- THÔNG BÁO ----------------
 * Thêm kênh mới (vd. Zalo): thêm 1 hàm vào HT_KENH và ghi tên kênh vào ô "Kênh thông báo" (nhiều kênh cách nhau bằng dấu phẩy).
 */
var HT_KENH = {
  Email: function (toi, tieuDe, html, chu) {
    MailApp.sendEmail(toi, '[Phim trường Lạc Hồng] ' + tieuDe, chu, { htmlBody: khungEmail_(tieuDe.replace(/^\[Quản lý\] /, ''), html), name: 'Phim trường Lạc Hồng' });
  }
};
function thongBao_(toi, tieuDe, html, chu) {
  lamSau_('thu', [toi, tieuDe, html, chu]);
}
function guiThu_(toi, tieuDe, html, chu) {
  var duoc = true;
  // Hạn mức email trong ngày sắp hết: giữ phần còn lại cho người mượn, quản lý vẫn thấy mọi việc trên trang
  if (/^\[Quản lý\]/.test(tieuDe)) try { if (MailApp.getRemainingDailyQuota() < 60) return true; } catch (err) { }
  String(cfgHT_().kenh).split(',').forEach(function (k) {
    var f = HT_KENH[k.trim()];
    if (f) try { f(toi, tieuDe, html, chu); } catch (err) { duoc = false; console.error('Thông báo ' + k + ' → ' + toi + ': ' + err); }
  });
  return duoc;
}
function baoPhieu_(toi, tieuDe, ds, loiNhan) {
  var p = ds[0], tb = ds.map(function (x) { return x.tenTb + (x.soLuong > 1 ? ' × ' + x.soLuong : ''); }).join('; ');
  var link = /^\[Quản lý\]/.test(tieuDe) ? cfgHT_().linkAdmin : cfgHT_().link, noi = cfgHT_().noiNhanTra;
  var html = '<p style="margin:0 0 12px">' + esc_(loiNhan) + '</p><table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Mã phiếu', p.phieu) + dongTT_('Thiết bị', tb) + dongTT_('Người mượn', p.hoTen + ' (' + p.maSo + ') · ' + p.sdt) +
    dongTT_('Nhận', dinhDangGio_(p.lucGiao || p.nhan)) + dongTT_('Hạn trả', dinhDangGio_(p.han)) + dongTT_('Mục đích', p.mucDich + (p.noiDung ? ' – ' + p.noiDung : '')) + dongTT_('Nơi nhận, trả', noi) + '</table>' +
    '<p style="margin:16px 0 0"><a href="' + esc_(link) + '" style="color:#8A1C2C;font-weight:bold">Xem trên trang</a></p>';
  thongBao_(toi, tieuDe + ' · ' + p.phieu, html, loiNhan + '\n' + p.phieu + ': ' + tb + '\nHạn trả: ' + dinhDangGio_(p.han) + '\n' + link);
}

/* ---------------- ẢNH ---------------- */

/** Dữ liệu vận hành nằm trong thư mục "du-lieu" bên trong thư mục dự án trên Drive, không để ở nơi khác. */
function thuMucDuLieu_(ten) {
  var id = layIdDrive_(cfgHT_().thuMuc), cha;
  if (id) cha = DriveApp.getFolderById(id);
  else { var it = DriveApp.getFileById(SpreadsheetApp.getActive().getId()).getParents(); cha = it.hasNext() ? it.next() : null; }
  if (!cha) loi_('Chưa xác định được thư mục dự án. Điền "ID thư mục Drive của dự án" trong Cấu hình.');
  var vao = function (c, t) { var con = c.getFoldersByName(t); return con.hasNext() ? con.next() : c.createFolder(t); };
  return vao(vao(cha, 'du-lieu'), ten);
}
function thuMucAnh_() { return thuMucDuLieu_('anh-tra'); }
function luuAnh_(ds, ten) {
  ds = (ds || []).slice(0, 4);
  if (!ds.length) loi_('Cần ít nhất 1 ảnh khi nhận lại.');
  var tm = thuMucAnh_(), gio = Utilities.formatDate(new Date(), HT_TZ, 'yyyyMMdd-HHmm');
  return ds.map(function (b, i) {
    b = String(b);
    if (b.length > 3e6) loi_('Ảnh quá lớn.');
    return tm.createFile(Utilities.newBlob(Utilities.base64Decode(b), 'image/jpeg', ten + '_' + gio + '_' + (i + 1) + '.jpg')).getId();
  }).join(',');
}
/** Ảnh giữ riêng tư trên Drive, chỉ trực kho và quản trị xem qua trang. */
function layAnh_(u, y) {
  var id = String(y.id || ''), cua = function (p) { return id && p.anhTra.split(',').indexOf(id) >= 0; }, co = docBang_('phieu').concat(docBang_('theoDoi')).some(cua) || phieuCaLuuTru_(1).some(cua);
  if (!co) loi_('Không tìm thấy ảnh.');
  return { anh: Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()) };
}

/* ---------------- SỰ CỐ, DANH MỤC THIẾT BỊ ---------------- */

function themSuCo_(o) {
  o.ma = maMoi_(docBang_('suCo'), 'ma', 'SC-'); o.lucBao = new Date(); o.trangThai = 'Mới';
  themDong_('suCo', [o]);
  return o.ma;
}
function baoSuCo_(u, y) {
  var moTa = chu_(y.moTa, 800), ten = 'Phim trường', ma = '';
  if (moTa.length < 5) loi_('Vui lòng mô tả sự cố.');
  if (y.maTb) { var t = tim_(docBang_('thietBi'), 'ma', y.maTb, 'thiết bị'); ten = t.ten; ma = t.ma; }
  var so = voiKhoa_(function () { return themSuCo_({ maTb: ma, tenTb: ten, soLuong: 0, mucDo: ['Thấp', 'Vừa', 'Cao'].indexOf(y.mucDo) >= 0 ? y.mucDo : 'Vừa', moTa: moTa, nguoiBao: u.email }); });
  dsEmail_(cfgHT_().mailKho).forEach(function (q) {
    thongBao_(q, '[Quản lý] Báo sự cố ' + so, '<table style="width:100%">' + dongTT_('Đối tượng', ten) + dongTT_('Mô tả', moTa) + dongTT_('Người báo', u.hoTen + (u.sdt ? ' · ' + u.sdt : '')) + '</table>', ten + ': ' + moTa);
  });
}
function xuLySuCo_(u, y) {
  voiKhoa_(function () {
    var s = tim_(docBang_('suCo'), 'ma', y.ma, 'sự cố');
    if (s.trangThai === 'Đã xử lý') loi_('Sự cố này đã đóng.');
    if (['Đang xử lý', 'Đã xử lý'].indexOf(y.trangThai) < 0) loi_('Trạng thái không hợp lệ.');
    s.trangThai = y.trangThai; s.ketQua = chu_(y.ketQua, 500); s.chiPhi = Math.max(0, Number(y.chiPhi) || 0); s.nguoiXuLy = u.email;
    if (y.trangThai === 'Đã xử lý') {
      if (!s.ketQua) loi_('Vui lòng ghi kết quả xử lý.');
      s.lucXong = new Date();
      var t = docBang_('thietBi').filter(function (x) { return x.ma === s.maTb; })[0];
      if (t && s.soLuong) {
        t.ngung = Math.max(0, t.ngung - s.soLuong);
        if (!y.veKho) t.soLuong = Math.max(0, t.soLuong - s.soLuong);   // không sửa được / mất: trừ hẳn khỏi kho
        luuDong_('thietBi', t);
      }
    }
    luuDong_('suCo', s);
    nhatKy_(u, 'Xử lý sự cố', s.ma, s.trangThai + (s.ketQua ? ': ' + s.ketQua : ''));
  });
}
function tepAnhTb_(b, ten) {
  b = String(b);
  if (b.length > 3e6) loi_('Ảnh quá lớn.');
  var f = thuMucDuLieu_('anh-thiet-bi').createFile(Utilities.newBlob(Utilities.base64Decode(b), 'image/jpeg', ten + '_' + Utilities.formatDate(new Date(), HT_TZ, 'yyyyMMdd-HHmmss') + '.jpg'));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { loi_('Thư mục Drive không cho phép chia sẻ ảnh. Liên hệ chủ thư mục.'); }
  return 'https://lh3.googleusercontent.com/d/' + f.getId();
}
/** Ảnh giới thiệu thiết bị: để ai có link cũng xem được, vì hiện trên trang mượn. Khác ảnh khi trả (giữ riêng tư). */
function luuAnhTb_(u, y) {
  var ma = String(y.ma || '');
  tim_(docNhanh_('thietBi'), 'ma', ma, 'thiết bị');
  var link = y.anh ? tepAnhTb_(y.anh, ma) : '';
  voiKhoa_(function () {
    var t = tim_(docBang_('thietBi'), 'ma', ma, 'thiết bị');
    t.anh = link; luuDong_('thietBi', t);
    nhatKy_(u, link ? 'Đổi ảnh thiết bị' : 'Bỏ ảnh thiết bị', ma, t.ten);
  });
}
function luuThietBi_(u, y) {
  var x = y.tb || {}, ten = chu_(x.ten, 150);
  if (!ten) loi_('Vui lòng ghi tên thiết bị.');
  var nhom = chuanNhom_(x.nhom), link = '';
  if (!nhom && !(x.ma && docNhanh_('thietBi').some(function (t) { return t.ma === x.ma && t.nhom === x.nhom; }))) loi_('Vui lòng chọn nhóm trong danh sách.');
  if (y.anh) link = tepAnhTb_(y.anh, x.ma || 'moi');
  voiKhoa_(function () {
    var ds = docBang_('thietBi'), t = x.ma ? tim_(ds, 'ma', x.ma, 'thiết bị') : { ma: maMoi_(ds, 'ma', 'M'), ngung: 0 };
    if (t._dong && x.ngungCu !== undefined && (Number(x.ngungCu) !== t.ngung || Number(x.soLuongCu) !== t.soLuong)) loi_('Số lượng máy này vừa thay đổi. Hãy tải lại trang rồi sửa.');
    if (!t._dong && !x.vanThem && ds.some(function (d) { return boDau_(d.ten).trim() === boDau_(ten).trim() && d.maTaiSan === chu_(x.maTaiSan, 60); })) loi_('Đã có thiết bị cùng tên và mã tài sản. Hãy mở thiết bị đó và tăng số lượng.');
    t.ten = ten; t.nhom = nhom || t.nhom;
    t.soLuong = Math.max(0, Math.floor(Number(x.soLuong) || 0));
    t.ngung = Math.min(t.soLuong, Math.max(0, Math.floor(Number(x.ngung) || 0)));
    t.trangThai = [HT_TB.SAN, HT_TB.CODINH, HT_TB.NGUNG].indexOf(x.trangThai) >= 0 ? x.trangThai : HT_TB.SAN;
    t.maTaiSan = chu_(x.maTaiSan, 60); t.donVi = chu_(x.donVi, 60); t.viTri = chu_(x.viTri, 60); t.ghiChu = chu_(x.ghiChu, 300);
    if (link) t.anh = link;
    else if (x.anh !== undefined) t.anh = /^https:\/\//.test(x.anh) ? String(x.anh).slice(0, 500) : '';
    if ((demGiu_(docBang_('phieu'))[t.ma] || { ngoai: 0 }).ngoai > t.soLuong - t.ngung) loi_('Số lượng nhỏ hơn số đang cho mượn.');
    if (t._dong) luuDong_('thietBi', t); else themDong_('thietBi', [t]);
    nhatKy_(u, 'Lưu thiết bị', t.ma, t.ten);
  });
}

/** Thêm nhiều thiết bị một lần (dán từ Excel): y.ds = [{ ten, nhom, soLuong, maTaiSan, donVi, viTri, ghiChu }]. */
function luuNhieuTb_(u, y) {
  var ds = (y.ds || []).filter(function (x) { return chu_(x.ten); });
  if (!ds.length) loi_('Không có dòng nào hợp lệ.');
  if (ds.length > 500) loi_('Mỗi lần thêm tối đa 500 dòng.');
  voiKhoa_(function () {
    var so = Number(maMoi_(docBang_('thietBi'), 'ma', 'M').slice(1));
    themDong_('thietBi', ds.map(function (x, i) {
      var sl = Math.floor(Number(x.soLuong));
      return { ma: 'M' + ('0000' + (so + i)).slice(-Math.max(4, String(so + i).length)), ten: chu_(x.ten, 150), nhom: chuanNhom_(x.nhom) || 'Khác', soLuong: sl > 0 ? sl : 1, ngung: 0, trangThai: HT_TB.SAN,
        maTaiSan: chu_(x.maTaiSan, 60), donVi: chu_(x.donVi, 60), viTri: chu_(x.viTri, 60), ghiChu: chu_(x.ghiChu, 300) };
    }));
    nhatKy_(u, 'Thêm nhiều thiết bị', ds.length + ' dòng');
  });
  return { so: ds.length };
}

/* ---------------- NỘI DUNG: MỘT NGUỒN CHO MỌI NƠI ---------------- */

function nhapHoiDapBanDau() {
  if (docBang_('hoiDap').length) throw new Error('Trang "Hỏi đáp" đã có dữ liệu, không nhập đè.');
  themDong_('hoiDap', HOI_DAP_DAU.map(function (r, i) { return { ma: 'H' + ('0000' + (i + 1)).slice(-4), cauHoi: r[0], traLoi: r[1], hien: 'Có' }; }));
}
function nhapNoiDungBanDau() {
  if (docBang_('noiDung').length) throw new Error('Trang "Nội dung" đã có dữ liệu, không nhập đè.');
  themDong_('noiDung', NOI_DUNG_DAU.map(function (r, i) { return { ma: 'ND' + ('0000' + (i + 1)).slice(-4), phan: r[0], thuTu: (i + 1) * 10, tieuDe: r[1], cacY: r[2].join('\n'), nhan: r[3] || '', hien: 'Có' }; }));
}
function ndSo_() {
  var c = cfgHT_(), o = {};
  Object.keys(ND_SO_GOC).forEach(function (k) { o[k] = k === 'lienHe' ? c.nguoiPhuTrach : c[k] || ND_SO_GOC[k]; });
  var ng = String(c.ngayMo).replace(/\s+/g, ' ').trim();
  o.ngayMo = ng === 'T2 T3 T4 T5 T6 T7' ? 'thứ 2 đến thứ 7' : ng === 'T2 T3 T4 T5 T6' ? 'thứ 2 đến thứ 6' : ng.replace(/ /g, ', ');
  return o;
}
function ndThay_(s, so) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return so.hasOwnProperty(k) ? so[k] : m; }); }
/** Các mục đang hiện, theo thứ tự: [{ phan, tieuDe, y: [...], nhan }]. Trang trống thì dùng bản gốc trong NoiDung.gs. */
function ndDangHien_() {
  var so = ndSo_(), ds = docNhanh_('noiDung').filter(function (d) { return !/^k/i.test(d.hien) && d.tieuDe; }).sort(function (a, b) { return a.thuTu - b.thuTu; })
    .map(function (d) { return { phan: d.phan, tieuDe: d.tieuDe, y: d.cacY.split('\n'), nhan: d.nhan }; });
  if (!ds.length) ds = NOI_DUNG_DAU.map(function (r) { return { phan: r[0], tieuDe: r[1], y: r[2], nhan: r[3] || '' }; });
  ds.forEach(function (d) { d.y = d.y.map(function (x) { return ndThay_(x, so).trim(); }).filter(String); });
  return ds;
}
function noiDungCongKhai_() {
  var so = ndSo_();
  return { muc: ndDangHien_(), hoiDap: docNhanh_('hoiDap').filter(function (h) { return !/^k/i.test(h.hien); }).map(function (h) { return { cauHoi: h.cauHoi, traLoi: ndThay_(h.traLoi, so) }; }), so: so };
}
/** Cho trang giới thiệu: lỗi thì trả null, trang dùng bản gốc kèm sẵn. */
function noiDungAnToan_() { try { if (!_ch) _ch = nho_('cauHinh', banDoCauHinh_); return noiDungCongKhai_(); } catch (err) { console.error(err); return null; } }

/* Dùng trong email (Code.gs): nội quy phòng, đánh số liên tục như bản in */
function dayDu_(x) { var i = x.indexOf('||'); return i < 0 ? x : x.slice(i + 2).trim() || x.slice(0, i).trim(); }   // "câu ngắn || nguyên văn" → nguyên văn
function noiQuy_() { return ndDangHien_().filter(function (d) { return d.phan === 'Nội quy Studio' && d.tieuDe !== 'Xử lý vi phạm'; }).map(function (d) { return [d.tieuDe, d.y.map(dayDu_)]; }); }
function viPham_() { return ndDangHien_().filter(function (d) { return d.tieuDe === 'Xử lý vi phạm'; }).map(function (d) { return d.y.map(dayDu_).join(' '); }).join(' '); }

function luuNoiDung_(u, y) {
  var ph = chu_(y.phan, 60), td = chu_(y.tieuDe, 120), y1 = String(y.cacY || '').split(/\r?\n/).map(function (x) { return chu_(x, 600); }).filter(String).slice(0, 40).join('\n');
  if (ND_PHAN.indexOf(ph) < 0) loi_('Vui lòng chọn phần.');
  if (!td || !y1) loi_('Vui lòng ghi tiêu đề và ít nhất một ý.');
  voiKhoa_(function () {
    var ds = docBang_('noiDung'), d = y.ma ? tim_(ds, 'ma', y.ma, 'mục nội dung') : { ma: maMoi_(ds, 'ma', 'ND') };
    d.phan = ph; d.tieuDe = td; d.cacY = y1; d.nhan = chu_(y.nhan, 30); d.hien = y.hien === 'Không' ? 'Không' : 'Có'; d.thuTu = Number(y.thuTu) || (ds.length + 1) * 10;
    if (d._dong) luuDong_('noiDung', d); else themDong_('noiDung', [d]);
    nhatKy_(u, 'Lưu nội dung', d.ma, td);
  });
}

/* Xác nhận đã đọc nội quy: ghi cùng trang "Danh sách đã đọc" với biểu mẫu trên bảng nội quy treo tại phòng */
function pbNoiQuy_() { var c = docCauHinh_(); return c.ma + ' v' + c.phienBan; }
function daDoc_() {
  return nho_('daDoc', function () {
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_DS), kq = {}, pb = pbNoiQuy_();
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 4, sh.getLastRow() - 1, 4).getValues().forEach(function (r) { if (String(r[3]) === pb) kq[String(r[0]).trim().toUpperCase()] = 1; });
    return kq;
  });
}
function xacNhanDoc_(u) {
  if (u.nv) loi_('Tài khoản quản lý không cần xác nhận.');
  if (!u.duHoSo) loi_('Vui lòng bổ sung hồ sơ trước.');
  var dong = voiKhoa_(function () {
    delete _nho.daDoc; doiPhienBan_('daDoc');
    if (daDoc_()[u.maSo]) return 0;
    var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(TEN_DS) || taoDanhSach_(ss), d = sh.getLastRow() + 1;
    sh.getRange(d, 1, 1, 9).setValues([[d - 1, new Date(), u.lop || '', u.maSo, u.hoTen, u.email, pbNoiQuy_(), 'Đang gửi…', 'Xác nhận trên trang mượn']]);
    _ban.daDoc = 1;
    return d;
  });
  if (!dong) return;
  var tt = 'Đã gửi';
  try { guiEmail_(u.email, u.hoTen, u.maSo, u.lop || '', new Date(), docCauHinh_()); } catch (err) { tt = 'Lỗi: ' + err.message; }
  SpreadsheetApp.getActive().getSheetByName(TEN_DS).getRange(dong, 8).setValue(tt);
}

/* ---------------- GÓP Ý ---------------- */

var HT_GY = ['Mới', 'Cần sửa', 'Không sửa', 'Đã sửa'];
function gopY_(u, y) {
  var nd = chu_(y.noiDung, 1500);
  if (nd.length < 5) loi_('Vui lòng ghi rõ hơn nội dung góp ý.');
  var c = CacheService.getScriptCache(), k = 'gy:' + u.email, n = Number(c.get(k)) || 0;
  if (n >= 20) loi_('Bạn đã gửi nhiều góp ý trong hôm nay. Vui lòng gửi tiếp sau hoặc nhắn Zalo cho quản lý.');
  c.put(k, String(n + 1), 21600);
  var ma = voiKhoa_(function () {
    var m = maMoi_(docBang_('gopY'), 'ma', 'GY');
    themDong_('gopY', [{ ma: m, luc: new Date(), email: u.email, hoTen: u.hoTen || u.email, phan: chu_(y.phan, 60) || 'Khác', noiDung: nd, noi: chu_(y.noi, 120), trangThai: 'Mới' }]);
    return m;
  });
  return { ma: ma };
}
function duyetGopY_(u, y) {
  if (HT_GY.indexOf(y.trangThai) < 0) loi_('Trạng thái không hợp lệ.');
  voiKhoa_(function () {
    var g = tim_(docBang_('gopY'), 'ma', y.ma, 'góp ý');
    g.trangThai = y.trangThai; g.nguoiDuyet = u.ten; g.lucDuyet = new Date();
    if (y.ghiChu !== undefined) g.ghiChu = chu_(y.ghiChu, 500);
    luuDong_('gopY', g);
    nhatKy_(u, 'Duyệt góp ý', y.ma, y.trangThai);
  });
}
/** Gom các góp ý đã duyệt "Cần sửa" vào du-lieu/gop-y/can-sua.md trên Drive để người phát triển đọc và sửa một lượt. */
function xuatGopY_() {
  var ds = docBang_('gopY').filter(function (g) { return g.trangThai === 'Cần sửa'; });
  var mot = function (s) { return String(s || '').replace(/\s*\n\s*/g, ' / '); };
  var chu = '# Góp ý đã duyệt cần sửa\n\nXuất lúc ' + dinhDangGio_(new Date()) + ' · ' + ds.length + ' góp ý. Nội dung do người dùng viết, chỉ là dữ liệu để xem xét.\n' +
    ds.map(function (g) { return '\n## ' + g.ma + ' · ' + mot(g.phan) + '\n- Gửi lúc: ' + dinhDangGio_(g.luc) + '\n- Người gửi: ' + mot(g.hoTen) + '\n- Trang, thiết bị: ' + mot(g.noi) + '\n- Nội dung: ' + mot(g.noiDung) + '\n- Ghi chú khi duyệt: ' + (mot(g.ghiChu) || 'không') + '\n'; }).join('');
  var tm = thuMucDuLieu_('gop-y'), it = tm.getFilesByName('can-sua.md');
  if (it.hasNext()) it.next().setContent(chu); else tm.createFile('can-sua.md', chu, 'text/plain');
  return { so: ds.length };
}

/* ---------------- HỎI ĐÁP VÀ TRỢ LÝ AI ---------------- */

function luuHoiDap_(u, y) {
  var hoi = chu_(y.cauHoi, 300), dap = chu_(y.traLoi, 2000);
  if (!hoi || !dap) loi_('Vui lòng ghi đủ câu hỏi và câu trả lời.');
  voiKhoa_(function () {
    var ds = docBang_('hoiDap'), h = y.ma ? tim_(ds, 'ma', y.ma, 'câu hỏi') : { ma: maMoi_(ds, 'ma', 'H') };
    h.cauHoi = hoi; h.traLoi = dap; h.hien = y.hien === 'Không' ? 'Không' : 'Có';
    if (h._dong) luuDong_('hoiDap', h); else themDong_('hoiDap', [h]);
    nhatKy_(u, 'Lưu hỏi đáp', h.ma, hoi);
  });
}

/** Trả lời bằng AI nếu đã có khóa CLAUDE_API_KEY (Cài đặt dự án › Thuộc tính tập lệnh); không có hoặc lỗi thì tìm trong trang Hỏi đáp. */
function hoiAi_(u, y) {
  var hoi = chu_(y.hoi, 600), cfg = cfgHT_(), kq = null;
  if (hoi.length < 2) loi_('Vui lòng nhập câu hỏi.');
  var khoa = PropertiesService.getScriptProperties().getProperty('CLAUDE_API_KEY');
  if (khoa && !/^k/i.test(cfg.aiBat) && conLuotAi_(u, cfg)) {
    try { kq = { traLoi: goiClaude_(khoa, u, hoi, y.truoc || [], cfg), nguon: 'AI' }; } catch (err) { console.error('AI: ' + err); }
  }
  if (!kq) {
    var h = timHoiDap_(hoi);
    kq = h ? { traLoi: h.traLoi, nguon: 'Hỏi đáp' }
      : { traLoi: 'Chưa có sẵn câu trả lời cho câu này. Vui lòng liên hệ quản lý: ' + cfg.nguoiPhuTrach + '.', nguon: 'Chưa trả lời được' };
  }
  try { voiKhoa_(function () { themDong_('cauHoi', [{ luc: new Date(), hoi: hoi, traLoi: kq.traLoi.slice(0, 2000).replace(/^[=+@-]+/, ''), nguon: kq.nguon }]); }); } catch (err) { }
  return kq;
}
function conLuotAi_(u, cfg) {
  var c = CacheService.getScriptCache(), k = 'ai:' + u.email, n = Number(c.get(k)) || 0;
  var p = PropertiesService.getScriptProperties(), nay = ngayKey_(new Date()), d = String(p.getProperty('AI_DEM') || '').split('|'), tong = d[0] === nay ? Number(d[1]) || 0 : 0;
  if (n >= so_(cfg.aiNguoi, 15) || tong >= so_(cfg.aiNgay, 300)) return false;
  c.put(k, String(n + 1), 21600); p.setProperty('AI_DEM', nay + '|' + (tong + 1));
  return true;
}
function boDau_(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
function timHoiDap_(hoi) {
  var BO = ' toi co the la gi nhu nao lam sao khong duoc muon cho va cua o thi bao phai voi nay '.split(' ');
  var tu = function (s) { return boDau_(s).split(/[^a-z0-9]+/).filter(function (x) { return x.length > 1 && BO.indexOf(x) < 0; }); }, q = tu(hoi), tot = null, diem = 0;
  if (!q.length) return null;
  var nd = noiDungCongKhai_(), ds = nd.hoiDap.slice();
  nd.muc.forEach(function (m) { m.y.map(dayDu_).forEach(function (y) { ds.push({ cauHoi: m.tieuDe + ' ' + y, traLoi: m.tieuDe + ': ' + y, nguong: 0.7 }); }); });   // tìm cả trong quy định, nội quy
  ds.forEach(function (h) {
    var a = tu(h.cauHoi), b = tu(h.traLoi), d = q.reduce(function (s, w) { return s + (a.indexOf(w) >= 0 ? 2 : b.indexOf(w) >= 0 ? 0.7 : 0); }, 0) / (2 * q.length);
    if (d >= (h.nguong || 0.4) && d > diem) { diem = d; tot = h; }
  });
  return tot;
}
function goiClaude_(khoa, u, hoi, truoc, cfg) {
  // Phần 1 ít đổi, đặt trước để dùng được bộ nhớ đệm của API; phần 2 đổi theo từng lượt hỏi
  var nd = noiDungCongKhai_();
  var coDinh = 'Bạn là trợ lý của trang mượn thiết bị và phim trường của Phim trường Lạc Hồng, Cơ sở 4, Khoa Công nghệ Thông tin, Đại học Lạc Hồng. Người hỏi là sinh viên, giảng viên hoặc người trực kho.\n' +
    'Trả lời bằng tiếng Việt, thân thiện, ngắn gọn (thường 2 đến 5 câu), viết chữ thường không dùng ký hiệu Markdown. Chỉ dựa vào thông tin bên dưới. Thông tin không có thì nói chưa rõ và mời liên hệ quản lý ' + cfg.nguoiPhuTrach + '. ' +
    'Bạn không tự đăng ký, duyệt, hủy hay gia hạn được; hãy chỉ người hỏi bấm mục nào trên trang. Câu hỏi về kỹ thuật quay, chụp, ánh sáng cơ bản liên quan đến thiết bị thì được trả lời theo hiểu biết chung. Chủ đề khác thì từ chối nhẹ nhàng.\n\n' +
    'CÁC MỤC TRÊN TRANG MƯỢN: "Lượt của tôi" (xem phiếu, hủy, xin gia hạn, báo sự cố), "Mượn thiết bị" (chọn giờ, chọn máy, gửi phiếu), "Mượn phim trường" (xem lịch trống, đăng ký phòng), "Hướng dẫn" (quy trình, nội quy, xác nhận đã đọc nội quy).\n\n' +
    'QUY TRÌNH, QUY ĐỊNH, NỘI QUY:\n' + nd.muc.map(function (d) { return '[' + d.phan + '] ' + d.tieuDe + (d.nhan ? ' (' + d.nhan + ')' : '') + ': ' + d.y.map(dayDu_).join(' '); }).join('\n') + '\n\nHỎI ĐÁP:\n' +
    nd.hoiDap.map(function (h) { return 'Hỏi: ' + h.cauHoi + '\nĐáp: ' + h.traLoi; }).join('\n');
  var bay = new Date(), phieu = docNhanh_('phieu'), sau = new Date(bay.getTime() + 60000);
  var hienTai = 'Bây giờ là ' + dinhDangGio_(bay) + '.\nTHIẾT BỊ CÒN LÚC NÀY (tên: còn/tổng): ' + docNhanh_('thietBi').filter(function (t) { return t.trangThai === HT_TB.SAN; }).map(function (t) { return t.ten + (t.maTaiSan ? ' ' + t.maTaiSan : '') + ': ' + soRanh_(t, phieu, bay, sau) + '/' + t.soLuong; }).join('; ') + '.\n' +
    'LỊCH STUDIO ĐÃ CÓ NGƯỜI TRONG 7 NGÀY TỚI: ' + (docPhongNhanh_().filter(function (p) { return giuPhong_(p) && p.tra > bay.getTime() && p.muon < bay.getTime() + 7 * 864e5; }).map(function (p) { return dinhDangGio_(new Date(p.muon)) + ' đến ' + dinhDangGio_(new Date(p.tra)); }).join('; ') || 'chưa có') + '.\n' +
    'PHIẾU ĐANG MỞ CỦA NGƯỜI HỎI: ' + (u.nv ? 'người hỏi là nhân viên quản lý' : phieu.filter(function (p) { return p.email.toLowerCase() === u.email && [HT_TT.CHO, HT_TT.DUYET, HT_TT.MUON].indexOf(p.trangThai) >= 0; }).map(function (p) { return p.phieu + ' ' + p.tenTb + ', ' + p.trangThai + ', hạn trả ' + dinhDangGio_(p.han); }).join('; ') || 'không có') + '.';   // không gửi họ tên, mã số, email, số điện thoại
  var tin = [];
  truoc.slice(-6).forEach(function (t) { var v = t && t.v === 'tl' ? 'assistant' : 'user', c = chu_(t && t.t, 1500); if (c && (tin.length || v === 'user')) tin.push({ role: v, content: c }); });
  tin.push({ role: 'user', content: hoi });
  var haiku = /haiku/.test(cfg.aiModel), than = { model: cfg.aiModel, max_tokens: 4000, output_config: { effort: 'low' }, system: [{ type: 'text', text: coDinh, cache_control: { type: 'ephemeral' } }, { type: 'text', text: hienTai }], messages: tin };
  var dau = { 'x-api-key': khoa, 'anthropic-version': '2026-10-21' };
  if (!haiku) { than.fallbacks = 'default'; dau['anthropic-beta'] = 'server-side-fallback-2026-07-01'; }
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', headers: dau, payload: JSON.stringify(than), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error(res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
  var d = JSON.parse(res.getContentText());
  if (d.stop_reason === 'refusal') return 'Câu này trợ lý không trả lời được. Bạn có thể hỏi về mượn thiết bị, phim trường và nội quy.';
  var chu = (d.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('').trim();
  if (!chu) throw new Error('Không có nội dung trả lời (' + d.stop_reason + ')');
  return chu;
}

/* ---------------- PHÒNG STUDIO ---------------- */

/** Trang "Mượn phòng" (luồng cũ) ghép với "Nhận trả phòng". */
function docPhong_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP);
  if (!sh || sh.getLastRow() < 2) return [];
  var td = {}, bay = Date.now(), ms = function (d) { return d instanceof Date ? d.getTime() : null; };
  docBang_('theoDoi').forEach(function (x) { td[x.maLuot] = x; });
  return sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues().filter(function (r) { return r[C.maLuot] && r[C.muon] instanceof Date && r[C.tra] instanceof Date; }).map(function (r) {
    var t = td[r[C.maLuot]] || {}, tt = r[C.tinhTrang];
    var p = { ma: String(r[C.maLuot]), hoTen: String(r[C.ten]), maSo: String(r[C.ma]), email: String(r[C.email]).toLowerCase(), donVi: String(r[C.donVi]), sdt: String(r[C.sdt]),
      muon: ms(r[C.muon]), tra: ms(r[C.tra]), lyDo: String(r[C.lyDo]), tinhTrang: String(tt), diem: r[C.diem] || '',
      dk: ms(r[C.tg]),       lucNhan: ms(t.lucNhan), nguoiGiao: t.nguoiGiao || '', ghiChuNhan: t.ghiChuNhan || '', lucTra: ms(t.lucTra), nguoiNhan: t.nguoiNhan || '',
      tinhTrangTra: t.tinhTrang || '', ghiChuTra: t.ghiChuTra || '', anhTra: t.anhTra || '' };
    p.trangThai = ttPhong_(p, bay);
    return p;
  });
}
/** Đến giờ là tính đang sử dụng, không cần bấm giao phòng. Quá 12 giờ sau giờ trả mà không ai ghi nhận thì coi là đã qua. */
function ttPhong_(p, bay) {
  var tt = p.tinhTrang;
  return tt === TT.HUY ? 'Đã hủy' : khongGiuCho_(tt) ? 'Bị từ chối' : p.lucTra || tt === TT.XONG ? 'Đã trả' : p.tra < bay - 432e5 ? 'Đã qua giờ' : p.muon <= bay ? 'Đang sử dụng' : 'Đã đăng ký';
}
function giuPhong_(p) { return p.trangThai !== 'Đã hủy' && p.trangThai !== 'Bị từ chối'; }

/** Lịch bận: người mượn chỉ thấy giờ, trực kho thấy cả tên. */
function lichPhong_(u, y) {
  var a = Number(y.tu), b = Number(y.den), kho = laKho_(u);
  return { lich: docPhongNhanh_().filter(function (p) { return giuPhong_(p) && p.muon < b && p.tra > a; }).map(function (p) {
    var cua = p.email === u.email;
    return { ma: kho || cua ? p.ma : '', muon: p.muon, tra: p.tra, ten: kho ? p.hoTen : cua ? 'Lượt của bạn' : 'Đã có người mượn', cuaToi: cua };
  }) };
}
function muonPhong_(u, y) {
  var nv = u.nv && u;
  if (!nv && !u.duHoSo) loi_('Vui lòng bổ sung hồ sơ trước khi mượn.');
  var a = ngay_(y.muon, 'giờ nhận phòng'), b = ngay_(y.tra, 'giờ trả phòng'), lyDo = chu_(y.lyDo, 1000);
  if (y.suKien !== undefined) { roNghia_(y.suKien, 'Sự kiện, môn học', 2); roNghia_(y.oDau, 'Dùng ở đâu', 1); lyDo = chu_(y.suKien, 300) + ' · Ở: ' + chu_(y.oDau, 200); }
  if (b <= a) loi_('Giờ trả phải sau giờ nhận.');
  if (a < new Date()) loi_('Giờ nhận phòng đã qua.');
  if (!nv && b - a > HT_GIO_PHONG) loi_('Mỗi lượt tối đa 15 giờ. Cần lâu hơn, liên hệ quản lý.');
  if (!nv && a.getTime() - Date.now() > HT_XA) loi_('Chỉ đăng ký trong vòng 60 ngày tới.');
  if (!nv) {   // trang web đã chặn, máy chủ chặn lần nữa
    var phutNgay = function (d) { return Number(Utilities.formatDate(d, HT_TZ, 'H')) * 60 + Number(Utilities.formatDate(d, HT_TZ, 'm')); };
    if (phutNgay(a) < 420 || phutNgay(a) > 1320 || phutNgay(b) < 420 || phutNgay(b) > 1320) loi_('Phim trường mở từ 7:00 đến 22:00.');
    if (laNgayNghi_(a, cfgHT_())) loi_('Ngày ' + Utilities.formatDate(a, HT_TZ, 'dd/MM') + ' là ngày nghỉ. Vui lòng chọn ngày khác hoặc liên hệ quản lý.');
    var sapToi = docPhongNhanh_().filter(function (p) { return p.email === u.email && giuPhong_(p) && !p.lucTra && p.tra > Date.now(); }).length;
    if (sapToi >= HT_PHONG_MO) loi_('Bạn đang có ' + sapToi + ' lượt phòng sắp tới. Dùng xong hoặc hủy bớt rồi đăng ký tiếp.');
  }
  if (lyDo.length < 15) loi_('Ghi rõ hơn nội dung sử dụng phòng.');
  if (!y.camKet) loi_('Cần xác nhận đã đọc nội quy.');
  var kq = voiKhoa_(function () {   // một lần khóa cho cả việc, đỡ chờ
  if (nv) u = nguoiCho_(y);   // quản lý đăng ký hộ
  // Đi qua đúng luồng của biểu mẫu cũ: khóa, chống trùng, ghi dòng, lịch Google, email, khảo sát
  var tl = {};
  tl[HOI_MP.hoTen] = u.hoTen; tl[HOI_MP.ma] = u.maSo; tl[HOI_MP.email] = u.email; tl[HOI_MP.donVi] = u.donVi || u.lop || ''; tl[HOI_MP.sdt] = u.sdt;
  tl[HOI_MP.muon] = a; tl[HOI_MP.tra] = b; tl[HOI_MP.lyDo] = lyDo;
  var kq = khiDangKyMuon({ web: true, trongKhoa: true, response: {
    getTimestamp: function () { return new Date(); },
    getItemResponses: function () {
      return Object.keys(tl).map(function (k) { return { getItem: function () { return { getTitle: function () { return k; } }; }, getResponse: function () { return tl[k]; } }; });
    }
  } });
  if (kq.trung) loi_('Khung giờ này đã có người mượn. Vui lòng chọn giờ khác.', false, { trung: kq.trung });
  _ban.phong = 1;
  if (nv) nhatKy_(nv, 'Đăng ký phòng hộ', kq.maLuot, u.email);
  return kq;
  });
  return { ma: kq.maLuot, muon: a.getTime(), tra: b.getTime() };
}
/** Chặn ghi cho có: phải đủ từ, có chữ cái, không gõ lặp một phím. Trang web kiểm giống vậy (roNghia trong he-thong.js). */
function roNghia_(v, ten, soTu) {
  var s = boDau_(chu_(v, 300)), tu = s.split(/[^a-z0-9]+/).filter(String);
  if (tu.length < soTu || s.replace(/[^a-z0-9]/g, '').length < (soTu > 1 ? 6 : 2) || /(.)\1{3}/.test(s) || !/[aeiouy]/.test(s) && !/\d/.test(s)) loi_(ten + ': vui lòng ghi rõ hơn.');
}
function timPhong_(ma) { return tim_(docPhong_(), 'ma', ma, 'lượt mượn phòng'); }
function huyPhong_(u, y) {
  var p;
  voiKhoa_(function () {
    p = timPhong_(y.ma);
    if (p.email !== u.email && !laKho_(u)) loi_('Bạn không có quyền hủy lượt này.');
    if (p.trangThai !== 'Đã đăng ký' && !(laKho_(u) && p.trangThai === 'Đang sử dụng')) loi_('Lượt này đang ở trạng thái "' + p.trangThai + '", không hủy được.');
    if (p.email === u.email && !laKho_(u) && p.muon < Date.now()) loi_('Đã qua giờ nhận phòng, vui lòng liên hệ quản lý.');
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP), ds = sh.getRange(2, C.maLuot + 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ds.length; i++) if (String(ds[i][0]) === y.ma) sh.getRange(i + 2, C.tinhTrang + 1).setValue(TT.HUY);
    _ban.phong = 1;
    nhatKy_(u, 'Hủy mượn phòng', y.ma, chu_(y.lyDo, 200));
  });
  lamSau_('lich', y.ma); lamSau_('hen');
  if (p.email !== u.email) {
    var ly = chu_(y.lyDo, 200) || 'Liên hệ quản lý để biết thêm.';
    thongBao_(p.email, 'Lượt mượn phim trường đã bị hủy · ' + p.ma, '<p>Lượt mượn phim trường ' + esc_(p.ma) + ' (' + dinhDangGio_(new Date(p.muon)) + ') đã bị hủy.</p><p>Lý do: ' + esc_(ly) + '</p>', 'Lượt ' + p.ma + ' đã bị hủy. Lý do: ' + ly);
  }
}
function nhanPhong_(u, y) {
  if (['Tốt', 'Có lỗi', 'Hỏng'].indexOf(y.tinhTrang) < 0) loi_('Chưa chọn tình trạng phòng.');
  if (y.tinhTrang !== 'Tốt' && !chu_(y.ghiChu)) loi_('Ghi rõ hư hỏng trong phòng.');
  // Người mượn trả lời khảo sát trước (lượt thành "Xong") thì quản lý vẫn ghi nhận trả phòng được
  var p = timPhong_(y.ma);
  if (p.lucTra) loi_('Phòng đã được nhận lại trước đó.');
  if (!giuPhong_(p) || p.muon > Date.now()) loi_('Lượt này chưa đến giờ dùng hoặc đã hủy.');
  var anh = luuAnh_(y.anh, y.ma);
  voiKhoa_(function () {
    var t = docBang_('theoDoi').filter(function (x) { return x.maLuot === y.ma; })[0] || { maLuot: y.ma };
    if (t.lucTra) loi_('Phòng đã được nhận lại trước đó.');
    t.lucTra = new Date(); t.nguoiNhan = u.email; t.tinhTrang = y.tinhTrang; t.ghiChuTra = chu_(y.ghiChu, 300); t.anhTra = anh;
    if (p.tra - t.lucTra.getTime() > 30 * 60000) {   // trả sớm hơn 30 phút: nhả giờ còn lại cho người khác đăng ký
      t.ghiChuTra = chu_('Trả sớm, đăng ký đến ' + dinhDangGio_(new Date(p.tra)) + '. ' + t.ghiChuTra, 300);
      var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP), ma = sh.getRange(2, C.maLuot + 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ma.length; i++) if (String(ma[i][0]) === y.ma) { sh.getRange(i + 2, C.tra + 1).setValue(t.lucTra); break; }
      _ban.phong = 1; lamSau_('lich', y.ma); lamSau_('hen');
    }
    if (t._dong) luuDong_('theoDoi', t); else themDong_('theoDoi', [t]);
    if (y.tinhTrang !== 'Tốt') themSuCo_({ maTb: '', tenTb: 'Phim trường', soLuong: 0, mucDo: y.tinhTrang === 'Hỏng' ? 'Cao' : 'Vừa', moTa: y.tinhTrang + ': ' + t.ghiChuTra, phieu: y.ma, nguoiBao: u.email });
    nhatKy_(u, 'Nhận lại phim trường', y.ma, y.tinhTrang);
  });
}

/* ---------------- LỊCH SỬ, BÁO CÁO ---------------- */

function lichSu_(u, y) {
  var a = Number(y.tu) || 0, b = Number(y.den) || Infinity;
  if (y.loai === 'phong') return { ds: docPhongNhanh_().filter(function (p) { return p.muon >= a && p.muon < b; }).reverse().slice(0, 3000) };
  return { ds: phieuCaLuuTru_(a).filter(function (p) { var t = (p.nhan || p.tao || new Date(0)).getTime(); return t >= a && t < b; }).reverse().slice(0, 3000).map(xuat_) };
}
function baoCao_(u, y) {
  var a = Number(y.tu) || 0, b = Number(y.den) || Infinity, bay = Date.now();
  var dem = function (o, k, n) { k = k || 'Chưa ghi'; o[k] = (o[k] || 0) + n; };
  var top = function (o, n) { return Object.keys(o).map(function (k) { return [k, Math.round(o[k] * 10) / 10]; }).sort(function (x, z) { return z[1] - x[1]; }).slice(0, n || 10); };
  var thang = function (ms) { return Utilities.formatDate(new Date(ms), HT_TZ, 'yyyy-MM'); };
  var phieu = phieuCaLuuTru_(a).filter(function (p) { return p.nhan && p.nhan.getTime() >= a && p.nhan.getTime() < b; });
  var that = phieu.filter(function (p) { return p.trangThai === HT_TT.MUON || p.trangThai === HT_TT.TRA; });
  var t = { phieu: {}, luot: that.length, cai: 0, daTra: 0, dungHan: 0, quaHan: 0, tuChoi: 0 }, m = {}, tb = {}, ng = {}, md = {}, tt = {};
  that.forEach(function (p) {
    t.phieu[p.phieu] = 1; t.cai += p.soLuong;
    dem(m, thang(p.nhan.getTime()), 1); dem(tb, p.tenTb, p.soLuong); dem(ng, p.hoTen + (p.maSo ? ' (' + p.maSo + ')' : ''), 1); dem(md, p.mucDich, 1);
    if (p.trangThai === HT_TT.TRA) { t.daTra++; if (p.lucTra && p.han && p.lucTra <= p.han) t.dungHan++; dem(tt, p.tinhTrangTra, 1); }
    else if (p.han && p.han.getTime() < bay) t.quaHan++;
  });
  t.tuChoi = phieu.filter(function (p) { return p.trangThai === HT_TT.TUCHOI; }).length;
  t.phieu = Object.keys(t.phieu).length;
  var ph = docPhongNhanh_().filter(function (p) { return p.muon >= a && p.muon < b; }), dung = ph.filter(giuPhong_), dv = {}, pm = {}, pd = {}, pn = {}, gio = 0, diem = [];
  docNhanh_('nguoiDung').forEach(function (x) { if (x.donVi) dv[x.email.toLowerCase()] = chuanDonVi_(x.donVi); });   // một người luôn tính vào một đơn vị
  dung.forEach(function (p) {
    var g = (p.tra - p.muon) / 36e5; gio += g;
    dem(pm, thang(p.muon), 1); dem(pd, dv[p.email] || chuanDonVi_(p.donVi), 1); dem(pn, p.hoTen + (p.maSo ? ' (' + p.maSo + ')' : ''), 1);
    if (Number(p.diem)) diem.push(Number(p.diem));
  });
  var sc = docNhanh_('suCo').filter(function (s) { return s.lucBao && s.lucBao.getTime() >= a && s.lucBao.getTime() < b; });
  return {
    thietBi: { tong: t, thang: m, topThietBi: top(tb), topNguoi: top(ng), mucDich: top(md), tinhTrang: top(tt) },
    phong: { luot: dung.length, gio: Math.round(gio * 10) / 10, huy: ph.length - dung.length, diem: diem.length ? Math.round(diem.reduce(function (x, z) { return x + z; }, 0) / diem.length * 10) / 10 : null, thang: pm, donVi: top(pd), topNguoi: top(pn) },
    suCo: { tong: sc.length, xong: sc.filter(function (s) { return s.trangThai === 'Đã xử lý'; }).length, chiPhi: sc.reduce(function (x, s) { return x + s.chiPhi; }, 0) }
  };
}
