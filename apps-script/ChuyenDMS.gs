/* Chuyển dữ liệu từ DMS cũ, CHẠY MỘT LẦN vào ngày ngừng dùng DMS. Xong thì xóa file này.
 * Đặt 4 file vào thư mục du-lieu/dms trên Drive: devices.json, users.json, borrow.json, maintenance.json.
 * Chạy caiDatHeThong trước, rồi chạy nhapTuDms và đọc bảng đối chiếu trong nhật ký.
 * Không gửi email. Phiếu trễ hạn từ DMS không tự nhắc, không tự khóa mượn; trực kho liên hệ trực tiếp. */

function nhapTuDms() { var kq = voiKhoa_(nhapTuDms_); Logger.log(JSON.stringify(kq, null, 1)); return kq; }

function nhapTuDms_() {
  var DMS_TT = { Pending: HT_TT.CHO, Approved: HT_TT.DUYET, Borrowed: HT_TT.MUON, Overdue: HT_TT.MUON, Returned: HT_TT.TRA, Rejected: HT_TT.TUCHOI, Cancelled: HT_TT.HUY };
  if (docBang_('phieu').some(function (p) { return p.phieu.indexOf('DMS-') === 0; })) throw new Error('Đã nhập dữ liệu DMS. Muốn nhập lại thì xóa các dòng có mã DMS- trong trang "Phiếu mượn thiết bị" và "Sự cố" trước.');
  var tm = thuMucDuLieu_('dms'), doc = function (ten) {
    var it = tm.getFilesByName(ten + '.json'); if (!it.hasNext()) throw new Error('Thiếu file du-lieu/dms/' + ten + '.json');
    var j = JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); if (!Array.isArray(j)) throw new Error(ten + '.json không phải danh sách.'); return j;
  };
  var may = doc('devices'), nguoi = doc('users'), muon = doc('borrow'), hong = doc('maintenance');
  // DMS lưu giờ UTC nhưng không ghi múi giờ
  var gio = function (s) { if (!s) return null; var d = new Date(String(s).slice(0, 19) + 'Z'); return isNaN(d.getTime()) ? null : d; };
  muon.forEach(function (b) { if (!DMS_TT[b.status]) throw new Error('Trạng thái lạ trong DMS: ' + b.status); });

  // Thiết bị: khớp theo mã tài sản, rồi theo tên; không có thì thêm mới
  var gon = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }, ds = docBang_('thietBi'), dung = {}, them = [], theoMay = {};
  var soMa = ds.reduce(function (m, t) { var x = t.ma.match(/^M(\d+)$/); return x ? Math.max(m, Number(x[1])) : m; }, 0);
  var gan = function (d, t) { dung[t.ma] = 1; theoMay[d._id] = t; if (t.maCu !== d._id || t.soLuong !== Number(d.quantity)) { t.maCu = d._id; t.soLuong = Number(d.quantity) || 0; if (t._dong) luuDong_('thietBi', t); } };
  var conLai = may.filter(function (d) {
    var t = ds.filter(function (x) { return !dung[x.ma] && (x.maCu === d._id || d.code && x.maTaiSan === String(d.code)); })[0]; if (t) gan(d, t); return !t;
  });
  conLai.forEach(function (d) {
    var t = ds.filter(function (x) { return !dung[x.ma] && gon(x.ten) === gon(d.name); })[0];
    if (!t) { t = { ma: 'M' + ('0000' + (++soMa)).slice(-4), ten: chu_(d.name, 120), nhom: 'Khác', soLuong: Number(d.quantity) || 0, ngung: 0, trangThai: 'Sẵn sàng', maTaiSan: chu_(d.code, 60), viTri: 'F401', maCu: d._id }; them.push(t); }
    gan(d, t);
  });
  themDong_('thietBi', them);

  // Người dùng: hồ sơ đã có trên hệ thống mới thì giữ nguyên
  var co = {}, theoNguoi = {}; docBang_('nguoiDung').forEach(function (n) { co[n.email.toLowerCase()] = n; });
  var moi = [];
  nguoi.forEach(function (x) {
    var em = String(x.email || '').trim().toLowerCase(), khoa = x.can_borrow === false || x.is_active === false;
    var n = co[em] || { email: em, hoTen: chu_(x.full_name, 80), maSo: chu_(x.identity_id, 20), sdt: sdt_(x.phone_number), lop: chuanLop_(x.student_class), donVi: chuanDonVi_(x.faculty || x.major || x.student_class),
      loai: x.user_type === 'Giảng viên' ? 'Giảng viên' : 'Sinh viên', khoa: khoa ? 'Có' : '', lyDoKhoa: khoa ? 'Đã khóa trên DMS' : '', tao: new Date() };
    if (!co[em] && em) { co[em] = n; moi.push(n); }
    theoNguoi[x._id] = n;
  });
  themDong_('nguoiDung', moi);

  // Phiếu: mỗi group_id của DMS là một phiếu
  var thieuNguoi = 0, thieuMay = 0, so = 0, nhom = {}, khongNhac = Math.max(1, so_(cfgHT_().soNhacKhoa, 2)), em = function (id) { return id && theoNguoi[id] ? theoNguoi[id].email : ''; };
  muon.sort(function (a, b) { return String(a.created_at || a.borrow_date) < String(b.created_at || b.borrow_date) ? -1 : 1; });
  var phieu = muon.map(function (b) {
    var g = b.group_id || b._id, n = theoNguoi[b.user_id], t = theoMay[b.device_id], tt = DMS_TT[b.status], daGiao = tt === HT_TT.MUON || tt === HT_TT.TRA;
    if (!nhom[g]) nhom[g] = { ma: 'DMS-' + ('0000' + (++so)).slice(-4), n: 0 };
    if (!n) { thieuNguoi++; n = { email: '', hoTen: chu_(b.user_full_name, 80), maSo: chu_(b.user_identity_id, 20) }; }
    if (!t) { thieuMay++; t = { ma: '', ten: 'Thiết bị đã xóa trên DMS' }; }
    var gc = chu_(b.notes, 400), anh = (b.return_images || []).join(' ');
    return { id: nhom[g].ma + '.' + (++nhom[g].n), phieu: nhom[g].ma, maTb: t.ma, tenTb: t.ten, soLuong: Number(b.quantity) || 1, email: n.email, hoTen: n.hoTen, maSo: n.maSo, sdt: n.sdt, donVi: n.lop || n.donVi,
      nhan: gio(b.borrow_date), han: gio(b.expected_return_date), mucDich: chu_(String(b.purpose || '').replace(/^[^\p{L}\d]+/u, ''), 200), trangThai: tt, tao: gio(b.created_at),
      nguoiDuyet: em(b.approved_by), nguoiGiao: daGiao ? em(b.checked_out_by) : '', lucGiao: daGiao ? gio(b.borrow_date) : null,
      nguoiNhan: em(b.received_by), lucTra: gio(b.actual_return_date), tinhTrangTra: tt === HT_TT.TRA && /Hoàn hảo|Bình thường/.test(gc) ? 'Tốt' : '', ghiChuTra: gc + (anh ? ' | Ảnh trên DMS: ' + anh : ''),
      soNhac: tt === HT_TT.MUON ? khongNhac : 0, lyDo: chu_(b.cancellation_reason, 300) };
  });
  themDong_('phieu', phieu);

  var muc = { Low: 'Thấp', Medium: 'Vừa', High: 'Cao' };
  var suCo = hong.map(function (h, i) {
    var t = theoMay[h.device_id], xong = !/^(Open|In.?Progress|Pending)$/i.test(h.status);
    return { ma: 'DMS-SC-' + ('0000' + (i + 1)).slice(-4), maTb: t ? t.ma : '', tenTb: t ? t.ten : chu_(h.device_name, 120), soLuong: 0, mucDo: muc[h.priority] || 'Vừa', moTa: chu_(h.title + ': ' + (h.description || ''), 500),
      nguoiBao: em(h.reported_by) || chu_(h.reporter_name, 80), lucBao: gio(h.created_at), trangThai: xong ? 'Đã xử lý' : 'Mới', ketQua: chu_(h.resolution_notes || h.resolution, 300), chiPhi: Number(h.cost) || 0, lucXong: xong ? gio(h.updated_at) : null };
  });
  themDong_('suCo', suCo);

  var dem = {}; phieu.forEach(function (p) { dem[p.trangThai] = (dem[p.trangThai] || 0) + 1; });
  return { thietBi: { dms: may.length, tongSoLuong: may.reduce(function (s, d) { return s + (Number(d.quantity) || 0); }, 0), themMoi: them.map(function (t) { return t.ten; }),
      khongCoTrenDms: ds.filter(function (t) { return !dung[t.ma]; }).map(function (t) { return t.ma + ' ' + t.ten; }) },
    nguoiDung: { dms: nguoi.length, themMoi: moi.length }, dongMuon: { dms: muon.length, daGhi: phieu.length, soPhieu: so, trangThai: dem, khongTimThayNguoi: thieuNguoi, khongTimThayMay: thieuMay }, suCo: { dms: hong.length, daGhi: suCo.length } };
}

/** Chạy một lần: đưa 11 lượt có sẵn ở trang "Mượn phòng" vào hệ thống. Trang web đọc thẳng trang đó, ở đây chỉ sửa mã trùng
 *  (dòng cũ hơn nhận số còn trống) và tạo hồ sơ cho người đã mượn. Chạy lại không tạo trùng, không gửi email. */
function nhapTuMuonPhong() {
  var kq = voiKhoa_(function () {
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP), n = sh.getLastRow() - 1, o = sh.getRange(2, 1, n, COT_MP.length).getValues(), dung = {}, doi = [], them = [];
    o.forEach(function (r) { dung[r[C.maLuot]] = (dung[r[C.maLuot]] || 0) + 1; });
    var so = 0;
    o.forEach(function (r, i) {
      var ma = r[C.maLuot];
      if (dung[ma] < 2) return;
      do { so++; } while (dung['MP-' + ('0000' + so).slice(-4)]);
      var moi = 'MP-' + ('0000' + so).slice(-4);
      dung[ma]--; dung[moi] = 1; sh.getRange(i + 2, C.maLuot + 1).setValue(moi); doi.push('dòng ' + (i + 2) + ': ' + ma + ' → ' + moi);
    });
    var co = {}; docBang_('nguoiDung').forEach(function (x) { co[x.email.toLowerCase()] = 1; });
    o.slice().reverse().forEach(function (r) {   // lượt mới nhất trước: lấy thông tin mới nhất
      var em = String(r[C.email]).trim().toLowerCase(), ma = String(r[C.ma]).trim().toUpperCase();
      if (!em || co[em]) return;
      co[em] = 1;
      them.push({ email: em, hoTen: chu_(r[C.ten], 80), maSo: ma, sdt: sdt_(r[C.sdt]), donVi: chuanDonVi_(r[C.donVi]), lop: tachLop_(r[C.donVi]), loai: /^GV/.test(ma) ? 'Giảng viên' : /^NV/.test(ma) ? 'Nhân viên' : 'Sinh viên', tao: new Date() });
    });
    themDong_('nguoiDung', them);
    danhDau_('theoDoi');
    return { luotCoSan: n, doiMa: doi, nguoiMoi: them.length };
  });
  Logger.log(JSON.stringify(kq));
  return kq;
}

function tachLop_(v) { return (String(v).toUpperCase().match(/\d{2}[A-Z]{2}\d{3}/) || [''])[0]; }
/** Chạy một lần: đưa khoa, đơn vị và lớp đã ghi tự do về một tên thống nhất, ở "Người dùng" và "Mượn phòng".
 *  Chữ gốc được chép vào "Nhật ký" trước khi sửa. Chạy lại không đổi thêm, không gửi email. */
function chuanHoaDonVi() {
  var kq = voiKhoa_(function () {
    var ghi = [], la = [], ds = dsDonVi_(), bay = new Date(), dv = {}, sua = [];
    var luu = function (o, cu, moi) { ghi.push({ luc: bay, email: 'he-thong', viec: 'Thống nhất đơn vị', doiTuong: o, chiTiet: 'Trước: ' + cu + ' → Sau: ' + moi }); };
    docBang_('nguoiDung').forEach(function (x) {
      var g = [x.lop, x.donVi].filter(String).join(' | '), m = chuanDonVi_(x.donVi || x.lop), l = x.loai === 'Sinh viên' ? chuanLop_(x.lop) || tachLop_(x.donVi) : '';
      dv[x.email.toLowerCase()] = m;
      if (m && ds.indexOf(m) < 0) la.push(x.email + ': ' + m);
      if (m === x.donVi && l === x.lop) return;
      luu('Người dùng ' + x.email, g, [l, m].filter(String).join(' | ')); x.donVi = m; x.lop = l; sua.push(x);
    });
    var sh = SpreadsheetApp.getActive().getSheetByName(TEN_MP), n = sh.getLastRow() - 1, phong = [];
    if (n > 0) sh.getRange(2, 1, n, COT_MP.length).getValues().forEach(function (r, i) {
      var cu = String(r[C.donVi]), m = dv[String(r[C.email]).trim().toLowerCase()] || chuanDonVi_(cu);
      if (!r[C.maLuot] || m === cu) return;
      luu('Mượn phòng ' + r[C.maLuot], cu, m); phong.push([i + 2, m]);
    });
    themDong_('nhatKy', ghi);   // ghi chữ gốc trước, rồi mới sửa
    sua.forEach(function (x) { luuDong_('nguoiDung', x); });
    phong.forEach(function (x) { sh.getRange(x[0], C.donVi + 1).setValue(x[1]); });
    danhDau_('theoDoi'); doiPhienBan_('phong');
    return { nguoi: sua.length, phong: phong.length, chuaNhanRa: la };
  });
  Logger.log(JSON.stringify(kq));
  return kq;
}

/** Gắn loạt ảnh có sẵn trong du-lieu/anh-thiet-bi (tên file là mã thiết bị, vd. M0001.jpg) vào trang "Thiết bị". Không đè ảnh đã có. */
function ganAnhThietBi() {
  var it = thuMucDuLieu_('anh-thiet-bi').getFiles(), tep = {}, xong = 0, bo = [], loi = [];
  while (it.hasNext()) { var f = it.next(), x = f.getName().match(/^(M\d{4})\.jpg$/); if (x) tep[x[1]] = f; }
  var link = {}, cu = {}; docBang_('thietBi').forEach(function (t) { cu[t.ma] = t; });
  Object.keys(tep).sort().forEach(function (ma) {
    var t = cu[ma], goc = HT_THIET_BI_DAU[Number(ma.slice(1)) - 1];
    if (!t || !goc || t.ten !== goc[0] || String(t.maTaiSan || '') !== goc[4]) { loi.push(ma); return; }
    if (t.anh) { bo.push(ma); return; }
    tep[ma].setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    link[ma] = 'https://lh3.googleusercontent.com/d/' + tep[ma].getId();
  });
  voiKhoa_(function () {
    docBang_('thietBi').forEach(function (t) { if (link[t.ma] && !t.anh) { t.anh = link[t.ma]; luuDong_('thietBi', t); xong++; } });
  });
  Logger.log(JSON.stringify({ soFile: Object.keys(tep).length, daGan: xong, daCoAnh: bo, khongKhop: loi, chuaCoAnh: docBang_('thietBi').filter(function (t) { return !t.anh; }).map(function (t) { return t.ma + ' ' + t.ten; }) }));
}

/** Chạy một lần: thống nhất tên "Phim trường Lạc Hồng" trong Nội dung, Hỏi đáp, trang bìa, địa điểm, biểu mẫu và lịch. Chữ gốc ghi vào "Nhật ký" trước khi sửa. */
function doiTenPhimTruong() {
  var doi = function (s) {
    return String(s).replace(/mục Mượn Studio/g, 'mục Phim trường').replace(/Studio ngành \[?Truyền thông\]? Đa phương tiện/g, 'Phim trường [Lạc Hồng]').replace(/Phòng Studio(?: CS4)?/g, 'Phim trường')
      .replace(/phòng Studio(?: CS4)?/g, 'phim trường').replace(/^Studio(?: CS4)?/, 'Phim trường').replace(/Studio(?: CS4)?/g, 'phim trường');
  };
  var kq = voiKhoa_(function () {
    var ghi = [], bay = new Date(), viec = [];
    var xem = function (bang, x, cot) {
      var cu = [], doiRoi = false;
      cot.forEach(function (c) { var m = doi(x[c]); if (m !== String(x[c])) { cu.push(x[c]); x[c] = m; doiRoi = true; } });
      if (doiRoi) { ghi.push({ luc: bay, email: 'he-thong', viec: 'Thống nhất tên', doiTuong: bang + ' ' + x.ma, chiTiet: 'Trước: ' + cu.join(' | ') }); viec.push([bang, x]); }
    };
    docBang_('noiDung').forEach(function (x) { xem('noiDung', x, ['tieuDe', 'cacY']); });   // cột "phan" là khóa, không đổi
    docBang_('hoiDap').forEach(function (x) { xem('hoiDap', x, ['cauHoi', 'traLoi']); });
    var m = banDoCauHinh_(), ch = {};
    CH_WEB.map(function (x) { return x[1]; }).concat('Địa điểm').forEach(function (k) {
      if (!m[k] || !/Studio/.test(m[k])) return;
      ch[k] = k === 'Địa điểm' ? 'Phim trường Lạc Hồng – Cơ sở 4, Đại học Lạc Hồng' : doi(m[k]);
      ghi.push({ luc: bay, email: 'he-thong', viec: 'Thống nhất tên', doiTuong: 'Cấu hình ' + k, chiTiet: 'Trước: ' + m[k] });
    });
    themDong_('nhatKy', ghi);
    viec.forEach(function (v) { luuDong_(v[0], v[1]); });
    Object.keys(ch).forEach(function (k) { ghiCauHinh_(k, ch[k]); }); _ban.cauHinh = 1;
    return { noiDung: viec.length, cauHinh: ch };
  });
  var m = banDoCauHinh_();
  kq.lich = ''; try { var l = CalendarApp.getCalendarById(m['ID lịch Google (tự động)']); if (l && l.getName() !== TEN_LICH) { kq.lich = l.getName(); l.setName(TEN_LICH); } } catch (e) { kq.lich = e.message; }
  kq.form = [];
  Object.keys(m).filter(function (k) { return /^ID biểu mẫu/.test(k) && m[k]; }).forEach(function (k) {
    try { var f = FormApp.openById(m[k]), t = f.getTitle(), n = doi(t); if (n !== t) { f.setTitle(n); kq.form.push(t); } } catch (e) { kq.form.push(k + ': ' + e.message); }
  });
  caiDatTheoDoiSheet();
  lamMoiTrangWeb();
  Logger.log(JSON.stringify(kq));
  return kq;
}
