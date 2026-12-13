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

var NOI_QUY = [
  ['PHÔNG VÔ CỰC (NỀN TRẮNG)', [
    'Cởi giày, dép trước khi bước vào phông.',
    'Không kéo, mang vật nặng (bàn, ghế, chân máy, đèn…) vào phông khi chưa có giảng viên/người phụ trách giám sát — dễ trầy xước.',
    'KHÔNG ĐI SÂU VÀO PHẦN CONG cuối phông: khu vực này yếu, dễ bể. Người làm hư hỏng phải chịu hoàn toàn trách nhiệm.',
    'Không dán băng keo, viết, vẽ lên bề mặt phông.']],
  ['TỦ ĐỒ CÁ NHÂN', [
    'Cất đồ dùng cá nhân vào tủ. Không lấy chìa khóa ra khỏi tủ, tránh làm mất hoặc thất lạc.',
    'Tự bảo quản tài sản có giá trị; không để đồ trong tủ qua đêm.']],
  ['THIẾT BỊ TRONG PHÒNG', [
    'Remote, bộ điều khiển của phòng: dùng xong để lại đúng vị trí cũ.',
    'Loa chỉ phục vụ học tập, giảng dạy, không dùng việc cá nhân; dùng xong trả về vị trí cũ.',
    'Thiết bị truyền thông, chân máy, đèn, vật dụng trong phòng: không mang ra ngoài, không tự ý đổi vị trí khi chưa được giảng viên/người phụ trách cho phép.',
    'Thiết bị mượn (không cố định trong phòng): học xong mang trả lại người phụ trách tại nơi đã mượn.',
    'Phát hiện hư hỏng, mất mát: báo ngay cho người phụ trách, không tự ý sửa chữa.']],
  ['PHÔNG NỀN TREO', [
    'Kéo phông nhẹ nhàng, vừa đủ dùng; không giật mạnh.',
    'Dùng xong cuộn lên, trả về vị trí cũ.']],
  ['KHU VỰC GHẾ NGỒI', [
    'Không đứng, giẫm lên ghế.',
    'Trước khi ra về, xếp ghế ngay ngắn về vị trí cũ, không để lộn xộn.']],
  ['VỆ SINH, TRẬT TỰ & HÌNH ẢNH', [
    'Không ăn uống đồ có mùi, không xả rác trong phòng.',
    'Không chạy nhảy, nói lớn tiếng — tránh ảnh hưởng các phòng ban bên dưới.',
    'Không vẽ, viết, dán bất kỳ vật gì lên tường.',
    'Không quay, chụp, đăng tải hình ảnh người khác khi chưa được đồng ý.']],
  ['AN TOÀN ĐIỆN & PHÒNG CHÁY', [
    'Không tự ý câu nối điện, cắm thiết bị công suất lớn; dây điện đi gọn, không vắt ngang lối đi.',
    'Không chạm ổ điện, thiết bị khi tay ướt; không che phủ đèn đang bật.',
    'Không hút thuốc, không dùng lửa, khói hay mang chất dễ cháy vào phòng.',
    'Chân máy, đèn phải mở chân vững. Không leo trèo, không tự chỉnh khung đèn, ống treo phông trên trần.',
    'Không để đồ chắn cửa. Có sự cố điện, cháy: ngắt điện, rời phòng, báo ngay.']]
];

var GHI_CHU_VI_PHAM = 'Trường hợp vi phạm sẽ bị xử lý theo quy định của Khoa và Nhà trường. Làm hư hỏng, mất mát tài sản phải bồi thường theo giá trị thực tế.';

/* ---------------- CÀI ĐẶT ---------------- */

function caiDat() {
  var ss = SpreadsheetApp.getActive();
  ss.rename('Xác nhận đã đọc Nội quy phòng Studio – Khoa CNTT');
  var ch = taoCauHinh_(ss);
  var ds = taoDanhSach_(ss);

  var cfg = docCauHinh_();
  var form;
  if (cfg.formId) {
    form = FormApp.openById(cfg.formId);
  } else {
    form = FormApp.create('Xác nhận đã đọc Nội quy phòng Studio – Khoa CNTT');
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
  form.setTitle('Xác nhận đã đọc Nội quy phòng Studio');
  form.setDescription(
    'Khoa Công nghệ Thông tin – Đại học Lạc Hồng\n' + pb + '\n\n' +
    'Vui lòng đọc kỹ bảng Nội quy treo tại phòng Studio trước khi xác nhận. ' +
    'Sau khi gửi, bạn sẽ nhận email xác nhận kèm toàn văn nội quy đã ban hành.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setConfirmationMessage('Cảm ơn bạn! Xác nhận đã được ghi nhận. Vui lòng kiểm tra email cá nhân để nhận bản Nội quy phòng Studio (' + pb + ').');

  form.getItems().forEach(function (it) { form.deleteItem(it); });

  form.addTextItem().setTitle(CAU_HOI.hoTen).setRequired(true);
  form.addTextItem().setTitle(CAU_HOI.mssv).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^[0-9]{6,12}$')
      .setHelpText('MSSV chỉ gồm chữ số.').build());
  form.addTextItem().setTitle(CAU_HOI.lop).setHelpText('Ví dụ: 23CT111').setRequired(true);
  form.addTextItem().setTitle(CAU_HOI.email).setHelpText('Email bạn thường dùng — nội quy sẽ được gửi về địa chỉ này.').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Email chưa đúng định dạng.').build());
  form.addCheckboxItem().setTitle(CAU_HOI.camKet).setRequired(true)
    .setChoiceValues(['Tôi đã đọc, hiểu và cam kết thực hiện đúng Nội quy phòng Studio (' + pb + ').']);
}

/* ---------------- KHI SINH VIÊN GỬI BIỂU MẪU ---------------- */

function khiGuiBieuMau(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var cfg = docCauHinh_();
    var tl = {};
    e.response.getItemResponses().forEach(function (r) { tl[r.getItem().getTitle()] = r.getResponse(); });
    var hoTen = chuanHoaTen_(String(tl[CAU_HOI.hoTen] || ''));
    var mssv = String(tl[CAU_HOI.mssv] || '').trim();
    var lop = String(tl[CAU_HOI.lop] || '').trim().toUpperCase();
    var email = String(tl[CAU_HOI.email] || '').trim().toLowerCase();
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
  } finally {
    lock.releaseLock();
  }
}

function guiEmail_(email, hoTen, mssv, lop, thoiGian, cfg) {
  var pb = cfg.ma + ' · Phiên bản ' + cfg.phienBan + ' · Ban hành ngày ' + cfg.ngay;
  var ngayXN = Utilities.formatDate(thoiGian, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  var stt = 0;
  var dsHtml = NOI_QUY.map(function (muc) {
    var items = muc[1].map(function (d) {
      stt++;
      return '<tr><td style="vertical-align:top;padding:3px 10px 3px 0;color:#1D4F9F;font-weight:bold">' + stt + '.</td><td style="padding:3px 0;color:#3A2A22">' + esc_(d) + '</td></tr>';
    }).join('');
    return '<p style="margin:16px 0 6px;font-weight:bold;color:#8A1C2C;letter-spacing:.04em">◆ ' + esc_(muc[0]) + '</p><table style="border-collapse:collapse;font-size:14px;line-height:1.5">' + items + '</table>';
  }).join('');

  var pdfLink = cfg.pdf ? '<p style="margin:14px 0 0">Bản PDF nội quy: <a href="' + esc_(cfg.pdf) + '" style="color:#1D4F9F">' + esc_(cfg.pdf) + '</a></p>' : '';

  var html =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#FBF6EA;border:1px solid #E8D8B5;border-radius:10px;overflow:hidden">' +
    '<div style="background:#8A1C2C;color:#FFF6E1;padding:18px 24px"><div style="font-size:12px;letter-spacing:.12em;color:#F2D68E">KHOA CÔNG NGHỆ THÔNG TIN – ĐẠI HỌC LẠC HỒNG</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:4px">Xác nhận đã đọc Nội quy phòng Studio</div></div>' +
    '<div style="padding:20px 24px;color:#3A2A22;font-size:14px;line-height:1.6">' +
    '<p style="margin:0 0 12px">Chào <b>' + esc_(hoTen) + '</b>,</p>' +
    '<p style="margin:0 0 12px">Khoa đã ghi nhận bạn xác nhận đã đọc và cam kết thực hiện Nội quy phòng Studio.</p>' +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Họ và tên', hoTen) + dongTT_('MSSV', mssv) + dongTT_('Lớp', lop) +
    dongTT_('Ngày xác nhận', ngayXN) + dongTT_('Nội quy', pb) + '</table>' +
    '<p style="margin:20px 0 0;font-size:16px;font-weight:bold;color:#1D4F9F">NỘI QUY PHÒNG STUDIO – ' + esc_(pb) + '</p>' +
    dsHtml +
    '<p style="margin:16px 0 0;color:#5E4B3E"><b style="color:#8A1C2C">Xử lý vi phạm:</b> ' + esc_(GHI_CHU_VI_PHAM) + '</p>' +
    pdfLink +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) + '<br>Email này được gửi tự động, vui lòng không trả lời.</p>' +
    '</div></div>';

  var opts = { htmlBody: html, name: 'Khoa CNTT – Phòng Studio' };
  if (cfg.cc) opts.bcc = cfg.cc;
  var pdfId = layIdDrive_(cfg.pdf);
  if (pdfId) {
    try { opts.attachments = [DriveApp.getFileById(pdfId).getAs(MimeType.PDF)]; } catch (err) { /* bỏ qua nếu không mở được file */ }
  }
  MailApp.sendEmail(email, '[Khoa CNTT – LHU] Xác nhận đã đọc Nội quy phòng Studio (' + cfg.ma + ' v' + cfg.phienBan + ')',
    'Chào ' + hoTen + ', Khoa đã ghi nhận bạn xác nhận đã đọc Nội quy phòng Studio (' + pb + ') lúc ' + ngayXN + '.', opts);
}

/* ---------------- TIỆN ÍCH ---------------- */

function docCauHinh_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_CH);
  var m = {};
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { m[r[0]] = String(r[1]).trim(); });
  }
  return {
    ma: m['Mã nội quy'] || 'NQ-STUDIO',
    phienBan: m['Phiên bản'] || '1.0',
    ngay: m['Ngày ban hành'] || '',
    pdf: m['Link file PDF nội quy (Google Drive, không bắt buộc)'] || '',
    phuTrach: m['Người phụ trách'] || '',
    cc: m['Email nhận bản sao (không bắt buộc)'] || '',
    formId: m['ID biểu mẫu (tự động)'] || ''
  };
}

function ghiCauHinh_(nhan, giaTri) {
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
 * Chạy 1 lần hàm "caiDatMuonPhong" để tạo:
 *   - Biểu mẫu "Đăng ký mượn phòng Studio – Cơ sở 4" (nhúng vào landing page)
 *   - Trang tính "Mượn phòng" (ghi nhận từng lượt đăng ký)
 *   - Trang tính "Báo cáo" (số liệu tự động theo năm, tháng, ngày, đơn vị)
 *   - Lịch tự gửi email: 10–30 phút sau khi đăng ký, gửi cho người mượn
 *     và đồng thời cho 2 email quản lý trong trang "Cấu hình"
 * ===================================================================== */

var TEN_MP = 'Mượn phòng';
var TEN_BC = 'Báo cáo';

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

var COT_MP = ['STT', 'Thời điểm đăng ký', 'Họ và tên', 'Mã SV/NV', 'Email', 'Đơn vị / Khoa', 'Số điện thoại',
  'Thời gian mượn', 'Thời gian trả', 'Số giờ', 'Lý do mượn', 'Trạng thái email', 'Thời điểm gửi email', 'Ghi chú', 'Tình trạng'];

function caiDatMuonPhong() {
  var ss = SpreadsheetApp.getActive();
  taoCauHinh_(ss);
  themCauHinhNeuThieu_('Địa điểm', 'Phòng Studio – Cơ sở 4, Đại học Lạc Hồng');
  themCauHinhNeuThieu_('Email quản lý 1', 'kietnt@lhu.edu.vn');
  themCauHinhNeuThieu_('Email quản lý 2', 'nmson@lhu.edu.vn');
  themCauHinhNeuThieu_('Gửi email sau khi đăng ký (phút)', '10');
  themCauHinhNeuThieu_('ID biểu mẫu mượn phòng (tự động)', '');
  themCauHinhNeuThieu_('Link biểu mẫu mượn phòng', '');
  themCauHinhNeuThieu_('Link nhúng biểu mẫu mượn phòng (dán vào landing page)', '');

  taoTrangMuonPhong_(ss);

  var m = banDoCauHinh_();
  var form;
  if (m['ID biểu mẫu mượn phòng (tự động)']) {
    form = FormApp.openById(m['ID biểu mẫu mượn phòng (tự động)']);
  } else {
    form = FormApp.create('Đăng ký mượn phòng Studio – Cơ sở 4');
    ghiCauHinh_('ID biểu mẫu mượn phòng (tự động)', form.getId());
  }
  dungBieuMauMuon_(form);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'khiDangKyMuon' || f === 'guiEmailMuonDinhKy') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('khiDangKyMuon').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('guiEmailMuonDinhKy').timeBased().everyMinutes(10).create();

  var url = form.getPublishedUrl();
  ghiCauHinh_('Link biểu mẫu mượn phòng', url);
  ghiCauHinh_('Link nhúng biểu mẫu mượn phòng (dán vào landing page)', url + (url.indexOf('?') < 0 ? '?' : '&') + 'embedded=true');

  taoBaoCao_(ss);
  SpreadsheetApp.flush();
  Logger.log('Link nhúng: ' + url + '?embedded=true');
}

function dungBieuMauMuon_(form) {
  form.setTitle('Đăng ký mượn phòng Studio – Cơ sở 4');
  form.setDescription('Khoa Công nghệ Thông tin – Đại học Lạc Hồng\n' +
    'Điền đầy đủ thông tin bên dưới. Sau khi gửi, thông tin mượn phòng và Nội quy phòng Studio sẽ được gửi đến email của bạn.');
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  try { form.setRequireLogin(false); } catch (err) { /* tài khoản Gmail thường không có tùy chọn này */ }
  form.setConfirmationMessage('Đăng ký đã được ghi nhận! Thông tin sẽ được gửi đến email của bạn trong ít phút — hãy kiểm tra và đọc kỹ nội dung. ' +
    'Trước khi nhận và trả studio, hãy chụp hình lại không gian phòng.');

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
    .setChoiceValues(['Tôi đã đọc Nội quy phòng Studio và sẽ chụp hình lại không gian phòng trước khi nhận và sau khi trả studio.']);
}

function taoTrangMuonPhong_(ss) {
  var sh = ss.getSheetByName(TEN_MP) || ss.insertSheet(TEN_MP, 1);
  if (sh.getLastRow() === 0) {
    sh.getRange('D:D').setNumberFormat('@');
    sh.getRange('G:G').setNumberFormat('@');
    sh.getRange(1, 1, 1, COT_MP.length).setValues([COT_MP])
      .setFontWeight('bold').setBackground('#8A1C2C').setFontColor('#FFFFFF').setVerticalAlignment('middle').setWrap(true);
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 36);
    [45, 135, 170, 100, 210, 150, 110, 135, 135, 60, 320, 120, 135, 220, 120].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
    sh.getRange('B2:B').setNumberFormat('dd/MM/yyyy HH:mm');
    sh.getRange('H2:I').setNumberFormat('dd/MM/yyyy HH:mm');
    sh.getRange('J2:J').setNumberFormat('0.0');
    sh.getRange('M2:M').setNumberFormat('dd/MM/yyyy HH:mm');
    sh.getRange('K2:K').setWrap(true);
    sh.getRange('O2:O').setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(['Đã đăng ký', 'Đã nhận phòng', 'Đã trả phòng', 'Hủy'], true).build());
  }
  return sh;
}

/* -------- Khi có người đăng ký -------- */

function khiDangKyMuon(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var tl = {};
    e.response.getItemResponses().forEach(function (r) { tl[r.getItem().getTitle()] = r.getResponse(); });
    var hoTen = chuanHoaTen_(String(tl[HOI_MP.hoTen] || ''));
    var ma = String(tl[HOI_MP.ma] || '').trim().toUpperCase();
    var email = String(tl[HOI_MP.email] || '').trim().toLowerCase();
    var donVi = String(tl[HOI_MP.donVi] || '').trim();
    var sdt = String(tl[HOI_MP.sdt] || '').trim();
    var muon = docNgayGio_(tl[HOI_MP.muon]);
    var tra = docNgayGio_(tl[HOI_MP.tra]);
    var lyDo = String(tl[HOI_MP.lyDo] || '').trim();
    var soGio = (muon && tra) ? Math.round((tra - muon) / 36e5 * 10) / 10 : '';

    var ghiChu = [];
    if (muon && tra && tra <= muon) ghiChu.push('Thời gian trả trước thời gian mượn');
    if (muon && muon < new Date()) ghiChu.push('Thời gian mượn đã qua');

    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP) || taoTrangMuonPhong_(SpreadsheetApp.getActive());
    var last = sh.getLastRow();
    if (last > 1 && muon && tra) {
      var cu = sh.getRange(2, 8, last - 1, 8).getValues();
      for (var i = 0; i < cu.length; i++) {
        var a = cu[i][0], b = cu[i][1], tinhTrang = cu[i][7];
        if (a instanceof Date && b instanceof Date && tinhTrang !== 'Hủy' && muon < b && tra > a) {
          ghiChu.push('Trùng lịch với dòng ' + (i + 2));
        }
      }
    }
    var dong = last + 1;
    sh.getRange(dong, 1, 1, COT_MP.length).setValues([[dong - 1, e.response.getTimestamp(), hoTen, ma, email, donVi, sdt,
      muon || '', tra || '', soGio, lyDo, 'Chờ gửi', '', ghiChu.join('; '), 'Đã đăng ký']]);
  } finally {
    lock.releaseLock();
  }
}

/* -------- Chạy mỗi 10 phút: gửi email cho các đăng ký đã chờ đủ thời gian -------- */

function guiEmailMuonDinhKy() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP);
    if (!sh || sh.getLastRow() < 2) return;
    var m = banDoCauHinh_();
    var treMs = (parseFloat(m['Gửi email sau khi đăng ký (phút)']) || 10) * 60000;
    var quanLy = [m['Email quản lý 1'], m['Email quản lý 2']].filter(function (x) { return x; }).join(',');
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, COT_MP.length).getValues();
    var now = new Date();
    rows.forEach(function (r, i) {
      if (r[11] !== 'Chờ gửi') return;
      if (!(r[1] instanceof Date) || now - r[1] < treMs) return;
      var trangThai;
      try {
        guiEmailMuon_(r, quanLy, m);
        trangThai = 'Đã gửi';
        sh.getRange(i + 2, 13).setValue(new Date());
      } catch (err) {
        trangThai = 'Lỗi: ' + err.message;
      }
      sh.getRange(i + 2, 12).setValue(trangThai);
    });
  } finally {
    lock.releaseLock();
  }
}

function guiEmailMuon_(r, quanLy, m) {
  var tz = 'Asia/Ho_Chi_Minh';
  var f = function (d) { return d instanceof Date ? Utilities.formatDate(d, tz, 'HH:mm – dd/MM/yyyy') : String(d || ''); };
  var cfg = docCauHinh_();
  var pb = cfg.ma + ' · Phiên bản ' + cfg.phienBan + ' · Ban hành ngày ' + cfg.ngay;
  var diaDiem = m['Địa điểm'] || 'Phòng Studio – Cơ sở 4';

  var nhac =
    '<div style="margin:18px 0 0;background:#1D4F9F;border-radius:8px;padding:14px 18px;color:#EAF1FB">' +
    '<div style="font-weight:bold;color:#FFFFFF;margin-bottom:6px">📸 BẮT BUỘC: CHỤP HÌNH TRƯỚC VÀ SAU KHI SỬ DỤNG</div>' +
    '<div style="line-height:1.6"><b style="color:#F2D68E">Khi nhận phòng:</b> chụp toàn cảnh phòng, phông vô cực (cả phần cong), phông nền treo, tủ đồ, bàn ghế và các thiết bị. ' +
    'Có hư hỏng sẵn thì báo ngay cho người phụ trách trước khi sử dụng.<br>' +
    '<b style="color:#F2D68E">Khi trả phòng:</b> chụp lại đúng các góc đó sau khi đã dọn dẹp, xếp ghế, cuộn phông, tắt điện. ' +
    'Hư hỏng không báo khi nhận phòng sẽ tính cho lượt mượn của bạn.</div></div>';

  var html =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#FBF6EA;border:1px solid #E8D8B5;border-radius:10px;overflow:hidden">' +
    '<div style="background:#8A1C2C;color:#FFF6E1;padding:18px 24px"><div style="font-size:12px;letter-spacing:.12em;color:#F2D68E">KHOA CÔNG NGHỆ THÔNG TIN – ĐẠI HỌC LẠC HỒNG</div>' +
    '<div style="font-size:22px;font-weight:bold;margin-top:4px">Xác nhận đăng ký mượn phòng Studio</div></div>' +
    '<div style="padding:20px 24px;color:#3A2A22;font-size:14px;line-height:1.6">' +
    '<p style="margin:0 0 12px">Chào <b>' + esc_(r[2]) + '</b>,</p>' +
    '<p style="margin:0 0 12px">Khoa CNTT đã ghi nhận đăng ký mượn phòng Studio của bạn với thông tin sau. Vui lòng đọc kỹ nội quy bên dưới trước khi sử dụng phòng.</p>' +
    '<table style="border-collapse:collapse;font-size:14px;background:#FFFDF7;border:1px solid #E8D8B5;width:100%">' +
    dongTT_('Họ và tên', r[2]) + dongTT_('Mã SV/NV', r[3]) + dongTT_('Đơn vị / Khoa', r[5]) + dongTT_('Số điện thoại', r[6]) +
    dongTT_('Địa điểm', diaDiem) + dongTT_('Nhận phòng', f(r[7])) + dongTT_('Trả phòng', f(r[8])) +
    dongTT_('Lý do mượn', r[10]) + '</table>' +
    nhac +
    '<p style="margin:22px 0 0;font-size:16px;font-weight:bold;color:#1D4F9F">NỘI QUY PHÒNG STUDIO – ' + esc_(pb) + '</p>' +
    htmlNoiQuy_() +
    '<p style="margin:16px 0 0;color:#5E4B3E"><b style="color:#8A1C2C">Xử lý vi phạm:</b> ' + esc_(GHI_CHU_VI_PHAM) + '</p>' +
    '<p style="margin:18px 0 0;color:#7D6B5B;font-size:13px">Người phụ trách: ' + esc_(cfg.phuTrach) +
    '<br>Email này được gửi tự động từ hệ thống đăng ký mượn phòng Studio của Khoa CNTT.</p>' +
    '</div></div>';

  var opts = { htmlBody: html, name: 'Khoa CNTT – Phòng Studio' };
  if (quanLy) opts.cc = quanLy;
  var pdfId = layIdDrive_(cfg.pdf);
  if (pdfId) {
    try { opts.attachments = [DriveApp.getFileById(pdfId).getAs(MimeType.PDF)]; } catch (err) { }
  }
  MailApp.sendEmail(String(r[4]), '[Khoa CNTT – LHU] Xác nhận mượn phòng Studio ' + f(r[7]) + ' – ' + r[2],
    'Khoa CNTT đã ghi nhận đăng ký mượn phòng Studio của ' + r[2] + ': nhận phòng ' + f(r[7]) + ', trả phòng ' + f(r[8]) +
    '. Nhớ chụp hình không gian phòng trước khi nhận và sau khi trả.', opts);
}

function htmlNoiQuy_() {
  var stt = 0;
  return NOI_QUY.map(function (muc) {
    var items = muc[1].map(function (d) {
      stt++;
      return '<tr><td style="vertical-align:top;padding:3px 10px 3px 0;color:#1D4F9F;font-weight:bold">' + stt + '.</td><td style="padding:3px 0;color:#3A2A22">' + esc_(d) + '</td></tr>';
    }).join('');
    return '<p style="margin:16px 0 6px;font-weight:bold;color:#8A1C2C;letter-spacing:.04em">◆ ' + esc_(muc[0]) + '</p><table style="border-collapse:collapse;font-size:14px;line-height:1.5">' + items + '</table>';
  }).join('');
}

/* -------- Báo cáo tự động -------- */

function taoBaoCao_(ss) {
  var sh = ss.getSheetByName(TEN_BC) || ss.insertSheet(TEN_BC, 2);
  sh.clear();
  var MP = "'" + TEN_MP + "'";
  var DS = "'" + TEN_DS + "'";
  sh.getRange('A1').setValue('BÁO CÁO PHÒNG STUDIO – CƠ SỞ 4 (tự cập nhật)').setFontSize(15).setFontWeight('bold').setFontColor('#8A1C2C');
  sh.getRange('A2').setFormula(congThuc_('="Cập nhật: "&TEXT(NOW(),"dd/MM/yyyy HH:mm")')).setFontColor('#7D6B5B');

  var tong = [
    ['Chỉ số', 'Giá trị'],
    ['Tổng lượt mượn', '=COUNTIFS(' + MP + '!H2:H,"<>",' + MP + '!O2:O,"<>Hủy")'],
    ['Tổng giờ sử dụng', '=SUMIFS(' + MP + '!J2:J,' + MP + '!O2:O,"<>Hủy")'],
    ['Lượt mượn hôm nay', '=COUNTIFS(' + MP + '!H2:H,">="&TODAY(),' + MP + '!H2:H,"<"&TODAY()+1,' + MP + '!O2:O,"<>Hủy")'],
    ['Lượt mượn tháng này', '=COUNTIFS(' + MP + '!H2:H,">="&EOMONTH(TODAY(),-1)+1,' + MP + '!H2:H,"<"&EOMONTH(TODAY(),0)+1,' + MP + '!O2:O,"<>Hủy")'],
    ['Lượt mượn năm nay', '=COUNTIFS(' + MP + '!H2:H,">="&DATE(YEAR(TODAY()),1,1),' + MP + '!H2:H,"<"&DATE(YEAR(TODAY())+1,1,1),' + MP + '!O2:O,"<>Hủy")'],
    ['Lượt đã hủy', '=COUNTIF(' + MP + '!O2:O,"Hủy")'],
    ['Số đơn vị đã mượn', '=IF(COUNTA(' + MP + '!F2:F)=0,0,COUNTUNIQUE(FILTER(' + MP + '!F2:F,' + MP + '!F2:F<>"")))'],
    ['Lượt xác nhận đã đọc nội quy', '=COUNTA(' + DS + '!D2:D)']
  ];
  tong.forEach(function (r) { r[1] = congThuc_(r[1]); });
  sh.getRange(4, 1, tong.length, 2).setValues(tong);
  tieuDeBang_(sh.getRange(4, 1, 1, 2));
  sh.getRange(5, 2, tong.length - 1, 1).setFontWeight('bold').setHorizontalAlignment('right');

  var nguon = MP + '!A2:O';
  // Theo năm
  sh.getRange('D4').setValue('THEO NĂM').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('D5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select year(H), count(H), sum(J) where H is not null and O <> \'Hủy\' group by year(H) order by year(H) desc label year(H) \'Năm\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  // Theo tháng
  sh.getRange('H4').setValue('THEO THÁNG').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('H5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select year(H), month(H)+1, count(H), sum(J) where H is not null and O <> \'Hủy\' group by year(H), month(H)+1 order by year(H) desc, month(H)+1 desc label year(H) \'Năm\', month(H)+1 \'Tháng\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  // Theo đơn vị
  sh.getRange('M4').setValue('THEO ĐƠN VỊ / KHOA').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('M5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select F, count(F), sum(J) where F is not null and F <> \'\' and O <> \'Hủy\' group by F order by count(F) desc label F \'Đơn vị / Khoa\', count(F) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  // Theo ngày (60 ngày gần nhất)
  sh.getRange('Q4').setValue('THEO NGÀY (60 ngày gần nhất)').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('Q5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select toDate(H), count(H), sum(J) where H is not null and O <> \'Hủy\' group by toDate(H) order by toDate(H) desc limit 60 label toDate(H) \'Ngày\', count(H) \'Lượt mượn\', sum(J) \'Tổng giờ\'",0),"Chưa có dữ liệu")'));
  sh.getRange('Q6:Q70').setNumberFormat('dd/MM/yyyy');
  // Lịch sắp tới
  sh.getRange('U4').setValue('LỊCH MƯỢN SẮP TỚI').setFontWeight('bold').setFontColor('#1D4F9F');
  sh.getRange('U5').setFormula(congThuc_('=IFERROR(QUERY(' + nguon + ',"select H, I, C, F, G where H >= now() and O <> \'Hủy\' order by H asc limit 30 label H \'Nhận phòng\', I \'Trả phòng\', C \'Người mượn\', F \'Đơn vị\', G \'Điện thoại\'",0),"Chưa có lịch sắp tới")'));
  sh.getRange('U6:V40').setNumberFormat('dd/MM/yyyy HH:mm');

  [['D5:F5'], ['H5:K5'], ['M5:O5'], ['Q5:S5'], ['U5:Y5']].forEach(function (a) { tieuDeBang_(sh.getRange(a[0])); });
  sh.setColumnWidth(1, 230); sh.setColumnWidth(2, 90); sh.setColumnWidth(3, 70);
  sh.setColumnWidth(13, 200); sh.setColumnWidth(17, 100);
  sh.setColumnWidth(21, 135); sh.setColumnWidth(22, 135); sh.setColumnWidth(23, 170); sh.setColumnWidth(24, 150);
  sh.setFrozenRows(2);
}

function tieuDeBang_(rg) {
  rg.setFontWeight('bold').setBackground('#F3E9D2').setFontColor('#3A2A22');
}

/* -------- Tiện ích -------- */

function banDoCauHinh_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(TEN_CH);
  var m = {};
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { m[r[0]] = String(r[1]).trim(); });
  }
  return m;
}

function themCauHinhNeuThieu_(nhan, giaTri) {
  var m = banDoCauHinh_();
  if (!(nhan in m)) {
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

/** Chạy lại để dựng lại trang "Báo cáo". */
function taoLaiBaoCao() { taoBaoCao_(SpreadsheetApp.getActive()); }
