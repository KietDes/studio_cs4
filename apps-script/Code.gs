/**
 * XÁC NHẬN ĐÃ ĐỌC NỘI QUY PHÒNG STUDIO – KHOA CNTT, ĐẠI HỌC LẠC HỒNG
 *
 * Cách dùng (chỉ làm 1 lần):
 *   1. Chọn hàm "caiDat" ở thanh trên cùng, bấm "Chạy", cho phép quyền truy cập.
 *   2. Mở trang tính "Cấu hình" để lấy link biểu mẫu (dùng làm mã QR).
 *
 * Mỗi lần sinh viên gửi biểu mẫu:
 *   - Ghi 1 dòng vào trang tính "Danh sách đã đọc"
 *   - Gửi email xác nhận + toàn văn nội quy (kèm file PDF nếu có) tới email cá nhân sinh viên
 *
 * Đổi phiên bản nội quy: sửa ô "Phiên bản" và "Ngày ban hành" trong trang "Cấu hình",
 * rồi chạy lại hàm "capNhatBieuMau".
 */

var TEN_DS = 'Danh sách đã đọc';
var TEN_CH = 'Cấu hình';

var CAU_HOI = {
  hoTen: 'Họ và tên',
  mssv: 'Mã số sinh viên (MSSV)',
  lop: 'Lớp',
  email: 'Email cá nhân',
  camKet: 'Cam kết'
};

// Nội quy và mọi hướng dẫn nằm ở trang "Nội dung" (bản gốc: NoiDung.gs), sửa trong trang admin.

/* ---------------- CÀI ĐẶT ---------------- */

function caiDat() {
  var ss = SpreadsheetApp.getActive();
  ss.rename(TEN_FILE_HE_THONG);
  var ch = taoCauHinh_(ss);
  var ds = taoDanhSach_(ss);

  var cfg = docCauHinh_();
  var form;
  if (cfg.formId) {
    form = FormApp.openById(cfg.formId);
  } else {
    form = FormApp.create('Xác nhận đã đọc Nội quy phim trường – Khoa CNTT');
    ghiCauHinh_('ID biểu mẫu (tự động)', form.getId());
  }
  dungBieuMau_(form, cfg);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'khiGuiBieuMau') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('khiGuiBieuMau').forForm(form).onFormSubmit().create();

  ghiCauHinh_('Link biểu mẫu (dùng làm mã QR)', form.getPublishedUrl());
  ghiCauHinh_('Link sửa biểu mẫu', form.getEditUrl());

  ss.getSheets().forEach(function (sh) {
    if (sh.getName() !== TEN_DS && sh.getName() !== TEN_CH && sh.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(sh);
  });
  ss.setActiveSheet(ch);
  SpreadsheetApp.flush();
  Logger.log('Link biểu mẫu: ' + form.getPublishedUrl());
}

/** Chạy lại sau khi đổi phiên bản / ngày ban hành trong trang "Cấu hình". */
function capNhatBieuMau() {
  var cfg = docCauHinh_();
  if (!cfg.formId) { caiDat(); return; }
  dungBieuMau_(FormApp.openById(cfg.formId), cfg);
}

function taoCauHinh_(ss) {
  var sh = ss.getSheetByName(TEN_CH) || ss.insertSheet(TEN_CH);
  if (sh.getLastRow() === 0) {
    sh.getRange('B2:B4').setNumberFormat('@');
    sh.getRange(1, 1, 1, 2).setValues([['Thông tin', 'Giá trị']]);
    sh.getRange(2, 1, 8, 2).setValues([
      ['Mã nội quy', 'NQ-STUDIO'],
      ['Phiên bản', '1.0'],
      ['Ngày ban hành', '02/12/2026'],
      ['Link file PDF nội quy (Google Drive, không bắt buộc)', ''],
      ['Người phụ trách', 'Nguyễn Tuấn Kiệt – 0971 367 503'],
      ['Email nhận bản sao (không bắt buộc)', ''],
      ['ID biểu mẫu (tự động)', ''],
      ['Link biểu mẫu (dùng làm mã QR)', '']
    ]);
    sh.getRange(10, 1).setValue('Link sửa biểu mẫu');
    sh.getRange('A1:B1').setFontWeight('bold').setBackground('#8A1C2C').setFontColor('#FFFFFF');
    sh.getRange('A2:A10').setFontWeight('bold').setBackground('#F3E9D2');
    sh.setColumnWidth(1, 330); sh.setColumnWidth(2, 520);
    sh.getRange('A12').setValue('Ghi chú: sửa Phiên bản / Ngày ban hành rồi vào Tiện ích › Apps Script, chạy hàm "capNhatBieuMau". Dán link PDF nội quy vào ô B5 để email gửi kèm file.')
      .setFontStyle('italic').setFontColor('#7D6B5B');
    sh.setFrozenRows(1);
  }
  return sh;
}

function taoDanhSach_(ss) {
  var sh = ss.getSheetByName(TEN_DS) || ss.insertSheet(TEN_DS, 0);
  if (sh.getLastRow() === 0) {
    var tieuDe = ['STT', 'Ngày xác nhận', 'Lớp', 'MSSV', 'Họ và tên', 'Email cá nhân', 'Phiên bản nội quy', 'Email xác nhận', 'Ghi chú'];
    sh.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe])
      .setFontWeight('bold').setBackground('#1D4F9F').setFontColor('#FFFFFF').setVerticalAlignment('middle');
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 32);
    [50, 150, 110, 110, 200, 230, 170, 130, 220].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
    sh.getRange('D:D').setNumberFormat('@');
    sh.getRange('B:B').setNumberFormat('dd/MM/yyyy HH:mm');
  }
  return sh;
}

function dungBieuMau_(form, cfg) {
  var pb = cfg.ma + ' · Phiên bản ' + cfg.phienBan + ' · Ban hành ngày ' + cfg.ngay;
  form.setTitle('Xác nhận đã đọc Nội quy phim trường');
  form.setDescription(
    'Khoa Công nghệ Thông tin – Đại học Lạc Hồng\n' + pb + '\n\n' +
    'Vui lòng đọc kỹ bảng Nội quy treo tại phim trường trước khi xác nhận. ' +
    'Sau khi gửi, bạn sẽ nhận email xác nhận kèm toàn văn nội quy đã ban hành.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setConfirmationMessage('Cảm ơn bạn! Xác nhận đã được ghi nhận. Vui lòng kiểm tra email cá nhân để nhận bản Nội quy phim trường (' + pb + ').');

  form.getItems().forEach(function (it) { form.deleteItem(it); });

  form.addTextItem().setTitle(CAU_HOI.hoTen).setRequired(true);
  form.addTextItem().setTitle(CAU_HOI.mssv).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^[0-9]{6,12}$')
      .setHelpText('MSSV chỉ gồm chữ số.').build());
  form.addTextItem().setTitle(CAU_HOI.lop).setHelpText('Ví dụ: 23CT111').setRequired(true);
  form.addTextItem().setTitle(CAU_HOI.email).setHelpText('Email bạn thường dùng — nội quy sẽ được gửi về địa chỉ này.').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Email chưa đúng định dạng.').build());
  form.addCheckboxItem().setTitle(CAU_HOI.camKet).setRequired(true)
    .setChoiceValues(['Tôi đã đọc, hiểu và cam kết thực hiện đúng Nội quy phim trường (' + pb + ').']);
}

/* ---------------- KHI SINH VIÊN GỬI BIỂU MẪU ---------------- */

function khiGuiBieuMau(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var cfg = docCauHinh_();
    var tl = {};
    e.response.getItemResponses().forEach(function (r) { tl[r.getItem().getTitle()] = r.getResponse(); });
    var hoTen = chuanHoaTen_(chu_(tl[CAU_HOI.hoTen], 80));
    var mssv = chu_(tl[CAU_HOI.mssv], 20);
    var lop = chu_(tl[CAU_HOI.lop], 30).toUpperCase();
    var email = chu_(tl[CAU_HOI.email], 120).toLowerCase();
    var thoiGian = e.response.getTimestamp();
    var pb = cfg.ma + ' v' + cfg.phienBan;

    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_DS) || taoDanhSach_(SpreadsheetApp.getActive());
    var ghiChu = '';
    var last = sh.getLastRow();
    if (last > 1) {
      var cu = sh.getRange(2, 4, last - 1, 4).getValues();
      for (var i = 0; i < cu.length; i++) {
        if (String(cu[i][0]) === mssv && String(cu[i][3]) === pb) { ghiChu = 'Đã xác nhận trước đó (dòng ' + (i + 2) + ')'; break; }
      }
    }
    var dong = last + 1;
    sh.getRange(dong, 1, 1, 9).setValues([[dong - 1, thoiGian, lop, mssv, hoTen, email, pb, 'Đang gửi…', ghiChu]]);

    var trangThai;
    try {
      guiEmail_(email, hoTen, mssv, lop, thoiGian, cfg);
      trangThai = 'Đã gửi';
    } catch (err) {
      trangThai = 'Lỗi: ' + err.message;
    }
    sh.getRange(dong, 8).setValue(trangThai);
    SpreadsheetApp.flush(); doiPhienBan_('daDoc');
  } finally {
    lock.releaseLock();
  }
}

function guiEmail_(email, hoTen, mssv, lop, thoiGian, cfg) {
  var pb = cfg.ma + ' · Phiên bản ' + cfg.phienBan + ' · Ban hành ngày ' + cfg.ngay;
  var ngayXN = Utilities.formatDate(thoiGian, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  var stt = 0;
  var dsHtml = noiQuy_().map(function (muc) {
    var items = muc[1].map(function (d) {
      stt++;
      return '<tr><td style="vertical-align:top;padding:3px 10px 3px 0;color:#1D4F9F;font-weight:bold">' + stt + '.</td><td style="padding:3px 0;color:#3A2A22">' + esc_(d) + '</td></tr>';
    }).join('');
    return '<p style="margin:16px 0 6px;font-weight:bold;color:#8A1C2C;letter-spacing:.04em">◆ ' + esc_(muc[0]) + '</p><table style="border-collapse:collapse;font-size:14px;line-height:1.5">' + items + '</table>';
  }).join('');

  var pdfLink = cfg.pdf ? '<p style="margin:14px 0 0">Bản PDF nội quy: <a href="' + esc_(cfg.pdf) + '" style="color:#1D4F9F">' + esc_(cfg.pdf) + '</a></p>' : '';

  var html =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#F7F8FC;border:1px solid #D8DDEC;border-radius:10px;overflow:hidden">' +
    '<div style="background:#203C9E;color:#FFFFFF;padding:18px 24px"><div style="font-size:12px;color:#F5C048;font-weight:bold">PHIM TRƯỜNG LẠC HỒNG · KHOA CNTT, ĐẠI HỌC LẠC HỒNG</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:4px">Xác nhận đã đọc Nội quy phim trường</div></div>' +
    '<div style="padding:20px 24px;color:#3A2A22;font-size:14px;line-height:1.6">' +
    '<p style="margin:0 0 12px">Chào <b>' + esc_(hoTen) + '</b>,</p>' +
    '<p style="margin:0 0 12px">Khoa đã ghi nhận bạn xác nhận đã đọc và cam kết thực hiện Nội quy phim trường.</p>' +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Họ và tên', hoTen) + dongTT_('MSSV', mssv) + dongTT_('Lớp', lop) +
    dongTT_('Ngày xác nhận', ngayXN) + dongTT_('Nội quy', pb) + '</table>' +
    '<p style="margin:20px 0 0;font-size:16px;font-weight:bold;color:#1D4F9F">NỘI QUY PHÒNG STUDIO – ' + esc_(pb) + '</p>' +
    dsHtml +
    '<p style="margin:16px 0 0;color:#5E4B3E"><b style="color:#8A1C2C">Xử lý vi phạm:</b> ' + esc_(viPham_()) + '</p>' +
    pdfLink +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) + '<br>Email này được gửi tự động, vui lòng không trả lời.</p>' +
    '</div></div>';

  var opts = { htmlBody: html, name: 'Phim trường Lạc Hồng' };
  if (cfg.cc) opts.bcc = cfg.cc;
  var pdfId = layIdDrive_(cfg.pdf);
  if (pdfId) {
    try { opts.attachments = [DriveApp.getFileById(pdfId).getAs(MimeType.PDF)]; } catch (err) { /* bỏ qua nếu không mở được file */ }
  }
  MailApp.sendEmail(email, '[Phim trường Lạc Hồng] Xác nhận đã đọc Nội quy phim trường (' + cfg.ma + ' v' + cfg.phienBan + ')',
    'Chào ' + hoTen + ', Khoa đã ghi nhận bạn xác nhận đã đọc Nội quy phim trường (' + pb + ') lúc ' + ngayXN + '.', opts);
}

/* ---------------- TIỆN ÍCH ---------------- */

function docCauHinh_() {
  var m = banDoCauHinh_();
  return {
    ma: m['Mã nội quy'] || 'NQ-STUDIO',
    phienBan: m['Phiên bản'] || ND_SO_GOC.phienBan,
    ngay: m['Ngày ban hành'] || '',
    pdf: m['Link file PDF nội quy (Google Drive, không bắt buộc)'] || '',
    phuTrach: m['Người phụ trách'] || '',
    cc: m['Email nhận bản sao (không bắt buộc)'] || '',
    formId: m['ID biểu mẫu (tự động)'] || ''
  };
}

function ghiCauHinh_(nhan, giaTri) {
  _ch = null;
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_CH);
  var vals = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][0] === nhan) { sh.getRange(i + 1, 2).setValue(giaTri); return; }
  }
  sh.appendRow([nhan, giaTri]);
}

function chuanHoaTen_(s) {
  return s.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|\s)(\S)/g, function (a, b, c) { return b + c.toUpperCase(); });
}

function layIdDrive_(url) {
  if (!url) return '';
  var m = url.match(/[-\w]{25,}/);
  return m ? m[0] : '';
}

function dongTT_(k, v) {
  return '<tr><td style="padding:6px 12px;border-bottom:1px solid #E8D8B5;color:#7D6B5B;width:130px">' + esc_(k) + '</td><td style="padding:6px 12px;border-bottom:1px solid #E8D8B5;font-weight:bold">' + esc_(v) + '</td></tr>';
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}


/* =====================================================================
 * ĐĂNG KÝ MƯỢN PHÒNG STUDIO – CƠ SỞ 4
 *
 * Chạy hàm "caiDatMuonPhong" (chạy lại bao nhiêu lần cũng được) để tạo/cập nhật:
 *   - Biểu mẫu "Đăng ký mượn phim trường – Cơ sở 4" (nhúng vào landing page)
 *   - Biểu mẫu "Khảo sát sau khi sử dụng phim trường"
 *   - Trang tính "Mượn phòng", "Khảo sát", "Báo cáo"
 *   - Trình kích hoạt chạy mỗi 10 phút
 *
 * Luồng trạng thái (cột "Tình trạng" trong trang "Mượn phòng"):
 *   Chờ gửi mail  → (10–30 phút) gửi 3 mail riêng: người mượn + 2 quản lý → Đã gửi mail
 *   Đã gửi mail   → (sau giờ trả phòng) gửi mail khảo sát cho người mượn
 *   Người mượn trả lời khảo sát → tự chuyển Xong (cột Khảo sát: Đã trả lời)
 *   Quản lý tự chọn Xong khi chưa có khảo sát → cột Khảo sát: Không khảo sát (không gửi khảo sát nữa)
 *   Hủy → quản lý tự chọn. Lượt "Hủy" không được gửi mail.
 * ===================================================================== */

var TEN_MP = 'Mượn phòng';
var TEN_BC = 'Báo cáo';
var TEN_KS = 'Khảo sát';

var TT = { CHO: 'Chờ gửi mail', DA_GUI: 'Đã gửi mail', DA_KS: 'Đã khảo sát', XONG: 'Xong', HUY: 'Hủy', TRUNG: 'Trùng lịch', SAI: 'Sai giờ' };
/** Lượt không giữ chỗ phòng: đã hủy, hoặc bị từ chối vì trùng lịch / sai giờ. */
function khongGiuCho_(tinhTrang) { return tinhTrang === TT.HUY || tinhTrang === TT.TRUNG || tinhTrang === TT.SAI; }

var HOI_MP = {
  hoTen: 'Họ và tên',
  ma: 'Mã sinh viên / Mã nhân viên',
  email: 'Email',
  donVi: 'Đơn vị / Khoa',
  sdt: 'Số điện thoại',
  muon: 'Thời gian mượn',
  tra: 'Thời gian trả',
  lyDo: 'Lý do mượn',
  camKet: 'Cam kết'
};

// Cột trang "Mượn phòng" (A → T)
var COT_MP = ['STT', 'Thời điểm đăng ký', 'Họ và tên', 'Mã SV/NV', 'Email', 'Đơn vị / Khoa', 'Số điện thoại',
  'Thời gian mượn', 'Thời gian trả', 'Số giờ', 'Lý do mượn', 'Trạng thái email', 'Thời điểm gửi email', 'Ghi chú', 'Tình trạng',
  'Mã lượt mượn', 'Khảo sát', 'Thời điểm gửi khảo sát', 'Điểm hài lòng', 'Thời điểm khảo sát'];
var C = { stt: 0, tg: 1, ten: 2, ma: 3, email: 4, donVi: 5, sdt: 6, muon: 7, tra: 8, gio: 9, lyDo: 10, ttMail: 11, tgMail: 12,
  ghiChu: 13, tinhTrang: 14, maLuot: 15, ks: 16, tgGuiKs: 17, diem: 18, tgKs: 19 };

var KS = {
  maLuot: 'Mã lượt mượn',
  diem: 'Mức độ hài lòng chung',
  danhGia: 'Đánh giá từng hạng mục',
  suCo: 'Trong buổi sử dụng có phát sinh hư hỏng, sự cố không?',
  gopY: 'Góp ý thêm cho Khoa'
};
var KS_HANG_MUC = ['Không gian, độ sạch sẽ khi nhận phòng', 'Phông vô cực và phông nền treo', 'Ánh sáng, điện, quạt / máy lạnh',
  'Âm thanh (loa, micro)', 'Vệ sinh (nhà vệ sinh, khu vực chung)', 'Thủ tục đăng ký, nhận và trả phòng'];
var KS_MUC = ['Rất tốt', 'Tốt', 'Bình thường', 'Chưa tốt', 'Không sử dụng'];

/* ---------------- CÀI ĐẶT ---------------- */

function caiDatMuonPhong() {
  var ss = SpreadsheetApp.getActive();
  taoCauHinh_(ss);
  themCauHinhNeuThieu_('Địa điểm', 'Phim trường Lạc Hồng – Cơ sở 4, Đại học Lạc Hồng');
  themCauHinhNeuThieu_('Email quản lý 1', 'kietnt@lhu.edu.vn');
  themCauHinhNeuThieu_('Email quản lý 2', 'nmson@lhu.edu.vn');
  themCauHinhNeuThieu_('Gửi email sau khi đăng ký (phút)', '10');
  themCauHinhNeuThieu_('Gửi khảo sát sau giờ trả phòng (phút)', '30');
  themCauHinhNeuThieu_('ID biểu mẫu mượn phòng (tự động)', '');
  themCauHinhNeuThieu_('Link biểu mẫu mượn phòng', '');
  themCauHinhNeuThieu_('Link nhúng biểu mẫu mượn phòng (dán vào landing page)', '');
  themCauHinhNeuThieu_('ID biểu mẫu khảo sát (tự động)', '');
  themCauHinhNeuThieu_('Link biểu mẫu khảo sát', '');

  taoTrangMuonPhong_(ss);
  taoTrangKhaoSat_(ss);

  var m = banDoCauHinh_();
  var form = layHoacTaoForm_(m, 'ID biểu mẫu mượn phòng (tự động)', 'Đăng ký mượn phim trường – Cơ sở 4');
  dungBieuMauMuon_(form);
  var formKs = layHoacTaoForm_(m, 'ID biểu mẫu khảo sát (tự động)', 'Khảo sát sau khi sử dụng phim trường – Cơ sở 4');
  dungBieuMauKhaoSat_(formKs);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'khiDangKyMuon' || f === 'guiEmailMuonDinhKy' || f === 'khiTraLoiKhaoSat' || f === 'khiSuaMuonPhong') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('khiDangKyMuon').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('khiTraLoiKhaoSat').forForm(formKs).onFormSubmit().create();
  ScriptApp.newTrigger('khiSuaMuonPhong').forSpreadsheet(ss).onEdit().create();
  henLanChayTiep_();

  var url = form.getPublishedUrl();
  ghiCauHinh_('Link biểu mẫu mượn phòng', url);
  ghiCauHinh_('Link nhúng biểu mẫu mượn phòng (dán vào landing page)', url + (url.indexOf('?') < 0 ? '?' : '&') + 'embedded=true');
  ghiCauHinh_('Link biểu mẫu khảo sát', formKs.getPublishedUrl());

  taoBaoCao_(ss);
  SpreadsheetApp.flush();
  Logger.log('Link nhúng: ' + url + '?embedded=true');
}

function layHoacTaoForm_(m, nhanId, ten) {
  if (m[nhanId]) return FormApp.openById(m[nhanId]);
  var f = FormApp.create(ten);
  ghiCauHinh_(nhanId, f.getId());
  return f;
}

var LOI_CAM_ON_MP = 'Đã nhận đơn đăng ký! Hệ thống đang kiểm tra lịch phòng và trả lời qua email của bạn:\n' +
  '• Khung giờ còn trống: email xác nhận mượn phòng gửi về trong khoảng 10–30 phút.\n' +
  '• Khung giờ đã có người mượn, hoặc giờ trả không sau giờ mượn: bạn nhận email báo không mượn được, vui lòng đăng ký lại.\n' +
  'Chỉ sử dụng phòng khi đã có email xác nhận. Trước khi nhận và trả studio, hãy chụp hình lại không gian phòng.';

function dungBieuMauMuon_(form) {
  form.setTitle('Đăng ký mượn phim trường – Cơ sở 4');
  form.setDescription('Khoa Công nghệ Thông tin – Đại học Lạc Hồng\n' +
    'Điền đầy đủ thông tin bên dưới. Sau khi gửi, thông tin mượn phòng và Nội quy phim trường sẽ được gửi đến email của bạn.');
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  try { form.setRequireLogin(false); } catch (err) { }
  form.setConfirmationMessage(LOI_CAM_ON_MP);

  if (form.getItems().length && form.getResponses().length) return; // đã có người đăng ký: giữ nguyên câu hỏi
  form.getItems().forEach(function (it) { form.deleteItem(it); });

  form.addTextItem().setTitle(HOI_MP.hoTen).setRequired(true);
  form.addTextItem().setTitle(HOI_MP.ma).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^[A-Za-z0-9]{4,15}$')
      .setHelpText('Chỉ gồm chữ và số, không có khoảng trắng.').build());
  form.addTextItem().setTitle(HOI_MP.email).setHelpText('Thông tin mượn phòng và nội quy sẽ được gửi về email này.').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Email chưa đúng định dạng.').build());
  form.addTextItem().setTitle(HOI_MP.donVi).setHelpText('Ví dụ: Khoa CNTT, lớp 23CT111, CLB Truyền thông…').setRequired(true);
  form.addTextItem().setTitle(HOI_MP.sdt).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^(\\+84|0)[0-9]{9,10}$')
      .setHelpText('Số điện thoại 10–11 chữ số, ví dụ 0971367503.').build());
  form.addDateTimeItem().setTitle(HOI_MP.muon).setHelpText('Ngày và giờ bắt đầu nhận phòng.').setRequired(true);
  form.addDateTimeItem().setTitle(HOI_MP.tra).setHelpText('Ngày và giờ trả phòng.').setRequired(true);
  form.addParagraphTextItem().setTitle(HOI_MP.lyDo)
    .setHelpText('Mô tả mục đích sử dụng, nội dung quay/chụp, số người tham gia… (tối thiểu 20 từ).').setRequired(true)
    .setValidation(FormApp.createParagraphTextValidation().requireTextMatchesPattern('^\\s*\\S+(\\s+\\S+){19,}\\s*$')
      .setHelpText('Lý do mượn cần ít nhất 20 từ.').build());
  form.addCheckboxItem().setTitle(HOI_MP.camKet).setRequired(true)
    .setChoiceValues(['Tôi đã đọc Nội quy phim trường và sẽ chụp hình lại không gian phòng trước khi nhận và sau khi trả studio.']);
}

function dungBieuMauKhaoSat_(form) {
  form.setTitle('Khảo sát sau khi sử dụng phim trường – Cơ sở 4');
  form.setDescription('Khoa Công nghệ Thông tin – Đại học Lạc Hồng\nCảm ơn bạn đã sử dụng phim trường. Khảo sát chỉ mất khoảng 1 phút, giúp Khoa giữ phòng luôn sạch đẹp và vận hành tốt.');
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  try { form.setRequireLogin(false); } catch (err) { }
  form.setConfirmationMessage('Cảm ơn bạn đã góp ý! Khoa CNTT đã ghi nhận khảo sát của bạn.');

  if (form.getItems().length && form.getResponses().length) return;
  form.getItems().forEach(function (it) { form.deleteItem(it); });

  form.addTextItem().setTitle(KS.maLuot).setHelpText('Đã điền sẵn từ email — vui lòng không sửa.').setRequired(true);
  form.addScaleItem().setTitle(KS.diem).setBounds(1, 5).setLabels('Rất không hài lòng', 'Rất hài lòng').setRequired(true);
  form.addGridItem().setTitle(KS.danhGia).setRows(KS_HANG_MUC).setColumns(KS_MUC).setRequired(true);
  form.addMultipleChoiceItem().setTitle(KS.suCo)
    .setChoiceValues(['Không', 'Có — đã báo người phụ trách', 'Có — chưa báo (ghi rõ ở góp ý)']).setRequired(true);
  form.addParagraphTextItem().setTitle(KS.gopY).setRequired(false);
}

function taoTrangMuonPhong_(ss) {
  var sh = ss.getSheetByName(TEN_MP) || ss.insertSheet(TEN_MP, 1);
  var moi = sh.getLastRow() === 0;
  if (sh.getMaxColumns() < COT_MP.length) sh.insertColumnsAfter(sh.getMaxColumns(), COT_MP.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, COT_MP.length).setValues([COT_MP])
    .setFontWeight('bold').setBackground('#8A1C2C').setFontColor('#FFFFFF').setVerticalAlignment('middle').setWrap(true);
  sh.setFrozenRows(1);
  sh.setRowHeight(1, 36);
  if (moi) {
    [45, 135, 170, 100, 210, 150, 110, 135, 135, 60, 320, 120, 135, 220, 130, 90, 120, 135, 90, 135].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  } else {
    [90, 120, 135, 90, 135].forEach(function (w, i) { sh.setColumnWidth(16 + i, w); });
  }
  sh.getRange('D:D').setNumberFormat('@');
  sh.getRange('G:G').setNumberFormat('@');
  sh.getRange('B2:B').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('H2:I').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('J2:J').setNumberFormat('0.0');
  sh.getRange('M2:M').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('R2:R').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('T2:T').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('K2:K').setWrap(true);
  sh.getRange('O2:O').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList([TT.CHO, TT.DA_GUI, TT.XONG, TT.HUY, TT.TRUNG, TT.SAI], true).setAllowInvalid(true).build());
  // Tô màu theo tình trạng
  var r = sh.getRange('O2:O');
  var rules = sh.getConditionalFormatRules().filter(function (x) {
    return !x.getRanges().some(function (g) { return /^[OQ]2:[OQ]/.test(g.getA1Notation()); });
  });
  [[TT.CHO, '#FFF1C7', '#7A5A00'], [TT.DA_GUI, '#DCE8FA', '#153D7E'], [TT.DA_KS, '#DDF3E4', '#1C6B3A'],
   [TT.XONG, '#E8E8E8', '#3A3A3A'], [TT.HUY, '#F7DADD', '#8A1C2C'], [TT.TRUNG, '#FBE0C8', '#8A4300'], [TT.SAI, '#FBE0C8', '#8A4300']].forEach(function (c) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setFontColor(c[2]).setRanges([r]).build());
  });
  var q = sh.getRange('Q2:Q');
  [['Đã trả lời', '#DDF3E4', '#1C6B3A'], ['Không khảo sát', '#E8E8E8', '#5A5A5A'], ['Đã gửi khảo sát', '#DCE8FA', '#153D7E']].forEach(function (c) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setFontColor(c[2]).setRanges([q]).build());
  });
  sh.setConditionalFormatRules(rules);
  return sh;
}

function taoTrangKhaoSat_(ss) {
  var sh = ss.getSheetByName(TEN_KS) || ss.insertSheet(TEN_KS, 2);
  if (sh.getLastRow() === 0) {
    var tieuDe = ['Thời điểm', 'Mã lượt mượn', 'Họ và tên', 'Đơn vị / Khoa', 'Điểm hài lòng (1–5)']
      .concat(KS_HANG_MUC).concat(['Hư hỏng, sự cố', 'Góp ý']);
    sh.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe])
      .setFontWeight('bold').setBackground('#1D4F9F').setFontColor('#FFFFFF').setVerticalAlignment('middle').setWrap(true);
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 48);
    sh.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm');
    [135, 100, 170, 150, 90, 120, 120, 120, 120, 120, 120, 170, 320].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }
  return sh;
}

/* ---------------- KHI CÓ NGƯỜI ĐĂNG KÝ ---------------- */

/**
 * Các lượt đang giữ phòng bị chồng giờ với khoảng [muon, tra).
 * Trả phòng đúng lúc người sau nhận phòng (vd. 8–10h và 10–12h) thì KHÔNG tính là trùng.
 */
function timLuotTrung_(rows, muon, tra, boQuaMa) {
  if (!(muon instanceof Date) || !(tra instanceof Date)) return [];
  return rows.filter(function (r) {
    var a = r[C.muon], b = r[C.tra];
    return a instanceof Date && b instanceof Date && !khongGiuCho_(r[C.tinhTrang]) &&
      !(boQuaMa && r[C.maLuot] === boQuaMa) && muon < b && tra > a;
  });
}

function khiDangKyMuon(e) {
  var biTrung = [], saiGio = false;
  var lock = e.trongKhoa ? null : LockService.getScriptLock();   // trang web đã giữ khóa sẵn
  if (lock) lock.waitLock(30000);
  try {
    var tl = {};
    e.response.getItemResponses().forEach(function (r) { tl[r.getItem().getTitle()] = r.getResponse(); });
    var hoTen = chuanHoaTen_(chu_(tl[HOI_MP.hoTen], 80));
    var ma = chu_(tl[HOI_MP.ma], 20).toUpperCase();
    var email = chu_(tl[HOI_MP.email], 120).toLowerCase();
    var donVi = chuanDonVi_(tl[HOI_MP.donVi]);
    var sdt = sdt_(tl[HOI_MP.sdt]);
    var muon = docNgayGio_(tl[HOI_MP.muon]);
    var tra = docNgayGio_(tl[HOI_MP.tra]);
    var lyDo = chu_(tl[HOI_MP.lyDo], 1000);
    var soGio = (muon && tra) ? Math.round((tra - muon) / 36e5 * 10) / 10 : '';

    var ghiChu = [];
    saiGio = !!(muon && tra && tra <= muon);
    if (saiGio) ghiChu.push('Thời gian trả không sau thời gian mượn');
    else if (!e.web && muon && tra && (tra - muon > HT_GIO_PHONG || muon.getTime() - Date.now() > HT_XA)) { saiGio = true; ghiChu.push('Quá 15 giờ một lượt hoặc đặt trước quá 60 ngày'); }   // biểu mẫu công khai: chặn một đơn giữ phòng cả năm
    if (muon && muon < new Date()) ghiChu.push('Thời gian mượn đã qua');

    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP) || taoTrangMuonPhong_(SpreadsheetApp.getActive());
    var last = sh.getLastRow();
    if (last > 1 && muon && tra && !saiGio) {
      var cu = sh.getRange(2, 1, last - 1, COT_MP.length).getValues();
      biTrung = timLuotTrung_(cu, muon, tra);
      if (biTrung.length && e.web) return { trung: biTrung.map(function (r) { return { muon: r[C.muon].getTime(), tra: r[C.tra].getTime() }; }) };   // trang web từ chối ngay, không ghi dòng, không gửi email
      if (biTrung.length) ghiChu.push('Trùng lịch với ' + biTrung.map(function (r) { return r[C.maLuot] || ('STT ' + r[C.stt]); }).join(', '));
    }
    var dong = last + 1;
    // Lấy số lớn nhất + 1, không theo số dòng: xóa bớt dòng thì mã mới vẫn không trùng mã cũ
    var soMa = last < 2 ? 0 : sh.getRange(2, C.maLuot + 1, last - 1, 1).getValues().reduce(function (m, r) { return Math.max(m, Number(String(r[0]).replace(/^MP-/, '')) || 0); }, 0);
    var maLuot = 'MP-' + ('0000' + (soMa + 1)).slice(-4);
    var hang = [];
    hang[C.stt] = dong - 1; hang[C.tg] = e.response.getTimestamp(); hang[C.ten] = hoTen; hang[C.ma] = ma; hang[C.email] = email;
    hang[C.donVi] = donVi; hang[C.sdt] = sdt; hang[C.muon] = muon || ''; hang[C.tra] = tra || ''; hang[C.gio] = soGio;
    hang[C.lyDo] = lyDo; hang[C.ttMail] = saiGio ? 'Chờ báo sai giờ' : biTrung.length ? 'Chờ báo trùng' : 'Chờ gửi'; hang[C.tgMail] = ''; hang[C.ghiChu] = ghiChu.join('; ');
    hang[C.tinhTrang] = saiGio ? TT.SAI : biTrung.length ? TT.TRUNG : TT.CHO; hang[C.maLuot] = maLuot; hang[C.ks] = ''; hang[C.tgGuiKs] = ''; hang[C.diem] = ''; hang[C.tgKs] = '';
    sh.getRange(dong, 1, 1, COT_MP.length).setValues([hang]);
    SpreadsheetApp.flush(); // ghi xong hẳn rồi mới mở khóa, để đơn gửi cùng lúc thấy được lượt này
    doiPhienBan_('phong');
  } finally {
    if (lock) lock.releaseLock();
  }
  // Sai giờ / trùng lịch: không giữ chỗ, không lên lịch Google, báo ngay cho người đăng ký
  if (saiGio || biTrung.length) {
    var viec = saiGio ? 'báo sai giờ' : 'báo trùng', kq = 'Đã ' + viec;
    try { if (saiGio) guiEmailSaiGio_(hang); else guiEmailTrungLich_(hang, biTrung); } catch (err) { kq = 'Lỗi ' + viec + ': ' + err.message; }
    sh.getRange(dong, C.ttMail + 1, 1, 2).setValues([[kq, new Date()]]);
    return { maLuot: maLuot, tinhTrang: hang[C.tinhTrang] };
  }
  // Từ trang web: cất lại làm ở nền cho người dùng khỏi chờ. Từ biểu mẫu: làm ngay (xem lamSau_ trong HeThong.gs)
  try { lamSau_('lich', maLuot); } catch (err) { console.error('Lịch: ' + err); }
  try { lamSau_('hen'); } catch (err) { console.error('Hẹn giờ: ' + err); }
  return { maLuot: maLuot, tinhTrang: hang[C.tinhTrang] }; // trang quản lý (HeThong.gs) dùng kết quả này
}

/* ---------------- CHẠY MỖI 10 PHÚT ---------------- */

/** Số lần đã gửi lỗi của một dòng: 0 là chưa lỗi. Dòng cũ ghi "Lỗi: …" tính là 1 lần. */
function lanLoiMail_(r) { var m = String(r[C.ttMail]).match(/^Lỗi(?: lần (\d+))?:/); return m ? Number(m[1] || 1) : 0; }

function guiEmailMuonDinhKy() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { henLanChayTiep_(); return; }   // đang đông: hẹn lại, không bỏ việc
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP);
    if (!sh || sh.getLastRow() < 2) return;
    var m = banDoCauHinh_();
    var treMs = (parseFloat(m['Gửi email sau khi đăng ký (phút)']) || 10) * 60000;
    var treKsMs = (parseFloat(m['Gửi khảo sát sau giờ trả phòng (phút)']) || 30) * 60000;
    var quanLy = [m['Email quản lý 1'], m['Email quản lý 2']].filter(function (x) { return x; });
    var linkKs = m['Link biểu mẫu khảo sát'] || '';
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues();
    var now = new Date();
    var cfg = docCauHinh_();

    rows.forEach(function (r, i) {
      var dong = i + 2;
      if (Date.now() - now.getTime() > 20000) return;   // giữ khóa tối đa 20 giây, phần còn lại lần chạy sau làm tiếp
      if (khongGiuCho_(r[C.tinhTrang])) return;

      // 1) Gửi 3 mail xác nhận mượn phòng
      // Gửi lỗi (hết hạn mức, mạng) thì 15 phút sau gửi lại cho đúng những người chưa nhận, tối đa 3 lần
      var lanLoi = lanLoiMail_(r), thuLai = lanLoi && lanLoi < 3 && r[C.tgMail] instanceof Date && now - r[C.tgMail] >= 15 * 60000;
      if (r[C.ttMail] === 'Chờ gửi' && r[C.tg] instanceof Date && now - r[C.tg] >= treMs || thuLai) {
        var loi = [], cu = thuLai ? String(r[C.ttMail]) : '', can = function (nhan) { return !thuLai || cu.indexOf(nhan + ': ') >= 0; };
        if (can('Người mượn')) try { guiEmailMuon_(r, String(r[C.email]), false, m, cfg); } catch (err) { loi.push('Người mượn: ' + err.message); }
        quanLy.forEach(function (q) {
          if (can(q)) try { guiEmailMuon_(r, q, true, m, cfg); } catch (err) { loi.push(q + ': ' + err.message); }
        });
        // Hết 3 lần mà người mượn đã nhận được thì coi như xong, để lượt này vẫn có khảo sát
        if (loi.length && lanLoi + 1 >= 3 && !loi.some(function (x) { return x.indexOf('Người mượn: ') === 0; })) loi = [];
        sh.getRange(dong, C.ttMail + 1).setValue(loi.length ? 'Lỗi lần ' + (lanLoi + 1) + ': ' + loi.join('; ') : 'Đã gửi');
        sh.getRange(dong, C.tgMail + 1).setValue(new Date());
        if (!loi.length && (r[C.tinhTrang] === TT.CHO || r[C.tinhTrang] === '' || r[C.tinhTrang] === 'Đã đăng ký')) {
          sh.getRange(dong, C.tinhTrang + 1).setValue(TT.DA_GUI);
          r[C.tinhTrang] = TT.DA_GUI;
        }
        return;
      }

      // 2) Sau giờ trả phòng: gửi mail khảo sát cho người mượn
      if (linkKs && r[C.ttMail] === 'Đã gửi' && !r[C.ks] && r[C.tra] instanceof Date && now - r[C.tra] >= treKsMs
          && r[C.tinhTrang] === TT.DA_GUI) {
        try {
          var maLuot = r[C.maLuot] || ('MP-' + ('0000' + r[C.stt]).slice(-4));
          guiEmailKhaoSat_(r, maLuot, linkKs, cfg);
          sh.getRange(dong, C.ks + 1).setValue('Đã gửi khảo sát');
          sh.getRange(dong, C.tgGuiKs + 1).setValue(new Date());
        } catch (err) {
          sh.getRange(dong, C.ks + 1).setValue('Lỗi gửi: ' + err.message);
        }
      }
    });
  } finally {
    SpreadsheetApp.flush(); doiPhienBan_('phong');
    try { henLanChayTiep_(); } catch (err) { console.error('Hẹn giờ: ' + err); }
    lock.releaseLock();
  }
}

/* ---------------- KHI CÓ NGƯỜI TRẢ LỜI KHẢO SÁT ---------------- */

function khiTraLoiKhaoSat(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActive();
    var tl = {};
    var luoi = [];
    e.response.getItemResponses().forEach(function (r) {
      var t = r.getItem().getTitle();
      tl[t] = r.getResponse();
      if (t === KS.danhGia) luoi = r.getResponse() || [];
    });
    var maLuot = chu_(tl[KS.maLuot], 20).toUpperCase();
    var diem = Number(tl[KS.diem]) || '';

    var sh = ss.getSheetByName(TEN_MP);
    var ten = '', donVi = '';
    if (sh && sh.getLastRow() > 1) {
      var ma = sh.getRange(2, C.maLuot + 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ma.length; i++) {
        if (String(ma[i][0]).toUpperCase() === maLuot) {
          var dong = i + 2;
          var hang = sh.getRange(dong, 1, 1, COT_MP.length).getValues()[0];
          ten = hang[C.ten]; donVi = hang[C.donVi];
          sh.getRange(dong, C.ks + 1).setValue('Đã trả lời');
          sh.getRange(dong, C.diem + 1).setValue(diem);
          sh.getRange(dong, C.tgKs + 1).setValue(e.response.getTimestamp());
          if (hang[C.tinhTrang] !== TT.HUY) sh.getRange(dong, C.tinhTrang + 1).setValue(TT.XONG);
          break;
        }
      }
    }
    var ks = ss.getSheetByName(TEN_KS) || taoTrangKhaoSat_(ss);
    var hangKs = [e.response.getTimestamp(), maLuot, ten, donVi, diem];
    for (var k = 0; k < KS_HANG_MUC.length; k++) hangKs.push(luoi[k] || '');
    hangKs.push(chu_(tl[KS.suCo], 200), chu_(tl[KS.gopY], 1500));
    ks.appendRow(hangKs);
    SpreadsheetApp.flush(); doiPhienBan_('phong');
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- NỘI DUNG EMAIL ---------------- */

function khungEmail_(tieuDe, noiDung) {
  return '<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#F7F8FC;border:1px solid #D8DDEC;border-radius:10px;overflow:hidden">' +
    '<div style="background:#203C9E;color:#FFFFFF;padding:18px 24px"><div style="font-size:12px;color:#F5C048;font-weight:bold">PHIM TRƯỜNG LẠC HỒNG · KHOA CNTT, ĐẠI HỌC LẠC HỒNG</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:4px">' + esc_(tieuDe) + '</div></div>' +
    '<div style="padding:20px 24px;color:#3A2A22;font-size:14px;line-height:1.6">' + noiDung + '</div></div>';
}

function dinhDangGio_(d) {
  return d instanceof Date ? Utilities.formatDate(d, 'Asia/Ho_Chi_Minh', 'HH:mm – dd/MM/yyyy') : String(d || '');
}

function guiEmailMuon_(r, toi, laQuanLy, m, cfg) {
  var f = dinhDangGio_;
  var pb = cfg.ma + ' · Phiên bản ' + cfg.phienBan + ' · Ban hành ngày ' + cfg.ngay;
  var diaDiem = m['Địa điểm'] || 'Phim trường Lạc Hồng – Cơ sở 4';
  var maLuot = r[C.maLuot] || '';

  var nhac =
    '<div style="margin:18px 0 0;background:#1D4F9F;border-radius:8px;padding:14px 18px;color:#EAF1FB">' +
    '<div style="font-weight:bold;color:#FFFFFF;margin-bottom:6px">📸 BẮT BUỘC: CHỤP HÌNH TRƯỚC VÀ SAU KHI SỬ DỤNG</div>' +
    '<div style="line-height:1.6"><b style="color:#F2D68E">Khi nhận phòng:</b> chụp toàn cảnh phòng, phông vô cực (cả phần cong), phông nền treo, tủ đồ, bàn ghế và các thiết bị. ' +
    'Có hư hỏng sẵn thì báo ngay cho người phụ trách trước khi sử dụng.<br>' +
    '<b style="color:#F2D68E">Khi trả phòng:</b> chụp lại đúng các góc đó sau khi đã dọn dẹp, xếp ghế, cuộn phông, tắt điện. ' +
    'Hư hỏng không báo khi nhận phòng sẽ tính cho lượt mượn của bạn.</div></div>';

  var mo = laQuanLy
    ? '<p style="margin:0 0 12px;background:#F3E9D2;border-radius:6px;padding:8px 12px"><b>Bản gửi quản lý</b> — có lượt đăng ký mượn phòng mới. Email xác nhận đã được gửi riêng cho người mượn (' + esc_(r[C.email]) + ').</p>'
    : '<p style="margin:0 0 12px">Chào <b>' + esc_(r[C.ten]) + '</b>,</p>' +
      '<p style="margin:0 0 12px">Khoa CNTT đã ghi nhận đăng ký mượn phim trường của bạn với thông tin sau. Vui lòng đọc kỹ nội quy bên dưới trước khi sử dụng phòng.</p>';

  var noiDung = mo +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Mã lượt mượn', maLuot) + dongTT_('Họ và tên', r[C.ten]) + dongTT_('Mã SV/NV', r[C.ma]) + dongTT_('Email', r[C.email]) +
    dongTT_('Đơn vị / Khoa', r[C.donVi]) + dongTT_('Số điện thoại', r[C.sdt]) + dongTT_('Địa điểm', diaDiem) +
    dongTT_('Nhận phòng', f(r[C.muon])) + dongTT_('Trả phòng', f(r[C.tra])) + dongTT_('Lý do mượn', r[C.lyDo]) +
    (laQuanLy && r[C.ghiChu] ? dongTT_('Ghi chú hệ thống', r[C.ghiChu]) : '') + '</table>' +
    nhac +
    '<p style="margin:22px 0 0;font-size:16px;font-weight:bold;color:#1D4F9F">NỘI QUY PHÒNG STUDIO – ' + esc_(pb) + '</p>' +
    htmlNoiQuy_() +
    '<p style="margin:16px 0 0;color:#5E4B3E"><b style="color:#8A1C2C">Xử lý vi phạm:</b> ' + esc_(viPham_()) + '</p>' +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) +
    '<br>Email này được gửi tự động từ hệ thống đăng ký mượn phim trường của Khoa CNTT.</p>';

  var opts = { htmlBody: khungEmail_('Xác nhận đăng ký mượn phim trường', noiDung), name: 'Phim trường Lạc Hồng' };
  var pdfId = layIdDrive_(cfg.pdf);
  if (pdfId && !laQuanLy) {
    try { opts.attachments = [DriveApp.getFileById(pdfId).getAs(MimeType.PDF)]; } catch (err) { }
  }
  var chuDe = (laQuanLy ? '[Quản lý] Lượt mượn mới ' : '[Phim trường Lạc Hồng] Xác nhận mượn phim trường ') + maLuot + ' · ' + f(r[C.muon]) + ' – ' + r[C.ten];
  MailApp.sendEmail(toi, chuDe,
    'Khoa CNTT đã ghi nhận đăng ký mượn phim trường của ' + r[C.ten] + ' (' + maLuot + '): nhận phòng ' + f(r[C.muon]) + ', trả phòng ' + f(r[C.tra]) +
    '. Nhớ chụp hình không gian phòng trước khi nhận và sau khi trả.', opts);
}

/** Báo cho người đăng ký: không mượn được vì khung giờ đã có người mượn (chỉ nêu giờ bận, không nêu tên người mượn). */
function guiEmailTrungLich_(r, biTrung) {
  var cfg = docCauHinh_(), linkMuon = docCauHinhMap_('Link biểu mẫu mượn phòng');
  var gio = biTrung.map(function (x) { return dinhDangGio_(x[C.muon]) + ' → ' + dinhDangGio_(x[C.tra]); });
  var noiDung =
    '<p style="margin:0 0 12px">Chào <b>' + esc_(r[C.ten]) + '</b>,</p>' +
    '<p style="margin:0 0 12px"><b style="color:#8A1C2C">Đăng ký của bạn không thực hiện được</b> vì trong khung giờ này phim trường đã có người mượn.</p>' +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Mã đăng ký', r[C.maLuot]) + dongTT_('Giờ bạn chọn', dinhDangGio_(r[C.muon]) + ' → ' + dinhDangGio_(r[C.tra])) +
    gio.map(function (g) { return dongTT_('Đã có người mượn', g); }).join('') + '</table>' +
    '<p style="margin:16px 0 0">Vui lòng đăng ký lại với khung giờ khác, không chồng lên giờ đã có người mượn ở trên.</p>' +
    (linkMuon ? '<p style="text-align:center;margin:18px 0"><a href="' + esc_(linkMuon) + '" style="display:inline-block;background:#203C9E;color:#FFFFFF;padding:12px 26px;border-radius:999px;font-weight:bold;text-decoration:none">Đăng ký giờ khác</a></p>' : '') +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) + '<br>Email này được gửi tự động từ hệ thống đăng ký mượn phim trường của Khoa CNTT.</p>';
  MailApp.sendEmail(String(r[C.email]), '[Phim trường Lạc Hồng] Không mượn được phim trường – trùng lịch (' + r[C.maLuot] + ')',
    'Đăng ký của bạn không thực hiện được vì trong khung giờ này phim trường đã có người mượn: ' + gio.join('; ') +
    '. Vui lòng đăng ký lại giờ khác' + (linkMuon ? ': ' + linkMuon : '.'),
    { htmlBody: khungEmail_('Khung giờ này đã có người mượn', noiDung), name: 'Phim trường Lạc Hồng' });
}

/** Báo cho người đăng ký: không mượn được vì giờ trả không sau giờ mượn. */
function guiEmailSaiGio_(r) {
  var cfg = docCauHinh_(), linkMuon = docCauHinhMap_('Link biểu mẫu mượn phòng');
  var noiDung =
    '<p style="margin:0 0 12px">Chào <b>' + esc_(r[C.ten]) + '</b>,</p>' +
    '<p style="margin:0 0 12px"><b style="color:#8A1C2C">Đăng ký của bạn không thực hiện được</b> vì thời gian chưa hợp lệ: ' + esc_(String(r[C.ghiChu]).toLowerCase()) + '.</p>' +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Mã đăng ký', r[C.maLuot]) + dongTT_('Giờ mượn bạn chọn', dinhDangGio_(r[C.muon])) + dongTT_('Giờ trả bạn chọn', dinhDangGio_(r[C.tra])) + '</table>' +
    '<p style="margin:16px 0 0">Vui lòng kiểm tra lại ngày, giờ (chú ý sáng/chiều) và đăng ký lại.</p>' +
    (linkMuon ? '<p style="text-align:center;margin:18px 0"><a href="' + esc_(linkMuon) + '" style="display:inline-block;background:#203C9E;color:#FFFFFF;padding:12px 26px;border-radius:999px;font-weight:bold;text-decoration:none">Đăng ký lại</a></p>' : '') +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) + '<br>Email này được gửi tự động từ hệ thống đăng ký mượn phim trường của Khoa CNTT.</p>';
  MailApp.sendEmail(String(r[C.email]), '[Phim trường Lạc Hồng] Không mượn được phim trường – sai giờ (' + r[C.maLuot] + ')',
    'Đăng ký của bạn không thực hiện được. ' + r[C.ghiChu] + ' (mượn ' + dinhDangGio_(r[C.muon]) + ', trả ' + dinhDangGio_(r[C.tra]) +
    '). Vui lòng đăng ký lại' + (linkMuon ? ': ' + linkMuon : '.'),
    { htmlBody: khungEmail_('Thời gian mượn chưa hợp lệ', noiDung), name: 'Phim trường Lạc Hồng' });
}

function guiEmailKhaoSat_(r, maLuot, linkKs, cfg) {
  var form = FormApp.openById(docCauHinhMap_('ID biểu mẫu khảo sát (tự động)'));
  var items = form.getItems();
  var itMa = null, itDiem = null;
  items.forEach(function (it) {
    if (it.getTitle() === KS.maLuot) itMa = it.asTextItem();
    if (it.getTitle() === KS.diem) itDiem = it.asScaleItem();
  });
  var link = function (diem) {
    var resp = form.createResponse();
    if (itMa) resp.withItemResponse(itMa.createResponse(maLuot));
    if (diem && itDiem) resp.withItemResponse(itDiem.createResponse(diem));
    return resp.toPrefilledUrl();
  };
  var nut = [1, 2, 3, 4, 5].map(function (d) {
    var mau = d >= 4 ? '#1D4F9F' : (d === 3 ? '#9A7726' : '#8A1C2C');
    return '<a href="' + link(d) + '" style="display:inline-block;width:48px;height:48px;line-height:48px;margin:0 4px;border-radius:50%;background:' + mau +
      ';color:#fff;font-size:18px;font-weight:bold;text-align:center;text-decoration:none">' + d + '</a>';
  }).join('');

  var noiDung =
    '<p style="margin:0 0 12px">Chào <b>' + esc_(r[C.ten]) + '</b>,</p>' +
    '<p style="margin:0 0 12px">Cảm ơn bạn đã sử dụng phim trường – Cơ sở 4 (lượt <b>' + esc_(maLuot) + '</b>, ' +
    esc_(dinhDangGio_(r[C.muon])) + ' → ' + esc_(dinhDangGio_(r[C.tra])) + '). Bạn dành 1 phút đánh giá giúp Khoa nhé.</p>' +
    '<p style="margin:16px 0 8px;font-weight:bold;color:#8A1C2C">Bạn hài lòng với buổi sử dụng phòng ở mức nào?</p>' +
    '<div style="text-align:center;margin:6px 0 4px">' + nut + '</div>' +
    '<div style="text-align:center;font-size:12px;color:#7D6B5B;margin-bottom:16px">1 = Rất không hài lòng · 5 = Rất hài lòng</div>' +
    '<p style="margin:0 0 12px">Bấm vào một số để mở phiếu khảo sát (đã điền sẵn), rồi chọn đánh giá cho không gian, phông nền, ánh sáng, âm thanh, vệ sinh và thủ tục — chỉ cần bấm chọn.</p>' +
    '<p style="text-align:center;margin:18px 0"><a href="' + link(0) + '" style="display:inline-block;background:#203C9E;color:#FFFFFF;padding:12px 26px;border-radius:999px;font-weight:bold;text-decoration:none">Làm khảo sát</a></p>' +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) + '<br>Email này được gửi tự động từ hệ thống phim trường của Khoa CNTT.</p>';

  MailApp.sendEmail(String(r[C.email]), '[Phim trường Lạc Hồng] Khảo sát sau khi sử dụng phim trường (' + maLuot + ')',
    'Cảm ơn bạn đã sử dụng phim trường. Mời bạn làm khảo sát 1 phút: ' + link(0),
    { htmlBody: khungEmail_('Bạn thấy buổi sử dụng phim trường thế nào?', noiDung), name: 'Phim trường Lạc Hồng' });
}

function htmlNoiQuy_() {
  var stt = 0;
  return noiQuy_().map(function (muc) {
    var items = muc[1].map(function (d) {
      stt++;
      return '<tr><td style="vertical-align:top;padding:3px 10px 3px 0;color:#1D4F9F;font-weight:bold">' + stt + '.</td><td style="padding:3px 0;color:#3A2A22">' + esc_(d) + '</td></tr>';
    }).join('');
    return '<p style="margin:16px 0 6px;font-weight:bold;color:#8A1C2C;letter-spacing:.04em">◆ ' + esc_(muc[0]) + '</p><table style="border-collapse:collapse;font-size:14px;line-height:1.5">' + items + '</table>';
  }).join('');
}

/* ---------------- BÁO CÁO TỰ ĐỘNG ---------------- */

function taoBaoCao_(ss) {
  var sh = ss.getSheetByName(TEN_BC) || ss.insertSheet(TEN_BC, 3);
  sh.clear();
  var MP = "'" + TEN_MP + "'";
  var DS = "'" + TEN_DS + "'";
  var KSs = "'" + TEN_KS + "'";
  sh.getRange('A1').setValue('BÁO CÁO PHÒNG STUDIO – CƠ SỞ 4 (tự cập nhật)').setFontSize(15).setFontWeight('bold').setFontColor('#8A1C2C');
  sh.getRange('A2').setFormula(congThuc_('="Cập nhật: "&TEXT(NOW(),"dd/MM/yyyy HH:mm")')).setFontColor('#7D6B5B');

  var KH = MP + '!O2:O,"<>' + TT.HUY + '",' + MP + '!O2:O,"<>' + TT.TRUNG + '",' + MP + '!O2:O,"<>' + TT.SAI + '"';
  var tong = [
    ['Chỉ số', 'Giá trị'],
    ['Tổng lượt mượn', '=COUNTIFS(' + MP + '!H2:H,"<>",' + KH + ')'],
    ['Tổng giờ sử dụng', '=SUMIFS(' + MP + '!J2:J,' + KH + ')'],
    ['Lượt mượn hôm nay', '=COUNTIFS(' + MP + '!H2:H,">="&TODAY(),' + MP + '!H2:H,"<"&TODAY()+1,' + KH + ')'],
    ['Lượt mượn tháng này', '=COUNTIFS(' + MP + '!H2:H,">="&EOMONTH(TODAY(),-1)+1,' + MP + '!H2:H,"<"&EOMONTH(TODAY(),0)+1,' + KH + ')'],
    ['Lượt mượn năm nay', '=COUNTIFS(' + MP + '!H2:H,">="&DATE(YEAR(TODAY()),1,1),' + MP + '!H2:H,"<"&DATE(YEAR(TODAY())+1,1,1),' + KH + ')'],
    ['Lượt chờ gửi mail', '=COUNTIF(' + MP + '!O2:O,"' + TT.CHO + '")'],
    ['Lượt đã khảo sát', '=COUNTIF(' + MP + '!Q2:Q,"Đã trả lời")'],
    ['Lượt xong, không khảo sát', '=COUNTIF(' + MP + '!Q2:Q,"Không khảo sát")'],
    ['Lượt đã hủy', '=COUNTIF(' + MP + '!O2:O,"' + TT.HUY + '")'],
    ['Lượt bị từ chối do trùng lịch', '=COUNTIF(' + MP + '!O2:O,"' + TT.TRUNG + '")'],
    ['Lượt bị từ chối do sai giờ', '=COUNTIF(' + MP + '!O2:O,"' + TT.SAI + '")'],
    ['Điểm hài lòng trung bình (1–5)', '=IFERROR(ROUND(AVERAGE(' + KSs + '!E2:E),2),"–")'],
    ['Số đơn vị đã mượn', '=IF(COUNTA(' + MP + '!F2:F)=0,0,COUNTUNIQUE(FILTER(' + MP + '!F2:F,' + MP + '!F2:F<>"")))'],
    ['Lượt xác nhận đã đọc nội quy', '=COUNTA(' + DS + '!D2:D)']
  ];
  tong.forEach(function (r) { r[1] = congThuc_(r[1]); });
  sh.getRange(4, 1, tong.length, 2).setValues(tong);
  tieuDeBang_(sh.getRange(4, 1, 1, 2));
  sh.getRange(5, 2, tong.length - 1, 1).setFontWeight('bold').setHorizontalAlignment('right');

  var nguon = MP + '!A2:T';
  var huy = " and O <> '" + TT.HUY + "' and O <> '" + TT.TRUNG + "' and O <> '" + TT.SAI + "'";
  sh.getRange('D4').setValue('THEO NĂM').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('D5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select year(H), count(H), sum(J) where H is not null' + huy + ' group by year(H) order by year(H) desc label year(H) \'Năm\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  sh.getRange('H4').setValue('THEO THÁNG').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('H5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select year(H), month(H)+1, count(H), sum(J) where H is not null' + huy + ' group by year(H), month(H)+1 order by year(H) desc, month(H)+1 desc label year(H) \'Năm\', month(H)+1 \'Tháng\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  sh.getRange('M4').setValue('THEO ĐƠN VỊ / KHOA').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('M5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select F, count(F), sum(J), avg(S) where F is not null and F <> \'\'' + huy + ' group by F order by count(F) desc label F \'Đơn vị / Khoa\', count(F) \'Lượt mượn\', sum(J) \'Tổng giờ\', avg(S) \'Điểm TB\'",0),"Chưa có dữ liệu")'));
  sh.getRange('R4').setValue('THEO NGÀY (60 ngày gần nhất)').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('R5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select toDate(H), count(H), sum(J) where H is not null' + huy + ' group by toDate(H) order by toDate(H) desc limit 60 label toDate(H) \'Ngày\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  sh.getRange('R6:R70').setNumberFormat('dd/MM/yyyy');
  sh.getRange('V4').setValue('LỊCH MƯỢN SẮP TỚI').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('V5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select P, H, I, C, F, G, O where H >= now()' + huy + ' order by H asc limit 30 label P \'Mã lượt\', H \'Nhận phòng\', I \'Trả phòng\', C \'Người mượn\', F \'Đơn vị\', G \'Điện thoại\', O \'Tình trạng\'",0),"Chưa có lịch sắp tới")'));
  sh.getRange('W6:X40').setNumberFormat('dd/MM/yyyy HH:mm');

  [['D5:F5'], ['H5:K5'], ['M5:P5'], ['R5:T5'], ['V5:AB5']].forEach(function (a) { tieuDeBang_(sh.getRange(a[0])); });
  sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 90); sh.setColumnWidth(3, 30);
  sh.setColumnWidth(13, 200); sh.setColumnWidth(18, 100);
  sh.setColumnWidth(22, 80); sh.setColumnWidth(23, 135); sh.setColumnWidth(24, 135); sh.setColumnWidth(25, 170); sh.setColumnWidth(26, 150);
  sh.setFrozenRows(2);
}

function tieuDeBang_(rg) {
  rg.setFontWeight('bold').setBackground('#F3E9D2').setFontColor('#3A2A22');
}

/* ---------------- TIỆN ÍCH ---------------- */

var _ch = null; // đọc trang Cấu hình 1 lần cho mỗi lần chạy
function banDoCauHinh_() {
  if (_ch) return _ch;
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_CH);
  var m = {};
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { m[r[0]] = String(r[1]).trim(); });
  }
  return (_ch = m);
}

function docCauHinhMap_(nhan) { return banDoCauHinh_()[nhan] || ''; }

function themCauHinhNeuThieu_(nhan, giaTri) {
  var m = banDoCauHinh_();
  if (!(nhan in m)) {
    _ch = null;
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_CH);
    var vals = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
    var dongGhiChu = 0;
    for (var i = 0; i < vals.length; i++) if (String(vals[i][0]).indexOf('Ghi chú:') === 0) dongGhiChu = i + 1;
    if (dongGhiChu) {
      if (dongGhiChu > 2 && String(vals[dongGhiChu - 2][0]) === '') dongGhiChu--;
      sh.insertRowBefore(dongGhiChu);
      sh.getRange(dongGhiChu, 1, 1, 2).setValues([[nhan, giaTri]]);
      sh.getRange(dongGhiChu, 1).setFontWeight('bold').setBackground('#F3E9D2').setFontStyle('normal').setFontColor('#000000');
      sh.getRange(dongGhiChu, 2).setFontStyle('normal').setFontColor('#000000');
    } else {
      sh.appendRow([nhan, giaTri]);
      sh.getRange(sh.getLastRow(), 1).setFontWeight('bold').setBackground('#F3E9D2');
    }
  }
}

function docNgayGio_(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  var m = String(v).match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return null;
  return Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5], 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm');
}

/** Đổi dấu phẩy ngăn đối số thành chấm phẩy nếu bảng tính dùng định dạng như Việt Nam. */
function congThuc_(s) {
  var loc = SpreadsheetApp.getActive().getSpreadsheetLocale() || '';
  if (!/^(vi|de|fr|es|it|pt|ru|nl|id|tr|pl|cs|da|fi|nb|sv|uk|ro|hu)/.test(loc)) return s;
  var out = '', q = false;
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === '"') q = !q;
    out += (!q && ch === ',') ? ';' : ch;
  }
  return out;
}

/** Khi quản lý chọn "Xong" ở cột Tình trạng mà người mượn chưa khảo sát → ghi "Không khảo sát". */
function onEdit(e) {
  try {
    var sh = e.range.getSheet();
    try { xoaNhoTheoTrang_(sh.getName()); } catch (err) { }   // trang web thấy ngay phần vừa sửa tay
    if (sh.getName() !== TEN_MP || e.range.getLastRow() < 2) return;
    var cot = C.tinhTrang + 1;
    if (cot < e.range.getColumn() || cot > e.range.getLastColumn()) return;
    var r0 = Math.max(2, e.range.getRow()), h = e.range.getLastRow() - r0 + 1;
    var tt = sh.getRange(r0, cot, h, 1).getValues();
    var ks = sh.getRange(r0, C.ks + 1, h, 1).getValues();
    var doi = false;
    for (var i = 0; i < h; i++) {
      if (tt[i][0] === TT.XONG && ks[i][0] !== 'Đã trả lời' && ks[i][0] !== 'Không khảo sát') { ks[i][0] = 'Không khảo sát'; doi = true; }
    }
    if (doi) sh.getRange(r0, C.ks + 1, h, 1).setValues(ks);
  } catch (err) { }
}

/** Chạy lại để dựng lại trang "Báo cáo". */
function taoLaiBaoCao() { taoBaoCao_(SpreadsheetApp.getActive()); }


/* ---------------- TRANG WEB (Web App) ----------------
 * Landing page lấy từ file "webapp.html" trên Google Drive (thư mục studio_cs4).
 * Sửa trang: thay file đó trên Drive (giữ nguyên tên file / ID), trang web tự cập nhật sau tối đa 10 phút
 * (hoặc chạy hàm "lamMoiTrangWeb" để cập nhật ngay).
 * Ảnh trình chiếu: dán link ảnh vào các ô "Ảnh trình chiếu …" trong trang "Cấu hình".
 */
var ID_FILE_TRANG_WEB = '1dvLtmt5GATmVMAjUZk3ur64N2FHSbVUM';
var SO_O_ANH = 6;

/** Ảnh trình chiếu + nội dung trang bìa: lưu tạm 5 phút để không đọc sheet mỗi lượt truy cập. */
function layDuLieuTrangWeb_(cache) {
  var dl = cache.get('trangWebDuLieu'), d;
  if (dl) return JSON.parse(dl);
  d = { anh: [], nd: {} };
  try { d.anh = layAnhTrinhChieu_(); } catch (err) { }
  try { d.nd = layNoiDungTrangWeb_(); } catch (err) { }
  try { d.icon = docCauHinhMap_('ID ảnh favicon (tự động)'); } catch (err) { }
  try { cache.put('trangWebDuLieu', JSON.stringify(d), 300); } catch (err) { }
  return d;
}

function doGet(e) {
  var cache = CacheService.getScriptCache();
  // ?duLieu=1 → trả JSON (ảnh trình chiếu + chữ trang bìa) cho bản GitHub Pages tự cập nhật theo trang Cấu hình
  if (e && e.parameter && e.parameter.duLieu) {
    var dj = layDuLieuTrangWeb_(cache);
    return ContentService.createTextOutput(JSON.stringify({ anh: dj.anh, nd: dj.nd, noiDung: noiDungAnToan_() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var html = docCacheLon_(cache, 'trangWeb');
  if (!html) {
    var tep; try { tep = DriveApp.getFileById(ID_FILE_TRANG_WEB); } catch (err) { tep = DriveApp.getFilesByName('webapp.html').next(); }   // tài khoản mới: tìm theo tên
    html = tep.getBlob().getDataAsString('UTF-8');
    ghiCacheLon_(cache, 'trangWeb', html, 21600);
  }
  var d = layDuLieuTrangWeb_(cache);
  html = html.replace('/*SLIDES*/[]', JSON.stringify(d.anh).replace(/</g, '\\x3c'))
             .replace('/*CFG*/{}', JSON.stringify(d.nd).replace(/</g, '\\x3c'))
             .replace('/*NOIDUNG*/null', function () { return JSON.stringify(noiDungAnToan_()).replace(/</g, '\\x3c'); });
  var out = HtmlService.createHtmlOutput(html)
    .setTitle('Phim trường Lạc Hồng · Khoa CNTT – Đại học Lạc Hồng')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  var idIcon = d.icon;
  if (idIcon) { try { out.setFaviconUrl('https://lh3.googleusercontent.com/d/' + idIcon + '=s64#.png'); } catch (err) { } }
  return out;
}

/** Đặt logo trường (file "favicon.png" trên Drive) làm biểu tượng tab của trang web. */
function caiDatFavicon() {
  var it = DriveApp.getFilesByName('favicon.png');
  if (!it.hasNext()) throw new Error('Không tìm thấy file favicon.png trên Drive');
  var f = it.next();
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { }
  themCauHinhNeuThieu_('ID ảnh favicon (tự động)', '');
  ghiCauHinh_('ID ảnh favicon (tự động)', f.getId());
  Logger.log(f.getId() + ' · ' + f.getSharingAccess());
}

/** Đọc các ô "Ảnh trình chiếu …" trong trang Cấu hình, trả về danh sách link ảnh hiển thị được. */
function layAnhTrinhChieu_() {
  var m = banDoCauHinh_();
  var nhan = Object.keys(m).filter(function (k) { return /^Ảnh trình chiếu/.test(k); })
    .sort(function (a, b) { return (parseInt(a.replace(/\D+/g, ''), 10) || 0) - (parseInt(b.replace(/\D+/g, ''), 10) || 0); });
  var links = nhan.map(function (k) { return m[k]; }).filter(function (x) { return x; });
  if (!links.length) return [];
  var cache = CacheService.getScriptCache();
  var khoa = 'anh:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, links.join('|')));
  var c = cache.get(khoa);
  if (c) return JSON.parse(c);
  var out = links.map(chuyenLinkAnh_).filter(function (x) { return x; });
  try { cache.put(khoa, JSON.stringify(out), 21600); } catch (err) { }
  return out;
}

/** Link Google Drive → link ảnh xem được trên web (tự mở quyền "Bất kỳ ai có đường liên kết"). Link ảnh thường giữ nguyên. */
function chuyenLinkAnh_(link) {
  link = String(link).trim();
  if (/drive\.google\.com|docs\.google\.com/.test(link) || /^[-\w]{25,}$/.test(link)) {
    var id = layIdDrive_(link);
    if (!id) return '';
    try { DriveApp.getFileById(id).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { }
    return 'https://lh3.googleusercontent.com/d/' + id + '=w1600';
  }
  return /^https:\/\//.test(link) ? link : '';
}

/** Thêm các ô "Ảnh trình chiếu 1…6" vào trang Cấu hình (chạy 1 lần). */
function caiDatTrinhChieu() {
  for (var i = 1; i <= SO_O_ANH; i++) themCauHinhNeuThieu_('Ảnh trình chiếu ' + i + ' (link Google Drive hoặc link ảnh)', '');
}

/** Xóa bộ nhớ đệm để trang web cập nhật ngay sau khi thay file webapp.html hoặc đổi ảnh. */
function lamMoiTrangWeb() {
  var c = CacheService.getScriptCache(), n = parseInt(c.get('trangWeb#n'), 10) || 0, k = ['trangWeb', 'trangWeb#n', 'trangWebDuLieu'];
  for (var i = 0; i < n; i++) k.push('trangWeb#' + i);
  c.removeAll(k);
}

/* CacheService chỉ nhận tối đa 100KB mỗi ô → chia trang web (~250KB) thành nhiều ô. */
function ghiCacheLon_(c, khoa, s, giay) {
  try {
    var o = {}, n = Math.ceil(s.length / 30000);
    for (var i = 0; i < n; i++) o[khoa + '#' + i] = s.substr(i * 30000, 30000);
    o[khoa + '#n'] = String(n);
    c.putAll(o, giay);
  } catch (err) { }
}
function docCacheLon_(c, khoa) {
  var n = parseInt(c.get(khoa + '#n'), 10);
  if (!n) return null;
  var k = []; for (var i = 0; i < n; i++) k.push(khoa + '#' + i);
  var o = c.getAll(k), s = '';
  for (var j = 0; j < n; j++) { if (o[k[j]] == null) return null; s += o[k[j]]; }
  return s;
}


/** Kiểm tra nhanh: ghi ra nhật ký các ô ảnh trình chiếu và link ảnh sẽ dùng. */
function kiemTraTrinhChieu() {
  var m = banDoCauHinh_();
  Object.keys(m).forEach(function (k) { if (/nh/.test(k) && /chi/.test(k)) Logger.log(JSON.stringify(k) + ' => ' + m[k]); });
  lamMoiTrangWeb();
  Logger.log(JSON.stringify(layAnhTrinhChieu_()));
  Object.keys(m).forEach(function (k) { if (/^Ảnh trình chiếu/.test(k) && m[k]) { try { Logger.log(k.slice(0, 18) + ': ' + DriveApp.getFileById(layIdDrive_(m[k])).getSharingAccess()); } catch (e) { Logger.log(k.slice(0, 18) + ': ' + e.message); } } });
}

/* ===== Nội dung trang bìa chỉnh ở trang "Cấu hình" ===== */
var CH_WEB = [
  ['dongNho', 'Trang web · Dòng giới thiệu', 'Khoa Công nghệ Thông tin – Đại học Lạc Hồng'],
  ['tieuDe', 'Trang web · Tiêu đề (cụm chữ trong [ ] được tô đỏ)', 'Phim trường [Lạc Hồng]'],
  ['moTa', 'Trang web · Mô tả', 'Phông vô cực, phông nền màu và hệ thống đèn cho học tập, quay dựng. Đọc nội quy trước khi đăng ký mượn phòng.'],
  ['chuNut', 'Trang web · Chữ trên nút đăng ký', 'Đăng ký mượn phòng'],
  ['noiNhanTra', 'Trang web · Nơi nhận – trả thiết bị', 'Phòng F401, Cơ sở 4']
];
function layNoiDungTrangWeb_() {
  var m = banDoCauHinh_(), o = {};
  CH_WEB.forEach(function (x) { if (m[x[1]]) o[x[0]] = m[x[1]]; });
  return o;
}
/** Thêm các ô nội dung trang web vào trang "Cấu hình" (chạy 1 lần). */
function caiDatTrangWeb() {
  CH_WEB.forEach(function (x) { themCauHinhNeuThieu_(x[1], x[2]); });
  lamMoiTrangWeb();
}


/* ---------------- LỊCH GOOGLE "Mượn phim trường" ----------------
 * Mỗi lượt đăng ký mượn phòng → 1 sự kiện trên lịch "Mượn phim trường" của tài khoản chạy script.
 * Ghi ngắn: ai mượn, thời gian, làm gì. Chi tiết xem ở trang "Mượn phòng".
 * Tình trạng "Hủy" → xóa sự kiện. Đổi giờ mượn/trả trong sheet → sự kiện tự cập nhật (mỗi 10 phút).
 */
var TEN_LICH = 'Mượn phim trường';
var TEN_FILE_HE_THONG = 'Hệ thống đăng ký mượn phòng studio TTĐPT';

function layLich_() {
  var id = docCauHinhMap_('ID lịch Google (tự động)');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    var ds = CalendarApp.getOwnedCalendarsByName(TEN_LICH);
    cal = ds.length ? ds[0] : CalendarApp.createCalendar(TEN_LICH, {
      color: CalendarApp.Color.RED, timeZone: 'Asia/Ho_Chi_Minh',
      summary: 'Lịch mượn Phim trường Lạc Hồng, Cơ sở 4. Tự tạo từ Google Sheet "' + TEN_FILE_HE_THONG + '".'
    });
    themCauHinhNeuThieu_('ID lịch Google (tự động)', '');
    ghiCauHinh_('ID lịch Google (tự động)', cal.getId());
  }
  return cal;
}

function noiDungSuKien_(r, link) {
  var lyDo = String(r[C.lyDo] || '').replace(/\s+/g, ' ').trim();
  if (lyDo.length > 220) lyDo = lyDo.slice(0, 217) + '…';
  return [
    'Mã: ' + r[C.maLuot],
    'Người mượn: ' + r[C.ten] + (r[C.ma] ? ' (' + r[C.ma] + ')' : '') + (r[C.donVi] ? ' – ' + r[C.donVi] : ''),
    'SĐT: ' + (r[C.sdt] || '—'),
    'Làm gì: ' + (lyDo || '—'),
    '',
    'Chi tiết: ' + link
  ].join('\n');
}

/** Đồng bộ trang "Mượn phòng" → lịch Google. Chạy tự động sau mỗi đăng ký và mỗi 10 phút. */
function dongBoLich_(chiMa) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(TEN_MP);
  if (!sh || sh.getLastRow() < 2) return 0;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues()
    .filter(function (r) {
      return r[C.maLuot] && (!chiMa || chiMa.indexOf(r[C.maLuot]) >= 0) &&
        r[C.muon] instanceof Date && r[C.tra] instanceof Date && r[C.tra] > r[C.muon];
    });
  if (!rows.length) return 0;
  var cal = layLich_();
  var tu = new Date(Math.min.apply(null, rows.map(function (r) { return r[C.muon].getTime(); })) - 864e5 * 366);
  var den = new Date(Math.max.apply(null, rows.map(function (r) { return r[C.tra].getTime(); })) + 864e5 * 366);
  var coSan = {};
  cal.getEvents(tu, den).forEach(function (ev) { var t = ev.getTag('maLuot'); if (t) coSan[t] = ev; });
  var link = ss.getUrl() + '#gid=' + sh.getSheetId();
  var diaDiem = docCauHinhMap_('Địa điểm') || 'Phim trường Lạc Hồng – Cơ sở 4';
  var doi = 0;
  rows.forEach(function (r) {
    var ev = coSan[r[C.maLuot]];
    if (khongGiuCho_(r[C.tinhTrang])) { if (ev) { ev.deleteEvent(); doi++; } return; }
    var tieuDe = 'Phim trường · ' + r[C.ten] + (r[C.donVi] ? ' (' + r[C.donVi] + ')' : '');
    var moTa = noiDungSuKien_(r, link);
    if (!ev) {
      ev = cal.createEvent(tieuDe, r[C.muon], r[C.tra], { description: moTa, location: diaDiem });
      ev.setTag('maLuot', String(r[C.maLuot]));
      doi++;
      return;
    }
    if (ev.getStartTime().getTime() !== r[C.muon].getTime() || ev.getEndTime().getTime() !== r[C.tra].getTime()) { ev.setTime(r[C.muon], r[C.tra]); doi++; }
    if (ev.getTitle() !== tieuDe) ev.setTitle(tieuDe);
    if (ev.getDescription() !== moTa) ev.setDescription(moTa);
  });
  return doi;
}

/** Chạy 1 lần: đổi tên file, tạo lịch "Mượn phim trường" và đưa các lượt mượn đã có lên lịch. */
function caiDatLich() {
  SpreadsheetApp.getActive().rename(TEN_FILE_HE_THONG);
  var cal = layLich_();
  var n = dongBoLich_();
  Logger.log('Lịch: ' + cal.getName() + ' · ' + cal.getId() + ' · đã cập nhật ' + n + ' sự kiện');
}


/* ---------------- CHỈ CHẠY KHI CÓ LƯỢT MƯỢN ----------------
 * Không còn hẹn giờ chạy cố định mỗi 10 phút. Hệ thống chỉ hẹn lần kiểm tra kế tiếp khi có việc cần làm:
 *   – lượt mượn đang "Chờ gửi" email  → hẹn đúng lúc đủ số phút chờ (mặc định 10 phút sau khi đăng ký);
 *   – lượt mượn "Đã gửi mail", chưa gửi khảo sát → hẹn đúng lúc giờ trả phòng + số phút chờ khảo sát.
 * Không còn lượt nào cần xử lý (tuần không ai mượn, tất cả đã Xong/Hủy) → không hẹn gì, không chạy.
 */
function henLanChayTiep_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'guiEmailMuonDinhKy') ScriptApp.deleteTrigger(t);
  });
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP);
  if (!sh || sh.getLastRow() < 2) return null;
  var m = banDoCauHinh_();
  var treMs = (parseFloat(m['Gửi email sau khi đăng ký (phút)']) || 10) * 60000;
  var treKsMs = (parseFloat(m['Gửi khảo sát sau giờ trả phòng (phút)']) || 30) * 60000;
  var coKs = !!m['Link biểu mẫu khảo sát'];
  var sapToi = null;
  sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues().forEach(function (r) {
    if (khongGiuCho_(r[C.tinhTrang]) || r[C.tinhTrang] === TT.XONG) return;
    var luc = null;
    if (r[C.ttMail] === 'Chờ gửi' && r[C.tg] instanceof Date) luc = r[C.tg].getTime() + treMs;
    else if (lanLoiMail_(r) && lanLoiMail_(r) < 3 && r[C.tgMail] instanceof Date) luc = r[C.tgMail].getTime() + 15 * 60000;
    else if (coKs && r[C.ttMail] === 'Đã gửi' && !r[C.ks] && r[C.tinhTrang] === TT.DA_GUI && r[C.tra] instanceof Date) luc = r[C.tra].getTime() + treKsMs;
    if (luc !== null && (sapToi === null || luc < sapToi)) sapToi = luc;
  });
  if (sapToi === null) return null;
  var lan = new Date(Math.max(sapToi, Date.now() + 60000));
  ScriptApp.newTrigger('guiEmailMuonDinhKy').timeBased().at(lan).create();
  return lan;
}

/** Khi quản lý sửa trang "Mượn phòng" (giờ mượn/trả, tình trạng…): cập nhật lịch Google và hẹn lại lần kiểm tra. */
var COT_LICH = [C.ten, C.donVi, C.sdt, C.muon, C.tra, C.lyDo, C.tinhTrang];   // cột ảnh hưởng tới lịch
var COT_HEN = [C.muon, C.tra, C.ttMail, C.tinhTrang, C.ks];                  // cột ảnh hưởng tới lần chạy kế tiếp

/**
 * Quản lý sửa giờ hoặc tình trạng:
 *  – chọn lại "Chờ gửi mail" cho lượt bị từ chối: giờ hợp lệ và còn trống → nhận lượt mượn, gửi email xác nhận;
 *    còn trùng → trả về "Trùng lịch", giờ trả vẫn không sau giờ mượn → trả về "Sai giờ";
 *  – sửa làm một lượt đang giữ phòng chồng giờ lượt khác → chỉ cảnh báo, quyền quyết định thuộc quản lý.
 */
function kiemTraTrungKhiSua_(sh, r0, h) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues();
    var bao = [];
    for (var i = r0 - 2; i < r0 - 2 + h && i < rows.length; i++) {
      var r = rows[i], tt = r[C.tinhTrang];
      if (!r[C.maLuot] || (tt !== TT.CHO && tt !== TT.DA_GUI)) continue;
      var tungBiTuChoi = /báo (trùng|sai giờ)/.test(r[C.ttMail]);
      if (r[C.muon] instanceof Date && r[C.tra] instanceof Date && r[C.tra] <= r[C.muon]) {
        if (tungBiTuChoi) { sh.getRange(i + 2, C.tinhTrang + 1).setValue(TT.SAI); r[C.tinhTrang] = TT.SAI; }
        bao.push(r[C.maLuot] + ': giờ trả phải sau giờ mượn' + (tungBiTuChoi ? ' – chưa nhận được' : ''));
        continue;
      }
      var trung = timLuotTrung_(rows, r[C.muon], r[C.tra], r[C.maLuot]).map(function (x) { return x[C.maLuot]; });
      if (trung.length) {
        if (tungBiTuChoi) { sh.getRange(i + 2, C.tinhTrang + 1).setValue(TT.TRUNG); r[C.tinhTrang] = TT.TRUNG; }
        bao.push(r[C.maLuot] + ' trùng giờ với ' + trung.join(', ') + (tungBiTuChoi ? ' – chưa nhận được' : ''));
      } else if (tungBiTuChoi) {
        sh.getRange(i + 2, C.ttMail + 1, 1, 3).setValues([['Chờ gửi', '', '']]);
        sh.getRange(i + 2, C.tinhTrang + 1).setValue(TT.CHO);
        r[C.tinhTrang] = TT.CHO;
      }
    }
    SpreadsheetApp.flush();
    if (bao.length) sh.getParent().toast(bao.join('\n'), 'Kiểm tra lịch mượn', 15);
  } finally {
    lock.releaseLock();
  }
}

/** Chạy 1 lần sau khi cập nhật mã: thêm tình trạng "Trùng lịch", "Sai giờ", đổi lời nhắn của biểu mẫu, dựng lại Báo cáo. */
function caiDatChongTrung() {
  var ss = SpreadsheetApp.getActive();
  taoTrangMuonPhong_(ss);
  FormApp.openById(docCauHinhMap_('ID biểu mẫu mượn phòng (tự động)')).setConfirmationMessage(LOI_CAM_ON_MP);
  taoBaoCao_(ss);
}

function khiSuaMuonPhong(e) {
  try {
    var sh = e.range.getSheet();
    if (sh.getName() !== TEN_MP || e.range.getLastRow() < 2) return;
    var c1 = e.range.getColumn() - 1, c2 = e.range.getLastColumn() - 1;
    var cham = function (ds) { return ds.some(function (c) { return c >= c1 && c <= c2; }); };
    var r0 = Math.max(2, e.range.getRow());
    if (cham([C.muon, C.tra, C.tinhTrang])) kiemTraTrungKhiSua_(sh, r0, e.range.getLastRow() - r0 + 1);
    if (cham(COT_LICH)) {
      var ma = sh.getRange(r0, C.maLuot + 1, e.range.getLastRow() - r0 + 1, 1).getValues()
        .map(function (x) { return x[0]; }).filter(String);
      if (ma.length) dongBoLich_(ma);
    }
    if (cham(COT_HEN)) henLanChayTiep_();
    SpreadsheetApp.flush(); doiPhienBan_('phong');
  } catch (err) { console.error(err); }
}

/** Chạy 1 lần: bỏ hẹn giờ cố định 10 phút, chuyển sang chỉ chạy khi có lượt mượn. */
function caiDatTuDong() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'khiSuaMuonPhong') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('khiSuaMuonPhong').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  var lan = henLanChayTiep_();
  Logger.log(lan ? 'Lần kiểm tra kế tiếp: ' + Utilities.formatDate(lan, 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy') : 'Hiện không có lượt mượn cần xử lý — hệ thống nghỉ, chờ đăng ký mới.');
  ScriptApp.getProjectTriggers().forEach(function (t) { Logger.log('Trigger: ' + t.getHandlerFunction() + ' · ' + t.getEventType()); });
}
