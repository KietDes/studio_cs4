/* Bộ kiểm thử phần xử lý, chạy trên dịch vụ Google giả lập (gia-lap.js), không đụng dữ liệu thật.
 * Cách chạy: mở http://localhost:8765/muon/?thu, trong bảng điều khiển gõ:
 *   await import('/kiem-thu/kiem-thu.js'); await chayThu()                                                */
window.chayThu = async () => {
  const T = window.THU, L = []; let hong = 0;
  const g = (viec, o = {}, phien) => T.goi(JSON.stringify({ viec, phien, ...o }));
  const ck = (t, c, x) => { if (!c) { hong++; L.push('SAI  ' + t + ' → ' + (JSON.stringify(x) || '').slice(0, 300)); } else L.push('OK   ' + t); };
  const H = 36e5, d = new Date(); d.setDate(d.getDate() + 1); if (!d.getDay()) d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); const n = +d;
  let k = await g('dangNhap', { idToken: 'sv1@thu.test' }); ck('SV đăng nhập', k.ok, k); const sv = k.phien; ck('có 92 loại thiết bị', k.duLieu.thietBi.length === 92, k.duLieu.thietBi.length);
  k = await g('san'); ck('nạp sẵn trước khi đăng nhập, không lộ dữ liệu', k.ok && Object.keys(k).filter(x => x !== 'ok').length === 0, k);
  {   // đăng nhập lần đầu không đọc lại cả bảng; người cũ không phải chờ ghi Sheet
    const doc = window.docBang_; let lan = 0; window.docBang_ = x => { if (x === 'nguoiDung') lan++; return doc(x); };
    try {
      await g('san'); lan = 0; const a = await g('dangNhap', { idToken: 'lanDau@thu.test' }); ck('lần đầu chỉ đọc bảng người dùng 1 lần', a.ok && lan === 1, [lan, a.loi]);
      lan = 0; const b = await g('dangNhap', { idToken: 'landau@thu.test' }); ck('vào lại không đọc, không ghi Sheet', b.ok && lan === 0, [lan, b.loi]);
      ck('dữ liệu nhớ khớp với Sheet', JSON.stringify(window.docNhanh_('nguoiDung')) === JSON.stringify(doc('nguoiDung')), [window.docNhanh_('nguoiDung').at(-1), doc('nguoiDung').at(-1)]);
      const d = doc('nguoiDung').find(x => x.email === 'landau@thu.test'); d.vao = new Date(Date.now() - 2 * 864e5); window.luuDong_('nguoiDung', d); window.xaNho_();
      const c = await g('dangNhap', { idToken: 'landau@thu.test' }); ck('giờ vào ghi ở nền', c.ok && c.sau === true && Date.now() - doc('nguoiDung').find(x => x.email === 'landau@thu.test').vao > 864e5, c.sau);
      await g('xuLySau', {}, c.phien); ck('ghi nền xong', Date.now() - doc('nguoiDung').find(x => x.email === 'landau@thu.test').vao < 6e4);
      const h = await g('luuHoSo', { hoTen: 'Lần Đầu Thử', maSo: '', loai: 'Nhân viên', sdt: '0900000977', donVi: 'Khoa Công nghệ Thông tin' }, c.phien); ck('lưu hồ sơ xong thấy ngay', h.ok && h.duLieu.toi.duHoSo && JSON.stringify(window.docNhanh_('nguoiDung')) === JSON.stringify(doc('nguoiDung')), h.loi);
    } finally { window.docBang_ = doc; }
  }
  k = await g('dangNhap', { idToken: 'nguoimoi@thu.test' }); ck('người mới chưa có hồ sơ', k.ok && !k.duLieu.toi.duHoSo, k); const moi = k.phien;
  k = await g('dangNhapQL', { ten: 'admin', matKhau: 'sai' }); ck('sai mật khẩu bị chặn', k.loi, k);
  k = await g('dangNhapQL', { ten: 'admin', matKhau: 'admin' }); ck('admin/admin vào được, buộc đổi', k.ok && k.duLieu.toi.phaiDoi && !k.duLieu.thietBi, k); const adCu = k.phien;
  k = await g('lichSu', {}, adCu); ck('chưa đổi mật khẩu thì bị chặn', k.loi, k);
  k = await g('doiMatKhau', { cu: 'admin', moi: 'thu-nghiem-1' }, adCu); ck('đổi mật khẩu', k.ok && k.duLieu.quanLy, k); const ad = k.phien;
  k = await g('taiLai', {}, adCu); ck('phiên cũ hết hiệu lực', k.hetPhien, k);
  k = await g('luuTaiKhoan', { ten: 'kho1', hoTen: 'Kho Một', quyen: 'Trực kho', matKhau: 'thu-nghiem-2', moi: true }, ad); ck('tạo tài khoản kho', k.ok && k.ds.length === 2, k);
  ck('không lộ mã băm mật khẩu', !/matKhau|muoi/.test(JSON.stringify(k)), k);
  k = await g('taiLai', {}, sv.slice(0, -3) + 'abc'); ck('phiên giả bị chặn', k.hetPhien, k);
  for (const v of ['duyet', 'lichSu', 'luuThietBi', 'dsNguoiDung', 'luuCauHinh', 'layAnh', 'duyetGopY', 'xuatGopY']) { k = await g(v, {}, sv); ck('SV không gọi được ' + v, /không có quyền/.test(k.loi), k); }
  const tb = (await g('taiLai', {}, sv)).duLieu.thietBi, cam = tb.find(t => t.maTaiSan === '27833').ma, the = tb.find(t => /32G/.test(t.ten)).ma, tongThe = tb.find(t => t.ma === the).soLuong;
  const mot = (o, p = sv) => g('taoPhieu', { nhan: n, han: n + 5 * H, mucDich: 'Đồ án, bài tập nhóm', mon: [{ ma: cam, soLuong: 1 }], ...o }, p);
  k = await mot({ maYc: 'yeucau-0001' }); ck('trong ngày tự duyệt, tính đang mượn ngay', k.trangThai === 'Đang mượn', k); const p1 = k.phieu;
  k = await mot({ maYc: 'yeucau-0001' }); ck('gửi lại cùng mã không tạo phiếu 2', k.phieu === p1, k);
  k = await mot({ nhan: n + H, han: n + 2 * H }); ck('trùng máy bị chặn', k.loi, k);
  k = await g('conTrong', { nhan: n + 5 * H, han: n + 6 * H }, sv); ck('máy người khác đặt giờ khác thì vẫn mượn được', k.ranh?.[cam] === 1, k.ranh?.[cam] ?? k); k = await g('conTrong', { nhan: n + 4 * H, han: n + 6 * H }, sv); ck('chạm vào giờ đã có người thì hết', k.ranh?.[cam] === 0, k.ranh?.[cam] ?? k);
  k = await g('taiLai', {}, sv); { const t = k.duLieu.thietBi.find(t => t.ma === cam); ck('trang nhận các khoảng giờ máy bị giữ', (t.giu || []).some(x => x[0] === n && x[1] === n + 5 * H && x[2] === 1) && t.ranh === (n <= Date.now() ? 0 : 1), t); }
  ck('email chờ gửi ở nền', k.sau === true && !T.mail.length, [k.sau, T.mail.length]); k = await g('xuLySau', {}, sv); ck('gửi email ở nền', k.so > 0 && T.mail.length === 2, [k, T.mail.length]); const mTruoc = T.mail.length; await g('xuLySau', {}, sv); ck('không gửi email hai lần', T.mail.length === mTruoc, 0);
  k = await g('taiLai', {}, sv); ck('hết việc nền thì không gọi nữa', !k.sau, k.sau);
  k = await mot({ nhan: n - 4 * H, han: n + H }); ck('ngoài giờ bị chặn', k.loi, k);
  k = await mot({ han: n + 4 * H, noiDung: '=1+1', mon: [{ ma: the, soLuong: 5 }] }); ck('quá số lượng thì chờ duyệt', k.trangThai === 'Chờ duyệt', k); const p2 = k.phieu;
  k = await mot({ mon: [{ ma: the, soLuong: 1 }] }, moi); ck('thiếu hồ sơ bị chặn', /hồ sơ/.test(k.loi), k);
  const hs = { hoTen: 'Người Mới', sdt: '0922222222', donVi: 'Khoa CNTT' };
  k = await g('luuHoSo', { ...hs, loai: 'Sinh viên', lop: '22TT01' }, moi); ck('sinh viên phải có mã', /Mã sinh viên/.test(k.loi), k);
  k = await g('luuHoSo', { ...hs, loai: 'Nhân viên', lop: 'X' }, moi); ck('nhân viên không cần mã, lớp', k.ok && k.duLieu.toi.duHoSo && k.duLieu.toi.loai === 'Nhân viên' && k.duLieu.toi.maSo === 'NGUOIMOI' && !k.duLieu.toi.lop, k);
  k = await g('luuHoSo', { ...hs, loai: 'Sinh viên', maSo: '122000555', lop: 'KHOA CNTT' }, moi); ck('lớp ghi sai bị chặn', /Lớp/.test(k.loi), k);
  k = await g('luuHoSo', { ...hs, donVi: 'abc', loai: 'Nhân viên' }, moi); ck('đơn vị ngoài danh sách bị chặn', /danh sách/.test(k.loi), k);
  { const IT = 'Khoa Công nghệ Thông tin', sai = ['Khoa CNTT', 'CNTT,26MC111', 'Khoa CNTT - 26MC111', 'Khoa CNTT , lớp 26MC111, CLB Nhiếp Ảnh', 'Khoa CNTT, lớp 26MC111, CLB Tuyền Thông Đa Phương Tiện', 'Khoa Công nghệ thông tin', IT].filter(x => window.chuanDonVi_(x) !== IT);
  ck('mọi cách ghi CNTT về một tên', !sai.length && window.chuanDonVi_('Ngôn Ngữ Anh') === 'Khoa Ngôn ngữ Anh' && window.chuanDonVi_('Tổ bảo vệ') === 'Tổ bảo vệ' && window.dsDonVi_().every(x => window.chuanDonVi_(x) === x), sai); }
  k = await g('huyPhieu', { phieu: p2 }, moi); ck('không hủy được phiếu người khác', k.loi, k);
  k = await g('dangNhapQL', { ten: 'kho1', matKhau: 'thu-nghiem-2' }); k = await g('doiMatKhau', { cu: 'thu-nghiem-2', moi: 'thu-nghiem-3' }, k.phien); const kho = k.phien; ck('trực kho đổi mật khẩu', k.ok, k);
  k = await g('luuCauHinh', { gt: {} }, kho); ck('trực kho không sửa cấu hình', /quyền/.test(k.loi), k);
  k = await g('duyet', { phieu: p2, dongY: true }, kho); ck('duyệt', k.ok, k); ck('duyệt xong là đang mượn, số liệu đổi ngay', k.duLieu.quanLy.phieu.find(p => p.phieu === p2).trangThai === 'Đang mượn' && k.duLieu.quanLy.thongKe.gan.some(x => x.ma === p2), k.duLieu.quanLy.thongKe); ck('không còn việc giao máy', (await g('giao', { phieu: p2 }, kho)).loi, 0); await g('xuLySau', {}, sv); ck('duyệt xong có hẹn nhắc trả', T.trig().some(t => t.getHandlerFunction() === 'nhacThietBi'), 0);
  ck('số đang mượn đúng', k.duLieu?.thietBi.find(t => t.ma === the).dangMuon === 5, 0);
  k = await g('xinGiaHan', { phieu: p1, den: n + 7 * H }, sv); ck('xin gia hạn', k.ok, k); k = await g('duyetGiaHan', { phieu: p1, dongY: true }, kho); ck('duyệt gia hạn', k.ok && k.duLieu.quanLy.phieu.find(p => p.phieu === p1).han === n + 7 * H, k);
  k = await g('nhanLai', { phieu: p2, mon: [{ id: p2 + '.1', tinhTrang: 'Tốt' }], anh: [] }, kho); ck('trả thiếu ảnh bị chặn', /ảnh/.test(k.loi), k);
  k = await g('nhanLai', { phieu: p2, mon: [{ id: p2 + '.1', tinhTrang: 'Hỏng', ghiChu: 'gãy' }], anh: ['QUJD'] }, kho); ck('nhận lại hỏng', k.ok, k); const sc = k.duLieu?.quanLy.suCo[0]; ck('sinh sự cố, tạm ngưng 5', sc && k.duLieu.thietBi.find(t => t.ma === the).ngung === 5, sc);
  k = await g('xuLySuCo', { ma: sc?.ma, trangThai: 'Đã xử lý', ketQua: 'mất 5', chiPhi: 50000, veKho: false }, kho); ck('đóng sự cố trừ kho', k.duLieu?.thietBi.find(t => t.ma === the).soLuong === tongThe - 5, k);
  k = await g('lichSu', { loai: 'thietBi' }, kho); const anh = k.ds?.find(p => p.anhTra)?.anhTra; ck('xem ảnh trả', (await g('layAnh', { id: anh }, kho)).anh === 'QUJD', k); ck('ảnh lạ bị chặn', (await g('layAnh', { id: 'KHAC' }, kho)).loi, 0);
  const ph = { muon: n, tra: n + 2 * H, lyDo: 'Quay bài tập nhóm môn quay phim', camKet: true }, gv = { choEmail: 'gv@thu.test', hoTen: 'giảng viên a', maSo: 'gv1', sdt: '0911111111' };
  k = await g('muonPhong', ph, sv); ck('mượn phòng', k.ma, k); const mp = k.ma;
  k = await g('muonPhong', { ...ph, ...gv, muon: n + H, tra: n + 3 * H }, kho); ck('trùng phòng bị chặn, báo giờ bận, không ghi dòng', k.loi && k.trung?.[0].muon === n && T.trang['Mượn phòng'].o.filter(x => x && x.length).length === 2, k);
  k = await g('muonPhong', { ...ph, ...gv, muon: n + 2 * H, tra: n + 3 * H }, kho); ck('đăng ký phòng hộ', k.ok, k); const mp2 = k.ma;
  k = await g('lichPhong', { tu: n - H, den: n + 9 * H }, moi); ck('lịch ẩn tên với người mượn', k.lich?.length === 2 && !/Giảng Viên|gv@|sv1@/i.test(JSON.stringify(k.lich)), k); await g('xuLySau', {}, sv); ck('có 2 sự kiện lịch Google', T.suKien.length === 2, T.suKien.length);
  { const sh = T.trang['Mượn phòng'], C = window.C, h = sh.o.find(r => r && r[C.maLuot] === mp); h[C.muon] = new Date(Date.now() - H); h[C.tra] = new Date(Date.now() + H); window._nho = {}; window.voiKhoa_(() => window.danhDau_('theoDoi')); k = await g('taiLai', {}, kho); ck('đến giờ tự thành đang sử dụng', k.duLieu.quanLy.phong.find(p => p.ma === mp).trangThai === 'Đang sử dụng', k.duLieu.quanLy.phong); } k = await g('nhanPhong', { ma: mp, tinhTrang: 'Tốt', anh: ['QUJD'] }, kho); ck('nhận phòng', k.ok && k.duLieu.quanLy.phong.find(p => p.ma === mp).trangThai === 'Đã trả', k);
  k = await g('huyPhong', { ma: mp2, lyDo: 'bận' }, kho); await g('xuLySau', {}, kho); ck('hủy phòng, xóa lịch', k.ok && T.suKien.length === 1, k);
  k = await g('luuNhieuTb', { ds: [{ ten: 'Máy A', nhom: 'Test', soLuong: '3' }, { ten: 'Máy B' }] }, ad); ck('thêm nhiều thiết bị', k.so === 2 && k.duLieu.thietBi.length === 94, k);
  k = await g('luuAnhTb', { ma: cam, anh: 'QUJD' }, sv); ck('SV không đổi được ảnh thiết bị', /quyền/.test(k.loi), k);
  k = await g('luuAnhTb', { ma: cam, anh: 'QUJD' }, kho); { const a = k.duLieu?.thietBi.find(t => t.ma === cam).anh; ck('đổi ảnh thiết bị, chỉ chia sẻ ảnh này', /googleusercontent.com\/d\/ANH/.test(a) && T.chiaSe.length === 1, a);
    const t = k.duLieu.thietBi.find(t => t.ma === cam); k = await g('luuThietBi', { tb: { ma: cam, ten: t.ten, nhom: t.nhom, soLuong: t.soLuong, trangThai: t.trangThai } }, ad); ck('sửa thiết bị không mất ảnh', k.duLieu?.thietBi.find(t => t.ma === cam).anh === a, k); }
  { const q = (await g('taiLai', {}, kho)).duLieu; ck('tổng quan có 14 ngày, hoạt động gần đây', q.quanLy.thongKe.ngay.length === 14 && q.quanLy.thongKe.ngay[13].tb >= 6 && q.quanLy.thongKe.gan.length > 0, q.quanLy.thongKe); ck('có lịch phòng 6 tuần, người mượn không thấy tên', q.lich.ds.length > 0 && !/hoTen|sv1@/.test(JSON.stringify((await g('taiLai', {}, moi)).duLieu.lich)), 0); }
  k = await g('nhanLai', { phieu: p1, mon: [{ id: p1 + '.1', tinhTrang: 'Tốt' }], anh: ['QUJD'] }, kho); ck('ghi nhận trả thì máy hiện lại', k.duLieu?.thietBi.find(t => t.ma === cam).ranh === 1, k);
  k = await g('baoCao', {}, kho); ck('báo cáo', k.ok && k.suCo.chiPhi === 50000, k);
  k = await g('hoiAi', { hoi: 'mượn phòng studio đăng ký ra sao' }, sv); ck('trợ lý không khóa → hỏi đáp', k.nguon === 'Hỏi đáp', k); k = await g('hoiAi', { hoi: 'thời tiết ngày mai' }, sv); ck('không biết thì nói', k.nguon === 'Chưa trả lời được', k);
  k = await g('gopY', { phan: 'Mượn thiết bị', noiDung: '=Nút hơi nhỏ\n## giả tiêu đề', noi: 'muon' }, sv); ck('gửi góp ý', k.ok && k.ma, k); const gy = k.ma;
  k = await g('gopY', { noiDung: 'a' }, sv); ck('góp ý quá ngắn bị chặn', k.loi, k);
  k = await g('taiLai', {}, ad); const o = k.duLieu.gopY?.[0]; ck('góp ý có giờ, người gửi, phần', o && o.luc && o.email === 'sv1@thu.test' && o.phan === 'Mượn thiết bị' && o.trangThai === 'Mới', o);
  ck('trực kho và SV không nhận góp ý', !(await g('taiLai', {}, kho)).duLieu.gopY && !(await g('taiLai', {}, sv)).duLieu.gopY, 0);
  k = await g('xuatGopY', {}, ad); ck('chưa duyệt thì không gom', k.so === 0, k); await g('duyetGopY', { ma: gy, trangThai: 'Cần sửa', ghiChu: 'làm' }, ad); k = await g('xuatGopY', {}, ad); ck('gom góp ý cần sửa', k.so === 1 && T.tepChu['can-sua.md'].nd.includes(gy) && !/\n## giả/.test(T.tepChu['can-sua.md'].nd), k);
  k = await g('taiLai', {}, sv); const nd = k.duLieu.noiDung; ck('nội dung đủ 4 phần, đã thay số', new Set(nd.muc.map(m => m.phan)).size === 4 && !/\{\w+\}/.test(JSON.stringify(nd)), nd);
  ck('nội quy trong email đủ 26 điều, dùng nguyên văn', window.noiQuy_().reduce((t, m) => t + m[1].length, 0) === 26 && !JSON.stringify(window.noiQuy_()).includes('||') && /100%/.test(window.viPham_()), window.noiQuy_());
  k = await g('luuCauHinh', { gt: { toiDaMon: '4' } }, ad); k = await g('taiLai', {}, sv); ck('đổi cấu hình thì hướng dẫn đổi theo', /tối đa 4 thiết bị/.test(JSON.stringify(k.duLieu.noiDung)), 0); await g('luuCauHinh', { gt: { toiDaMon: '2' } }, ad);
  const goc = (await g('taiLai', {}, ad)).duLieu.noiDungGoc[0]; k = await g('luuNoiDung', { ...goc, cacY: goc.cacY + '\nÝ mới thêm', hien: 'Có' }, ad); k = await g('taiLai', {}, sv); ck('sửa nội dung thì trang mượn đổi', /Ý mới thêm/.test(JSON.stringify(k.duLieu.noiDung)), k.loi);
  ck('trang giới thiệu nhận cùng nội dung', /Ý mới thêm/.test(window.doGet({ parameter: { duLieu: 1 } }).s), 0); k = await g('luuNoiDung', { ...goc }, sv); ck('SV không sửa được nội dung', /quyền/.test(k.loi), k);
  await g('xuLySau', {}, sv); const m0 = T.mail.length; k = await g('xacNhanDoc', {}, sv); await g('xuLySau', {}, sv); ck('xác nhận đã đọc', k.ok && k.duLieu.toi.daDoc && T.mail.length === m0 + 1, k); k = await g('xacNhanDoc', {}, sv); ck('xác nhận lần 2 không gửi lại', k.ok && T.mail.length === m0 + 1, k);
  await g('luuCauHinh', { gt: { phienBan: '9.9' } }, ad); k = await g('taiLai', {}, sv); ck('tăng phiên bản thì phải xác nhận lại', !k.duLieu.toi.daDoc, 0);
  k = await g('hoiAi', { hoi: 'để đồ trong tủ qua đêm được không' }, sv); ck('trợ lý tìm trong nội quy', /tủ qua đêm/.test(k.traLoi), k);
  for (let i = 0; i < 6; i++) k = await g('dangNhapQL', { ten: 'kho1', matKhau: 'x' }); ck('sai 5 lần thì tạm khóa', /5 lần/.test(k.loi), k);
  // Chuyển từ DMS: dữ liệu bịa, đúng cấu trúc thật
  {
  const tmD = window.thuMucDuLieu_('dms'), tep = (t, v) => tmD.createFile(t + '.json', JSON.stringify(v)), ut = '2026-12-20T01:00:00.500000', bm = (i, st, o) => ({ _id: 'b' + i, device_id: 'd1', user_id: 'u1', group_id: 'g' + i, borrow_date: ut, expected_return_date: '2026-12-20T10:00:00', actual_return_date: null, created_at: ut, status: st, purpose: '📚 Học tập', notes: null, return_images: [], quantity: 1, ...o });
  tep('devices', [{ _id: 'd1', name: 'Canon RP + Lens 24 - 105', code: '27842', quantity: 1 }, { _id: 'd2', name: 'mic  comica c3', quantity: 2 }, { _id: 'd3', name: 'Máy mới', quantity: 4 }]);
  tep('users', [{ _id: 'u1', email: 'Cu@thu.test', full_name: 'Người Cũ', identity_id: '1', phone_number: '0900000001', user_type: 'Sinh viên', can_borrow: false }, { _id: 'u2', email: 'sv1@thu.test', full_name: 'Tên khác' }]);
  tep('borrow', [bm(1, 'Returned', { actual_return_date: '2026-12-20T09:00:00', notes: '[Tình trạng: Hoàn hảo / Bình thường]', return_images: ['https://a/1.jpg'] }), bm(2, 'Overdue'), bm(3, 'Overdue', { group_id: 'g2', device_id: 'd2' }), bm(4, 'Rejected', { device_id: 'mất', user_id: 'mất' })]);
  tep('maintenance', [{ _id: 'm1', title: 'Hỏng nút', device_id: 'd2', status: 'Open', priority: 'High', created_at: ut }]);
  const m1 = T.mail.length, dl = window.nhapTuDms(), pd = window.docBang_('phieu').filter(p => /^DMS-/.test(p.phieu)), tb = window.docBang_('thietBi'), nd1 = window.docBang_('nguoiDung');
  ck('DMS: khớp mã, khớp tên, thêm máy mới', tb.find(t => t.maTaiSan === '27842').maCu === 'd1' && tb.some(t => t.maCu === 'd2' && /Comica/.test(t.ten)) && dl.thietBi.themMoi.join() === 'Máy mới', dl);
  ck('DMS: đủ dòng, gom phiếu, giờ Việt Nam', pd.length === 4 && dl.dongMuon.soPhieu === 3 && +pd[0].nhan === Date.UTC(2026, 11, 20, 1) && pd[0].tinhTrangTra === 'Tốt' && pd[0].mucDich === 'Học tập', pd[0]);
  ck('DMS: đếm dòng thiếu người, thiếu máy', dl.dongMuon.khongTimThayNguoi === 1 && dl.dongMuon.khongTimThayMay === 1, dl);
  ck('DMS: giữ hồ sơ mới, giữ khóa mượn', nd1.filter(x => x.email === 'sv1@thu.test').length === 1 && nd1.find(x => x.email === 'cu@thu.test').khoa === 'Có', 0);
  await window[T.trig().map(t => t.getHandlerFunction()).find(h => /nhac/i.test(h)) || 'henNhac_'](); ck('DMS: phiếu trễ cũ không tự gửi email', !T.mail.slice(m1).some(m => /cu@thu/i.test(m.toi)), T.mail.slice(m1));
  let lan2 = ''; try { window.nhapTuDms(); } catch (e) { lan2 = e.message; } ck('DMS: chặn nhập hai lần', /Đã nhập/.test(lan2), lan2);
  }
  {
  const sh = T.trang['Mượn phòng'], C = window.C, n0 = window.docBang_('nguoiDung').length, r = sh.o[1].slice(), cu = new Date(Date.now() - 5 * 864e5); r[C.muon] = cu; r[C.tra] = new Date(+cu + H); r[C.email] = 'Moi2@thu.test'; r[C.ma] = 'gv0009'; r[C.sdt] = '0933333333'; r[C.tinhTrang] = 'Đã gửi mail'; const r2 = r.slice(); r2[C.maLuot] = 'MP-0990'; sh.appendRow(r2); const soD = sh.getLastRow(); sh.appendRow(r);
  const m2 = T.mail.length, q = window.nhapTuMuonPhong(), ma = window.docPhong_().map(p => p.ma), ng = window.docBang_('nguoiDung').find(x => x.email === 'moi2@thu.test');
  ck('lượt cũ: hết mã trùng, đủ dòng', new Set(ma).size === ma.length && ma.length === soD, q); ck('lượt cũ: tạo hồ sơ, đúng loại, không gửi email', ng?.loai === 'Giảng viên' && ng.sdt === '0933333333' && T.mail.length === m2, ng); ck('lượt cũ: đã qua giờ', window.docPhong_().some(p => p.trangThai === 'Đã qua giờ'), 0);
  const n1 = window.docBang_('nguoiDung').length; window.nhapTuMuonPhong(); ck('lượt cũ: chạy lại không trùng', window.docBang_('nguoiDung').length === n1 && n1 > n0, [n0, n1]);
  { const o = sh.o[1], goc = 'CNTT,26MC111'; o[C.donVi] = goc; window._nho = {}; const nk = window.docBang_('nhatKy').length, m3 = T.mail.length, a = window.chuanHoaDonVi(), b = window.chuanHoaDonVi();
  ck('gom đơn vị cũ, giữ chữ gốc, chạy lại không đổi', a.phong >= 1 && !b.phong && !b.nguoi && sh.o[1][C.donVi] === 'Khoa Công nghệ Thông tin' && window.docBang_('nhatKy').slice(nk).some(x => x.chiTiet.includes(goc)) && T.mail.length === m3, [a, b]);
  k = await g('baoCao', {}, kho); ck('báo cáo gom theo một tên đơn vị', k.phong.donVi.filter(x => /CNTT|Công nghệ/i.test(x[0])).length === 1, k.phong.donVi); }
  k = await g('muonPhong', { ...ph, muon: n + 30 * H, tra: n + 31 * H }, sv); ck('mã lượt mới không trùng mã cũ', k.ma && !ma.includes(k.ma), k);
  }
  // Củng cố: gửi lại, giành máy, mất email, chữ lạ từ biểu mẫu
  {
  const c = window.CacheService.getScriptCache(), mm = 'dangchay123'; c.put('yc:sv1@thu.test:' + mm, '"dang"', 400); k = await g('taoPhieu', { nhan: n, han: n + 5 * H, mucDich: 'Đồ án, bài tập nhóm', mon: [{ ma: cam, soLuong: 1 }], maYc: mm }, sv); ck('gửi lại khi lần trước còn chạy: chờ, không làm hai lần', k.ban && /đang được xử lý/.test(k.loi), k);
  for (const p of (await g('taiLai', {}, sv)).duLieu.cuaToi.phieu.filter(p => p.trangThai === 'Chờ duyệt' || p.trangThai === 'Đang mượn' && p.nhan > Date.now())) await g('huyPhieu', { phieu: p.phieu }, sv);
  const dl = (await g('taiLai', {}, sv)).duLieu, giu = dl.cuaToi.phieu.filter(p => p.trangThai === 'Đang mượn').reduce((a, p) => a + p.soLuong, 0), mx = Number(dl.cauHinh.toiDaMon), ro = dl.thietBi.filter(t => t.ranh > 0 && t.trangThai === 'Sẵn sàng');
  const kq = []; for (let i = 0; i < 4; i++) kq.push(await g('taoPhieu', { nhan: n, han: n + 2 * H, mucDich: 'Đồ án, bài tập nhóm', mon: [{ ma: ro[i].ma, soLuong: 1 }] }, sv));
  ck('chia nhỏ phiếu vẫn phải chờ duyệt', kq.every((x, i) => x.trangThai === (giu + i + 1 > mx ? 'Chờ duyệt' : 'Đang mượn')), [giu, mx, kq.map(x => x.trangThai || x.loi)]);
  k = await g('taoPhieu', { nhan: n, han: n + 90 * 24 * H, mucDich: 'Đồ án, bài tập nhóm', mon: [{ ma: ro[5].ma, soLuong: 1 }] }, sv); ck('không giữ máy quá xa', /60 ngày/.test(k.loi) || /rơi vào|trong giờ/.test(k.loi), k);
  k = await g('muonPhong', { ...ph, muon: n + 200 * 24 * H, tra: n + 201 * 24 * H }, sv); ck('không giữ phòng cả năm', /tối đa 15 giờ/.test(k.loi), k); k = await g('muonPhong', { ...ph, muon: n + 200 * 24 * H, tra: n + 200 * 24 * H + H }, sv); ck('không đặt phòng quá xa', /60 ngày/.test(k.loi), k);
  await g('xuLySau', {}, sv); const gui = window.MailApp.sendEmail, m0 = T.mail.length; window.MailApp.sendEmail = () => { throw new Error('hết hạn mức'); }; await g('gopY', { phan: 'Khác', noiDung: 'thử hàng chờ khi email lỗi' }, sv); await g('huyPhieu', { phieu: kq[0].phieu, lyDo: 'thử' }, ad); await g('xuLySau', {}, sv); window.MailApp.sendEmail = gui;
  const m1 = T.mail.length; await g('huyPhieu', { phieu: kq[1].phieu, lyDo: 'thử' }, ad); await g('xuLySau', {}, sv); ck('email lỗi được gửi lại lần sau', m1 === m0 && T.mail.slice(m1).filter(m => m.toi === 'sv1@thu.test').length >= 2, T.mail.slice(m1).map(m => m.toi)); const m2 = T.mail.length; await g('xuLySau', {}, sv); ck('gửi lại xong thì thôi', T.mail.length === m2 && !Object.keys(window.PropertiesService.getScriptProperties().getProperties()).some(x => /^(sau|lam):/.test(x)), 0);
  const x = (await g('taiLai', {}, ad)).duLieu.thietBi.find(t => t.soLuong > 2); k = await g('luuThietBi', { tb: { ...x, ngungCu: x.ngung + 1, soLuongCu: x.soLuong } }, ad); ck('không ghi đè số lượng vừa đổi', /vừa thay đổi/.test(k.loi), k);
  k = await g('dangNhapQL', { ten: 'kho1', matKhau: 'x', tb: window.ky_('tb|kho1') }); ck('máy quen không bị người lạ khóa', /chưa đúng/.test(k.loi), k);
  const HM = window.HOI_MP, tl = { [HM.hoTen]: '=HYPERLINK("http://a";"b")', [HM.ma]: '+123', [HM.email]: 'x@thu.test', [HM.donVi]: 'CNTT', [HM.sdt]: '=1+1', [HM.muon]: new Date(n + 50 * H), [HM.tra]: new Date(n + 51 * H), [HM.lyDo]: '=IMPORTDATA("http://a")' };
  window.khiDangKyMuon({ response: { getTimestamp: () => new Date(), getItemResponses: () => Object.keys(tl).map(q => ({ getItem: () => ({ getTitle: () => q }), getResponse: () => tl[q] })) } }); const hang = T.trang['Mượn phòng'].o.at(-1); ck('biểu mẫu: không ghi được công thức', !hang.some(o => /^[=+@]/.test(String(o))), hang);
  const nk = window.docBang_('noiDung').length, d = window.docBang_('noiDung')[0]; d.tieuDe = 'Phòng Studio CS4'; window.voiKhoa_(() => window.luuDong_('noiDung', d)); try { window.doiTenPhimTruong(); } catch (e) { ck('đổi tên chạy được', false, e.message); } ck('đổi tên thống nhất, giữ chữ gốc', window.docBang_('noiDung')[0].tieuDe === 'Phim trường' && window.docBang_('noiDung').length === nk && window.docBang_('nhatKy').some(o => /Phòng Studio CS4/.test(o.chiTiet)), window.docBang_('noiDung')[0].tieuDe);
  }
  // Góp ý lần 2
  {
  k = await g('muonPhong', { muon: n + 60 * H, tra: n + 61 * H, suKien: 'aaaaaaa', oDau: 'x', camKet: true }, sv); ck('nội dung ghi cho có bị chặn', /ghi rõ/.test(k.loi), k);
  k = await g('muonPhong', { muon: n + 60 * H, tra: n + 61 * H, suKien: 'Quay bài tập nhóm', oDau: 'Tại phim trường', camKet: true }, sv); ck('nội dung gồm sự kiện và nơi diễn ra', k.ma && window.docPhong_().find(p => p.ma === k.ma).lyDo === 'Quay bài tập nhóm · Ở: Tại phim trường', k);
  const kd = (await g('dangNhap', { idToken: 'trung@thu.test' })).phien, h1 = { hoTen: 'Người Trùng', loai: 'Sinh viên', lop: '22TT01', donVi: 'Khoa Công nghệ Thông tin' };
  k = await g('luuHoSo', { ...h1, maSo: '122000001', sdt: '0955555555' }, kd); ck('mã số đã có người dùng', /Mã số.*đã có/.test(k.loi) && !/sv1@/.test(k.loi), k);
  k = await g('luuHoSo', { ...h1, maSo: '122000099', sdt: '0900000003' }, kd); ck('số điện thoại đã có người dùng', /Số điện thoại.*đã có/.test(k.loi), k);
  const nk = window.docBang_('nhatKy').length, dem = () => window.docBang_('nguoiDung').length, truoc = dem();
  window.voiKhoa_(() => window.themDong_('nguoiDung', [{ email: 'sv1cu@thu.test', hoTen: 'sinh viên một', maSo: '122000001', sdt: '0944444444', loai: 'Sinh viên', tao: new Date(2020, 1, 1) }]));
  const pc = { id: 'X.1', phieu: 'TB-CU', tao: new Date(2020, 1, 1), nhan: new Date(2020, 1, 1), han: new Date(2020, 1, 2), lucTra: new Date(2020, 1, 2), maTb: cam, tenTb: 'Máy cũ', soLuong: 1, email: 'sv1cu@thu.test', hoTen: 'sinh viên một', trangThai: 'Đã trả' };
  window.voiKhoa_(() => window.themDong_('phieu', [pc])); window._nho = {};
  const dsT = (await g('dsNguoiDung', {}, ad)).ds; ck('đánh dấu hồ sơ trùng', dsT.filter(x => x.trung).length >= 2, dsT.filter(x => x.trung).map(x => x.email));
  window._nho = {}; const so = window.gopHoSoTrung(); ck('tự gộp một người hai hồ sơ, giữ bản cũ ở nhật ký', so === 1 && dem() === truoc && window.docBang_('phieu').find(p => p.phieu === 'TB-CU').email === 'sv1@thu.test' && window.docBang_('nhatKy').length > nk, [so, dem(), truoc]);
  window._nho = {}; const np = window.docBang_('phieu').length, lt = window.luuTruQuy(), q1 = T.trang['Quý 1-2020 · Thiết bị']; ck('lưu trữ quý: chép sang trang quý, rời trang chính', q1 && q1.getLastRow() === 2 && window.docBang_('phieu').length === np - lt.roiTrangChinh && lt.roiTrangChinh >= 1, lt);
  const lt2 = window.luuTruQuy(); ck('lưu trữ quý: chạy lại không trùng', q1.getLastRow() === 2 && !lt2.phieu && !lt2.phong, lt2);
  k = await g('lichSu', { loai: 'thietBi', tu: 0 }, kho); ck('lịch sử đọc cả trang quý', k.ds.some(p => p.phieu === 'TB-CU') && dem() === truoc, k.ds?.length);
  k = await g('luuThietBi', { tb: { ten: 'Máy lạ', nhom: 'nhóm tự gõ', soLuong: 1, trangThai: 'Sẵn sàng' } }, ad); ck('nhóm ngoài danh sách bị chặn', /nhóm/.test(k.loi), k);
  k = await g('luuThietBi', { anh: 'QUJD', tb: { ten: 'Máy có ảnh', nhom: 'âm thanh', soLuong: 1, trangThai: 'Sẵn sàng' } }, ad); const mo = k.duLieu?.thietBi.find(t => t.ten === 'Máy có ảnh'); ck('thêm máy kèm ảnh', mo?.nhom === 'Âm thanh' && /googleusercontent/.test(mo.anh), k.loi || mo);
  const cn = window.capNhatGopY2(); ck('cập nhật dữ liệu cũ chạy được', !Object.keys(cn).some(x => x !== 'saoLuuTruoc' && /LỖI/.test(cn[x])) && T.trig().some(t => t.getHandlerFunction() === 'viecTuan'), cn);
  // Rà soát 01/01/2027
  ck('quy tắc họ tên', window.tenDung_('Nguyễn Văn An') && window.tenDung_("Lê Thị H'Mai") && !window.tenDung_('An') && !window.tenDung_('Nguyen Van 123') && !window.tenDung_('asdf@ qwe'), 0);
  ck('quy tắc số điện thoại', window.sdtDung_('0912345678') && window.sdtDung_(window.sdt_('+84 912 345 678')) && !window.sdtDung_('0123456789') && !window.sdtDung_('091234567') && !window.sdtDung_('09123456789'), 0);
  ck('quy tắc mã sinh viên', window.maSvDung_('123000456') && !window.maSvDung_('12300045A') && !window.maSvDung_('1234567'), 0);
  k = await g('taoPhieu', { nhan: n, han: n + 2 * H, mucDich: 'Mục đích tự gõ', mon: [{ ma: cam, soLuong: 1 }] }, sv); ck('mục đích ngoài danh sách bị chặn', /không có trong danh sách/.test(k.loi), k.loi || k);
  { const lq = window.luuTruQuy, sl = window.saoLuu, gui = window.MailApp.sendEmail; let chay = 0, thu = 0; window.luuTruQuy = () => { chay++; }; window.saoLuu = () => { throw new Error('Drive lỗi'); }; window.MailApp.sendEmail = () => { thu++; }; window.viecTuan(); window.luuTruQuy = lq; window.saoLuu = sl; window.MailApp.sendEmail = gui; ck('sao lưu lỗi thì không dời phiếu cũ, có email báo', chay === 0 && thu >= 1, [chay, thu]); }
  ck('ngày nghỉ: đọc đúng danh sách', window.dsNgayNghi_({ ngayNghi: '1/1, 30/04; 10/02/2027 sai' }).join() === '01/01,30/04,10/02/2027' && window.laNgayNghi_(new Date(2027, 0, 1, 9), { ngayNghi: '01/01' }) && !window.laNgayNghi_(new Date(2027, 0, 2, 9), { ngayNghi: '01/01' }), window.dsNgayNghi_({ ngayNghi: '1/1, 30/04; 10/02/2027 sai' }));
  { const C = window.C, r = x => { const o = []; o[C.ttMail] = x; return o; }; ck('email phòng lỗi: đếm đúng số lần', window.lanLoiMail_(r('Lỗi lần 2: a@b: x')) === 2 && window.lanLoiMail_(r('Lỗi: x')) === 1 && window.lanLoiMail_(r('Đã gửi')) === 0, 0); }
  { window._nho = {}; const tr = window.docBang_('nhatKy').length; window.ghiLoi_('thu', new Error('lỗi thử')); window._nho = {}; const nk = window.docBang_('nhatKy'); ck('lỗi máy chủ được ghi vào Nhật ký', nk.length === tr + 1 && nk[nk.length - 1].viec === 'Lỗi máy chủ', nk.length - tr); }
  { const d3 = new Date(n + 3 * 24 * H); d3.setHours(23, 0, 0, 0); k = await g('muonPhong', { ...ph, muon: +d3, tra: +d3 + H }, sv); ck('mượn phòng ngoài 7h–22h bị chặn ở máy chủ', /7:00/.test(k.loi), k.loi || k); }
  { const d0 = (await g('taiLai', {}, ad)).duLieu, x3 = d0.thietBi.find(t => t.ranh >= 3 && t.trangThai === 'Sẵn sàng'); k = await g('taoPhieu', { choEmail: 'sv1@thu.test', giaoNgay: true, han: Date.now() + 2 * H, mucDich: 'Đồ án, bài tập nhóm', mon: [{ ma: x3.ma, soLuong: 3 }] }, ad); const pq = k.phieu;
    k = await g('nhanLai', { phieu: pq, mon: [{ id: pq + '.1', tinhTrang: 'Hỏng', ghiChu: 'vỡ 1 cái', soHong: 1 }], anh: ['QUJD'] }, kho); ck('mượn 3 hỏng 1 thì chỉ ngưng 1', k.duLieu?.thietBi.find(t => t.ma === x3.ma).ngung === x3.ngung + 1, k.loi || [x3.ngung, k.duLieu?.thietBi.find(t => t.ma === x3.ma).ngung]); }
  }
  // 100 người mở trang: chỉ đọc lại Sheet khi có thay đổi
  const t0 = performance.now(); let loi = 0; for (let i = 0; i < 100; i++) if (!(await g('taiLai', {}, sv)).ok) loi++; ck('100 lượt tải liên tiếp không lỗi', !loi, loi);
  L.push('Thời gian 100 lượt: ' + Math.round(performance.now() - t0) + ' ms (giả lập)', 'Email: ' + T.mail.length + ' tới ' + [...new Set(T.mail.map(m => m.toi))].join(', '), 'Lịch hẹn: ' + T.trig().map(t => t.getHandlerFunction()).join(', '));
  return (hong ? hong + ' MỤC SAI' : 'TẤT CẢ ĐẠT') + '\n' + L.join('\n');
};
