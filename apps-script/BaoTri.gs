/* =====================================================================
 * GIỮ AN TOÀN DỮ LIỆU: sao lưu hằng tuần, lưu trữ theo quý, cảnh báo khi sửa nhầm cột trên Sheet, cài lại từ đầu
 * ===================================================================== */

/** Chạy một lần ở tài khoản Google mới: bảng tính trống (bắt đầu lại), hoặc bản sao lưu đã mở bằng Google Sheet (giữ dữ liệu cũ). Các bước đi kèm: CAI-DAT-MOI.md. */
function caiDatTuDau() {
  if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'khiDangKyMuon'; })) throw new Error('Hệ thống này đã cài và đang chạy. Chỉ chạy hàm này ở bảng tính mới.');
  var ss = SpreadsheetApp.getActive(), toi = DriveApp.getFileById(ss.getId()).getOwner().getEmail();
  taoCauHinh_(ss);
  // Biểu mẫu, lịch, thư mục, link của tài khoản cũ không dùng được nữa thì bỏ, để tạo cái mới
  Object.keys(banDoCauHinh_()).forEach(function (k) { if (/\(tự động\)$|^ID thư mục Drive|^Link (biểu mẫu|nhúng|sửa|trang mượn|trang quản lý)|^Google Client ID/.test(k)) ghiCauHinh_(k, ''); });
  // Email báo cho quản lý gửi về người vừa cài, không gửi cho người quản lý cũ
  [['Email quản lý 1', toi], ['Email quản lý 2', ''], [HT_CH[1][1], toi]].forEach(function (x) { themCauHinhNeuThieu_(x[0], x[1]); ghiCauHinh_(x[0], x[1]); });
  caiDat(); caiDatMuonPhong(); caiDatTrinhChieu(); caiDatTrangWeb(); caiDatLich(); caiDatTuDong(); caiDatHeThong(); caiDatTheoDoiSheet(); khoaCotSheet(); caiDatViecTuan();
}

/* ---------------- LƯU TRỮ THEO QUÝ ----------------
 * Hết quý, phiếu thiết bị đã xong được chép sang trang "Quý 4-2026 · Thiết bị", lượt phòng sang "Quý 4-2026 · Phòng".
 * Phiếu cũ hơn quý liền trước thì rời trang chính, để trang chính luôn gọn và chạy nhanh. Lịch sử, báo cáo tự đọc cả hai nơi. Hồ sơ người dùng không đổi. */
function quy_(d) { var x = Utilities.formatDate(d, HT_TZ, 'yyyy-MM').split('-'); return Number(x[0]) * 4 + Math.floor((Number(x[1]) - 1) / 3); }   // số thứ tự quý
function tenQuy_(q, loai) { return 'Quý ' + (q % 4 + 1) + '-' + Math.floor(q / 4) + ' · ' + loai; }
function trangQuy_(q, loai, tieuDe, kieu) {
  var ss = SpreadsheetApp.getActive(), ten = tenQuy_(q, loai), sh = ss.getSheetByName(ten);
  if (sh) return sh;
  sh = ss.insertSheet(ten, ss.getSheets().length);
  sh.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe]).setFontWeight('bold').setBackground('#13233F').setFontColor('#FFFFFF').setWrap(true);
  sh.setFrozenRows(1);
  // Cột chữ đặt dạng văn bản trước khi chép, nếu không số điện thoại, mã số mất số 0 đầu
  kieu.forEach(function (k, i) { if (k !== 'x') sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat(k === 'd' ? 'dd/MM/yyyy HH:mm' : k === 'n' ? '0' : '@'); });
  return sh;
}
function themHang_(sh, ds) {
  if (!ds.length) return;
  var d = sh.getLastRow() + 1;
  if (d + ds.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), ds.length);
  sh.getRange(d, 1, ds.length, ds[0].length).setValues(ds);
}
function maDaCo_(sh) { var o = {}, n = sh.getLastRow() - 1; if (n > 0) sh.getRange(2, 1, n, 1).getValues().forEach(function (r) { o[r[0]] = 1; }); return o; }
var LT_PHONG = [['ma', 'Mã lượt'], ['hoTen', 'Họ và tên'], ['maSo', 'Mã SV/NV'], ['email', 'Email'], ['donVi', 'Đơn vị'], ['sdt', 'Số điện thoại'], ['muon', 'Nhận phòng', 'd'], ['tra', 'Trả phòng', 'd'], ['lyDo', 'Nội dung'], ['trangThai', 'Trạng thái'],
  ['lucTra', 'Lúc nhận lại', 'd'], ['nguoiNhan', 'Người nhận lại'], ['tinhTrangTra', 'Tình trạng khi trả'], ['ghiChuTra', 'Ghi chú khi trả'], ['diem', 'Điểm khảo sát', 'x']];

function luuTruQuy() {
  var kq = voiKhoa_(function () {
    var nay = quy_(new Date()), xong = [HT_TT.TRA, HT_TT.TUCHOI, HT_TT.HUY], theo = {}, them = 0, roi = [], tatCa = docBang_('phieu');
    var soLon = tatCa.reduce(function (m, p) { return Math.max(m, Number((String(p.phieu).match(/(\d+)$/) || [])[1]) || 0); }, 0);   // phiếu số lớn nhất ở lại trang chính, để mã phiếu mới không bị dùng lại
    tatCa.forEach(function (p) {
      var q = quy_(p.nhan || p.tao || new Date());
      if (q < nay && xong.indexOf(p.trangThai) >= 0) (theo[q] = theo[q] || []).push(p);
    });
    Object.keys(theo).forEach(function (q) {
      var sh = trangQuy_(Number(q), 'Thiết bị', HT_BANG.phieu.cot.map(function (c) { return c[1]; }), HT_BANG.phieu.cot.map(function (c) { return c[2]; })), co = maDaCo_(sh), moi = theo[q].filter(function (p) { return !co[p.id]; });
      themHang_(sh, moi.map(function (p) { return hangGhi_('phieu', p); })); them += moi.length;
      SpreadsheetApp.flush();
      co = maDaCo_(sh);
      if (Number(q) < nay - 1) theo[q].forEach(function (p) { if (co[p.id] && Number((String(p.phieu).match(/(\d+)$/) || [])[1]) !== soLon) roi.push(p._dong); });   // chỉ rời trang chính khi đọc lại thấy đã nằm ở trang quý
    });
    roi.sort(function (a, b) { return b - a; }).forEach(function (d) { bang_('phieu').deleteRow(d); });   // từ dưới lên để số dòng không lệch
    if (roi.length) danhDau_('phieu');
    var ph = {}, soPhong = 0;
    docPhong_().forEach(function (p) { var q = quy_(new Date(p.muon)); if (q < nay) (ph[q] = ph[q] || []).push(p); });
    Object.keys(ph).forEach(function (q) {
      var sh = trangQuy_(Number(q), 'Phòng', LT_PHONG.map(function (c) { return c[1]; }), LT_PHONG.map(function (c) { return c[2]; })), co = maDaCo_(sh), moi = ph[q].filter(function (p) { return !co[p.ma]; });
      themHang_(sh, moi.map(function (p) { return LT_PHONG.map(function (c) { var v = p[c[0]]; return c[2] === 'd' ? (v ? new Date(v) : '') : v; }); })); soPhong += moi.length;
    });
    return { phieu: them, phong: soPhong, roiTrangChinh: roi.length };
  });
  Logger.log(JSON.stringify(kq));
  return kq;
}
/** Phiếu thiết bị từ mốc a: trang chính, cộng các trang quý nếu hỏi xa hơn phần trang chính còn giữ. */
function phieuCaLuuTru_(a) {
  var ds = docNhanh_('phieu'), nay = quy_(new Date()), qa = a ? quy_(new Date(a)) : 0;
  if (qa >= nay - 1) return ds;
  var co = {}, cu = []; ds.forEach(function (p) { co[p.id] = 1; });
  SpreadsheetApp.getActive().getSheets().forEach(function (sh) {
    var m = String(sh.getName()).match(/^Quý (\d)-(\d{4}) · Thiết bị$/);
    if (m && Number(m[2]) * 4 + Number(m[1]) - 1 >= qa) docTrang_('phieu', sh).forEach(function (p) { if (!co[p.id]) { co[p.id] = 1; cu.push(p); } });
  });
  return cu.sort(function (x, z) { return (x.nhan || 0) - (z.nhan || 0); }).concat(ds);
}

/* ---------------- SAO LƯU ---------------- */
var SO_BAN_LUU = 26;   // nửa năm
/** Chép cả bảng tính thành file Excel vào du-lieu/sao-luu. Mở được bằng Excel, hoặc tải lên Google Sheet ở tài khoản khác. */
function saoLuu() {
  var id = SpreadsheetApp.getActive().getId(), tm = thuMucDuLieu_('sao-luu');
  SpreadsheetApp.flush();
  var res = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + id + '/export?format=xlsx', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  var f = tm.createFile(res.getBlob().setName('sao-luu-' + Utilities.formatDate(new Date(), HT_TZ, 'yyyy-MM-dd-HHmm') + '.xlsx'));
  var it = tm.getFiles(), ds = [];
  while (it.hasNext()) { var x = it.next(); if (/^sao-luu-\d{4}-\d\d-\d\d-\d{4}\.xlsx$/.test(x.getName())) ds.push(x); }
  ds.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }).slice(SO_BAN_LUU).forEach(function (x) { x.setTrashed(true); });   // bản cũ vào thùng rác Drive
  Logger.log(f.getName() + ' · ' + Math.round(f.getSize() / 1024) + ' KB');
  return f.getName();
}
/** Trình kích hoạt, sáng sớm Chủ nhật. */
function viecTuan() {
  try { saoLuu(); } catch (err) { console.error('Sao lưu: ' + err); }
  try { luuTruQuy(); } catch (err) { console.error('Lưu trữ quý: ' + err); }
}
function caiDatViecTuan() {
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'viecTuan'; })) ScriptApp.newTrigger('viecTuan').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(3).create();
}

/* ---------------- CẢNH BÁO KHI CHẠM CỘT CỦA HỆ THỐNG ----------------
 * Tiêu đề đỏ, nền hồng nhạt: cột do hệ thống ghi. Sửa vào đó thì Google Sheet hỏi lại trước khi cho sửa. Hệ thống ghi thì không bị chặn. */
var KHOA_COT = {   // '*' = cả trang
  thietBi: ['ma', 'maCu'], phieu: '*', nguoiDung: ['email', 'tao', 'vao'], suCo: ['ma', 'maTb', 'phieu', 'nguoiBao', 'lucBao', 'lucXong'], theoDoi: '*', taiKhoan: '*',
  hoiDap: ['ma'], noiDung: ['ma', 'phan'], cauHoi: '*', gopY: ['ma', 'luc', 'email'], nhatKy: '*'
};
var KHOA_GHI = 'Cột của hệ thống, đừng sửa tay';
function khoaCotSheet() {
  var ss = SpreadsheetApp.getActive(), so = 0;
  var khoa = function (sh, cot, tatCa) {
    sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).concat(sh.getProtections(SpreadsheetApp.ProtectionType.SHEET)).forEach(function (p) { if (p.getDescription() === KHOA_GHI) p.remove(); });
    var n = sh.getMaxRows(), rong = tatCa || sh.getLastColumn();
    if (cot === '*') { sh.protect().setDescription(KHOA_GHI).setWarningOnly(true); cot = []; for (var i = 1; i <= rong; i++) cot.push(i); }
    else {
      sh.getRange(1, 1, 1, rong).protect().setDescription(KHOA_GHI).setWarningOnly(true);
      cot.forEach(function (c) { sh.getRange(2, c, n - 1, 1).protect().setDescription(KHOA_GHI).setWarningOnly(true); });
    }
    cot.forEach(function (c) {
      sh.getRange(1, c).setBackground('#B3261E').setFontColor('#FFFFFF').setNote(KHOA_GHI + '. Sửa nhầm có thể làm mất dữ liệu trên trang web. Cần sửa thì vào trang quản lý.');
      sh.getRange(2, c, n - 1, 1).setBackground('#FDEDEB');
    });
    so++;
  };
  Object.keys(KHOA_COT).forEach(function (k) {
    var sh = ss.getSheetByName(HT_BANG[k].ten), ds = HT_BANG[k].cot.map(function (c) { return c[0]; }), v = KHOA_COT[k];
    if (sh) khoa(sh, v === '*' ? '*' : v.map(function (x) { return ds.indexOf(x) + 1; }), ds.length);
  });
  var mp = ss.getSheetByName(TEN_MP); if (mp) khoa(mp, [C.stt, C.tg, C.gio, C.ttMail, C.tgMail, C.ghiChu, C.maLuot, C.ks, C.tgGuiKs, C.diem, C.tgKs].map(function (c) { return c + 1; }), COT_MP.length);
  var ch = ss.getSheetByName(TEN_CH); if (ch) khoa(ch, [1], 2);
  Logger.log('Đã đặt cảnh báo cho ' + so + ' trang');
  return so;
}

/* ---------------- CẬP NHẬT THEO GÓP Ý LẦN 2 (chạy một lần, chạy lại không sao) ---------------- */
function capNhatGopY2() {
  var kq = {}, lam = function (ten, f) { try { var v = f(); kq[ten] = v === undefined ? 'xong' : v; } catch (err) { kq[ten] = 'LỖI ' + err.message; } };
  lam('saoLuuTruoc', saoLuu);
  lam('cauHinh', function () { HT_CH.forEach(function (x) { themCauHinhNeuThieu_(x[1], x[2]); }); doiPhienBan_('cauHinh'); });
  lam('daDuyetThanhDangMuon', function () {   // bỏ bước giao máy: phiếu đã duyệt chuyển hẳn sang đang mượn
    return voiKhoa_(function () {
      var bay = new Date(), ds = docBang_('phieu').filter(function (p) { return p.trangThai === HT_TT.DUYET; });
      ds.forEach(function (p) {
        if (p.han > bay) { p.trangThai = HT_TT.MUON; p.lucGiao = p.nhan; p.nguoiGiao = p.nguoiGiao || p.nguoiDuyet; } else { p.trangThai = HT_TT.HUY; p.lyDo = 'Không đến nhận máy'; }
        luuDong_('phieu', p);
      });
      return ds.length;
    });
  });
  lam('noiDung', function () {
    return voiKhoa_(function () {
      var so = 0, doi = [['Báo ngay bằng nút Báo sự cố ở mục Lượt của tôi', 'Báo ngay bằng nút tròn đỏ có dấu chấm than ở góc phải màn hình'], ['Phiếu thiết bị hủy được khi chưa nhận máy.', 'Phiếu thiết bị hủy được trước giờ nhận máy.']];
      docBang_('hoiDap').forEach(function (h) { var m = doi.reduce(function (s, x) { return s.replace(x[0], x[1]); }, h.traLoi); if (m !== h.traLoi) { h.traLoi = m; luuDong_('hoiDap', h); so++; } });
      return so;
    });
  });
  lam('gopHoSo', gopHoSoTrung);
  lam('khoaCot', khoaCotSheet);
  lam('viecTuan', caiDatViecTuan);
  lam('emailConHomNay', function () { return MailApp.getRemainingDailyQuota(); });
  Logger.log(JSON.stringify(kq));
  return kq;
}
