/* Dùng chung cho trang mượn (muon/) và trang quản lý (admin/), phân biệt bằng data-trang ở thẻ <html>. Dữ liệu nằm ở Google Sheet, gọi qua Apps Script (apps-script/HeThong.gs). */
(() => {
'use strict';
const CH = window.CAU_HINH, app = document.getElementById('app'), hop = document.getElementById('hop'), bao = document.getElementById('bao');
const ADMIN = document.documentElement.dataset.trang === 'admin';
const GIO = 36e5, NGAY = 864e5;
let phien = null, D = null;                          // phiên đăng nhập, dữ liệu mới nhất từ máy chủ
const gio = {}; let khoang = null, ranh = null;      // giỏ mượn, khoảng thời gian, số còn trống trong khoảng đó
let tuan = dauTuan(new Date()), lich = null, chonPhong = null;
let tabPhieu = 'cho', tabPhong = 'nay', bcLuu = null, nguoi = null, lsLuu = null;
const KHOA_LUU = ADMIN ? 'phienAdmin' : 'phienMuon';
const kho = { get: () => { try { return localStorage.getItem(KHOA_LUU); } catch { return null; } }, set: v => { try { v ? localStorage.setItem(KHOA_LUU, v) : localStorage.removeItem(KHOA_LUU); } catch {} } };

/* ---------- tiện ích ---------- */
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const gioF = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const ngF = t => { const d = new Date(t); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1); };
const ngDu = t => t ? ngF(t) + '/' + new Date(t).getFullYear() : '';
const luc = t => t ? gioF(t) + ' ' + THU[new Date(t).getDay()] + ' ' + ngF(t) : '—';
const doan = (a, b) => ngDu(a) === ngDu(b) ? gioF(a) + ' – ' + gioF(b) + ', ' + THU[new Date(a).getDay()] + ' ' + ngF(a) : luc(a) + ' → ' + luc(b);
const oGio = t => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + gioF(t); };
const oNgay = t => oGio(t).slice(0, 10);
function dauTuan(d) { d = new Date(d); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
const cong = (d, n) => { d = new Date(d); d.setDate(d.getDate() + n); return d; };
const homNay = t => ngDu(t) === ngDu(Date.now());
const khongDau = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const chon = (ds, gt) => ds.map(x => `<option${x === gt ? ' selected' : ''}>${e(x)}</option>`).join('');
const nhan = (s, m) => `<span class="nhan ${m || ''}">${e(s)}</span>`;
const trong = s => `<p class="trong">${e(s)}</p>`;
let baoHen;
function thongBao(s, loi) { bao.textContent = s; bao.className = 'hien' + (loi ? ' loi' : ''); clearTimeout(baoHen); baoHen = setTimeout(() => bao.className = '', loi ? 6000 : 3500); }

/* ---------- gọi máy chủ ---------- */
const maNgauNhien = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const nghi = ms => new Promise(r => setTimeout(r, ms));
async function goi(viec, duLieu) {
  // maYc giống nhau ở mọi lần gửi lại → máy chủ không làm một việc hai lần
  const goiTin = JSON.stringify({ ...duLieu, viec, phien, maYc: maNgauNhien() });
  let kq;
  for (let lan = 0; ; lan++) {
    try {
      kq = window.THU ? await window.THU.goi(goiTin)
        : await (await fetch(CH.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: goiTin })).json();
      if (!kq.ban) break;
    } catch { kq = null; }
    // Đông người (Apps Script chạy tối đa 30 yêu cầu cùng lúc) hoặc mạng chập chờn: chờ rồi tự gửi lại, giãn cách ngẫu nhiên
    if (lan >= 4) { if (kq) break; throw new Error('Không kết nối được hệ thống. Kiểm tra mạng rồi thử lại.'); }
    if (lan === 1) thongBao('Hệ thống đang đông, trang tự thử lại…');
    await nghi(600 * 2 ** lan * (.6 + Math.random() * .8));
  }
  if (kq.hetPhien) { dangXuat(); throw new Error(kq.loi); }
  if (kq.loi) throw new Error(kq.loi);
  if (kq.phien) { phien = kq.phien; kho.set(phien); }
  if (kq.duLieu) { D = kq.duLieu; ranh = null; lich = null; bcLuu = lsLuu = null; }
  return kq;
}
/** Làm một việc từ nút bấm: khóa nút, gọi, báo kết quả, vẽ lại. */
async function lam(nut, viec, duLieu, xong) {
  const chu = nut && nut.textContent;
  if (nut) { nut.disabled = true; nut.textContent = 'Đang xử lý…'; }
  try {
    const kq = await goi(viec, duLieu);
    if (hop.open) hop.close();
    thongBao(typeof xong === 'function' ? xong(kq) : xong);
    ve();
    return kq;
  } catch (err) {
    const o = hop.open && hop.querySelector('.loiO');
    if (o) o.textContent = err.message; else thongBao(err.message, true);
    if (nut) { nut.disabled = false; nut.textContent = chu; }
  }
}
function dangXuat() { phien = null; D = null; noiChuyen.length = 0; kho.set(null); if (hop.open) hop.close(); veVao(); }

/* ---------- hộp thoại ---------- */
let hopGui = null;
function moHop(tieuDe, than, nutChu, gui) {
  hopGui = gui;
  hop.innerHTML = `<form method="dialog"><h2>${e(tieuDe)}</h2>${than}<p class="loiO" role="alert"></p>
    <div class="chan"><button class="nut phu" type="button" data-viec="dongHop">Đóng</button>${nutChu ? `<button class="nut" type="submit">${e(nutChu)}</button>` : ''}</div></form>`;
  if (!hop.open) hop.showModal();
}
hop.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; if (hopGui) hopGui(Object.fromEntries(new FormData(f)), ev.submitter || f.querySelector('[type=submit]'), f); });

async function nenAnh(tep) {
  const bm = await createImageBitmap(tep), k = Math.min(1, 1280 / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = bm.width * k; c.height = bm.height * k;
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .75).split(',')[1];
}
async function docAnh(f, nut) {
  const tep = [...f.querySelector('[type=file]').files];
  if (!tep.length) throw new Error('Cần ít nhất 1 ảnh khi nhận lại.');
  if (tep.length > 4) throw new Error('Chọn tối đa 4 ảnh.');
  nut.disabled = true;
  try { return await Promise.all(tep.map(nenAnh)); } catch { throw new Error('Không đọc được ảnh. Hãy chọn ảnh JPG hoặc PNG.'); } finally { nut.disabled = false; }
}
const oAnh = '<label class="o">Ảnh khi nhận lại <small>(1 đến 4 ảnh)</small><input type="file" accept="image/*" multiple></label>';

/* ---------- gom phiếu ---------- */
function gom(ds) {
  const m = new Map();
  ds.forEach(p => { const k = p.phieu + '|' + p.trangThai; if (!m.has(k)) m.set(k, { ...p, mon: [] }); m.get(k).mon.push(p); });
  return [...m.values()];
}
const quaHan = p => p.trangThai === 'Đang mượn' && p.han < Date.now();
const tenMon = p => p.mon.map(m => e(m.tenTb) + (m.maTaiSan ? ' ' + e(m.maTaiSan) : '') + (m.soLuong > 1 ? ' × ' + m.soLuong : '')).join(', ');
const nhanPhieu = p => quaHan(p) ? nhan('Quá hạn', 'do') : nhan(p.trangThai, { 'Chờ duyệt': 'vang', 'Đã duyệt': 'lam', 'Đang mượn': 'xanh', 'Từ chối': 'do' }[p.trangThai]);
const nhanPhong = p => nhan(p.trangThai, { 'Đã đăng ký': 'lam', 'Đang sử dụng': 'xanh', 'Bị từ chối': 'do' }[p.trangThai]);
const nut = (viec, ma, chu, phu) => `<button class="nut nho${phu ? ' phu' : ''}" data-viec="${viec}" data-ma="${e(ma)}">${e(chu)}</button>`;

function dongPhieu(p, ql) {
  const n = [];
  if (ql) {
    if (p.trangThai === 'Chờ duyệt') n.push(nut('duyet', p.phieu, 'Duyệt'), nut('tuChoi', p.phieu, 'Từ chối', 1));
    if (p.trangThai === 'Đã duyệt') n.push(nut('giao', p.phieu, 'Giao máy'), nut('huyPhieu', p.phieu, 'Hủy', 1));
    if (p.trangThai === 'Đang mượn') { n.push(nut('nhanLai', p.phieu, 'Nhận lại')); if (p.giaHan) n.push(nut('giaHanQL', p.phieu, 'Xem gia hạn', 1)); n.push(nut('nhac', p.phieu, 'Nhắc trả', 1)); }
  } else {
    if (p.trangThai === 'Chờ duyệt' || p.trangThai === 'Đã duyệt') n.push(nut('huyPhieu', p.phieu, 'Hủy phiếu', 1));
    if (p.trangThai === 'Đang mượn' && !p.giaHan) n.push(nut('xinGiaHan', p.phieu, 'Xin gia hạn', 1));
  }
  const phu = [ql ? `${e(p.hoTen)} (${e(p.maSo)}) · ${e(p.sdt)}` : '', e(p.mucDich) + (p.noiDung ? ': ' + e(p.noiDung) : '')].filter(Boolean).join(' · ');
  return `<li><div><div class="hang" style="justify-content:flex-start">${nhanPhieu(p)}<span class="mo so">${e(p.phieu)}</span></div>
    <p class="chinh">${tenMon(p)}</p><p class="so">${doan(p.lucGiao || p.nhan, p.han)}</p><p class="mo">${phu}</p>
    ${p.trangThai === 'Chờ duyệt' && p.lyDoDuyet ? `<p class="mo">Cần duyệt vì: ${e(p.lyDoDuyet)}</p>` : ''}
    ${p.giaHan ? `<p class="mo">Xin gia hạn đến ${luc(p.giaHan)}</p>` : ''}${p.lyDo ? `<p class="mo">Lý do: ${e(p.lyDo)}</p>` : ''}
    ${ql && p.soNhac ? `<p class="mo">Đã nhắc trễ ${p.soNhac} lần</p>` : ''}</div><div class="hang">${n.join('')}</div></li>`;
}
function dongPhong(p, ql) {
  const n = [];
  if (ql && p.trangThai === 'Đã đăng ký') n.push(nut('giaoPhong', p.ma, 'Giao phòng'));
  if (ql && p.trangThai === 'Đang sử dụng') n.push(nut('nhanPhong', p.ma, 'Nhận lại phòng'));
  if (p.trangThai === 'Đã đăng ký' && (ql || p.muon > Date.now())) n.push(nut('huyPhong', p.ma, 'Hủy', 1));
  return `<li><div><div class="hang" style="justify-content:flex-start">${nhanPhong(p)}<span class="mo so">${e(p.ma)}</span></div>
    <p class="chinh so">${doan(p.muon, p.tra)}</p><p class="mo">${ql ? `${e(p.hoTen)} (${e(p.maSo)}) · ${e(p.sdt)} · ${e(p.donVi)}<br>` : ''}${e(p.lyDo)}</p>
    ${p.tinhTrangTra ? `<p class="mo">Khi trả: ${e(p.tinhTrangTra)}${p.ghiChuTra ? ', ' + e(p.ghiChuTra) : ''}</p>` : ''}</div><div class="hang">${n.join('')}</div></li>`;
}
const danhSach = (ds, f, khong) => ds.length ? `<ul class="ds">${ds.map(f).join('')}</ul>` : trong(khong);
const dau = (t, mo, phai) => `<div class="dau"><div><h1>${t}</h1>${mo ? `<p>${mo}</p>` : ''}</div>${phai ? `<div class="hang">${phai}</div>` : ''}</div>`;

/* ---------- trang người mượn ---------- */
const TRANG = {};
TRANG['cua-toi'] = () => {
  const ph = gom(D.cuaToi.phieu).reverse(), dang = ph.filter(p => ['Chờ duyệt', 'Đã duyệt', 'Đang mượn'].includes(p.trangThai)), cu = ph.filter(p => !dang.includes(p));
  const pg = D.cuaToi.phong.slice().sort((a, b) => b.muon - a.muon), pgDang = pg.filter(p => p.trangThai === 'Đang sử dụng' || p.trangThai === 'Đã đăng ký' && p.tra > Date.now());
  const pgCu = pg.filter(p => !pgDang.includes(p)), tre = dang.filter(quaHan).length;
  return dau('Lượt mượn của tôi', '', '<a class="nut" href="#muon-thiet-bi">Mượn thiết bị</a><a class="nut phu" href="#muon-studio">Mượn Studio</a><button class="nut phu" data-viec="baoSuCo">Báo sự cố</button>') +
    (D.toi.khoa ? `<p class="canh do">Bạn đang bị khóa mượn thiết bị: ${e(D.toi.lyDoKhoa)}. Liên hệ quản lý để mở lại.</p>` : '') +
    (tre ? `<p class="canh do">Có ${tre} phiếu quá hạn. Vui lòng trả tại ${e(D.cauHinh.noiNhanTra)}.</p>` : '') +
    `<div class="hai"><section class="khoi"><h2>Thiết bị</h2>${danhSach(dang, p => dongPhieu(p), 'Bạn chưa mượn thiết bị nào.')}</section>
     <section class="khoi"><h2>Studio CS4</h2>${danhSach(pgDang, p => dongPhong(p), 'Bạn chưa có lịch dùng Studio.')}</section></div>` +
    (cu.length || pgCu.length ? `<section class="khoi" style="margin-top:18px"><h2>Đã xong</h2>${danhSach([...cu.slice(0, 20).map(p => [p.nhan, dongPhieu(p)]), ...pgCu.slice(0, 20).map(p => [p.muon, dongPhong(p)])].sort((a, b) => b[0] - a[0]), x => x[1], '')}</section>` : '');
};

function khoangMacDinh() {
  const c = D.cauHinh, h = s => { const m = String(s).match(/(\d+)\D*(\d*)/); return [Number(m?.[1] ?? 8), Number(m?.[2] || 0)]; };
  const mo = h(c.gioMo), dong = h(c.gioDong), d = new Date(Date.now() + GIO); d.setMinutes(0, 0, 0);
  if (d.getHours() < mo[0]) d.setHours(...mo);
  const cuoi = x => { const y = new Date(x); y.setHours(dong[0], dong[1]); return y; };
  if (d >= cuoi(d)) { d.setDate(d.getDate() + 1); d.setHours(...mo); }
  const mos = c.ngayMo.toUpperCase().split(/[\s,;]+/);
  for (let i = 0; i < 7 && !mos.includes(THU[d.getDay()]); i++) { d.setDate(d.getDate() + 1); d.setHours(...mo); }
  return { nhan: +d, han: +cuoi(d) };
}
const coTheMuon = t => ranh ? ranh[t.ma] || 0 : t.ranh;
TRANG['muon-thiet-bi'] = () => {
  khoang = khoang && khoang.nhan > Date.now() ? khoang : khoangMacDinh();
  const c = D.cauHinh;
  if (!ranh) taiRanh();
  return dau('Mượn thiết bị', `Nhận và trả tại ${e(c.noiNhanTra)}, ${e(c.gioMo)} – ${e(c.gioDong)}, ${e(D.noiDung.so.ngayMo)}.`) + `<button class="thanhGio" id="thanhGio" data-viec="xemPhieu" ${soChon() ? '' : 'hidden'}>${chuGio()}</button>` +
    (D.toi.khoa ? `<p class="canh do">Bạn đang bị khóa mượn thiết bị: ${e(D.toi.lyDoKhoa)}.</p>` : '') +
    `<div class="muon"><section class="khoi"><div class="loc"><input type="search" id="tim" placeholder="Tìm tên hoặc mã tài sản" aria-label="Tìm thiết bị">
      <select id="locNhom" aria-label="Nhóm thiết bị"><option value="">Tất cả nhóm</option>${chon(cacNhom())}</select></div><div id="dsTb">${veTb()}</div></section>
     <form class="khoi gio" id="formMuon"><h2>Phiếu mượn</h2>
      <label class="o">Giờ nhận<input type="datetime-local" name="nhan" id="oNhan" value="${oGio(khoang.nhan)}" required></label>
      <label class="o">Hạn trả<input type="datetime-local" name="han" id="oHan" value="${oGio(khoang.han)}" required></label>
      <div id="gioHang">${veGio()}</div>
      <label class="o">Mục đích<select name="mucDich" required><option value="">Chọn mục đích</option>${chon(c.mucDich)}</select></label>
      <label class="o">Nội dung sử dụng <small>(môn học, tên sự kiện)</small><textarea name="noiDung" maxlength="500"></textarea></label>
      <button class="nut" style="width:100%" ${D.toi.khoa ? 'disabled' : ''}>Gửi phiếu mượn</button></form></div>`;
};
const cacNhom = () => [...new Set(D.thietBi.map(t => t.nhom))].sort((a, b) => a.localeCompare(b, 'vi'));
function veTb() {
  const q = khongDau(document.getElementById('tim')?.value || ''), nh = document.getElementById('locNhom')?.value || '';
  const ds = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng' && (!nh || t.nhom === nh) && (!q || khongDau(t.ten + ' ' + t.maTaiSan).includes(q)));
  if (!ds.length) return trong('Không có thiết bị phù hợp.');
  return cacNhom().filter(n => ds.some(t => t.nhom === n)).map(n => `<h3 class="nhomTb">${e(n)}</h3><div class="tb">${ds.filter(t => t.nhom === n).map(t => {
    const r = coTheMuon(t), g = gio[t.ma] || 0;
    return `<div class="${r ? '' : 'het'}"><div>${e(t.ten)}<div class="mo">${t.maTaiSan ? e(t.maTaiSan) + ' · ' : ''}${r ? 'Còn ' + r : 'Hết trong giờ này'}</div></div>
      <span class="buoc"><button type="button" data-viec="bot" data-ma="${t.ma}" aria-label="Bớt ${e(t.ten)}" ${g ? '' : 'disabled'}>−</button><b class="so">${g}</b><button type="button" data-viec="them" data-ma="${t.ma}" aria-label="Thêm ${e(t.ten)}" ${g < r ? '' : 'disabled'}>+</button></span></div>`;
  }).join('')}</div>`).join('');
}
const soChon = () => Object.values(gio).reduce((a, b) => a + b, 0), chuGio = () => 'Đã chọn ' + soChon() + ' thiết bị. Xem phiếu';
function veGio() {
  const c = D.cauHinh, ma = Object.keys(gio), tong = ma.reduce((s, m) => s + gio[m], 0), ly = [];
  if (tong > c.toiDaMon) ly.push(`mượn hơn ${c.toiDaMon} thiết bị`);
  if (khoang.han - khoang.nhan > c.toiDaNgay * NGAY) ly.push(`mượn quá ${c.toiDaNgay} ngày`);
  if (c.duyetQuaDem && ngDu(khoang.nhan) !== ngDu(khoang.han)) ly.push('mượn qua đêm');
  return (ma.length ? `<ul style="margin:0 0 12px;padding-left:18px">${ma.map(m => `<li>${e(D.thietBi.find(t => t.ma === m)?.ten)}${gio[m] > 1 ? ' × ' + gio[m] : ''}</li>`).join('')}</ul>` : trong('Chưa chọn thiết bị.')) +
    (tong ? `<p class="mo" style="margin-bottom:12px">${ly.length ? 'Phiếu này cần quản lý duyệt vì ' + ly.join(', ') + '.' : 'Phiếu đúng quy định, được duyệt ngay khi gửi.'}</p>` : '');
}
async function taiRanh() {
  const k = khoang;
  if (!(k.han > k.nhan)) return;
  try {
    const kq = await goi('conTrong', k);
    if (k !== khoang) return;
    ranh = kq.ranh;
    Object.keys(gio).forEach(m => { gio[m] = Math.min(gio[m], ranh[m] || 0); if (!gio[m]) delete gio[m]; });
    capNhatMuon();
  } catch (err) { thongBao(err.message, true); }
}
function capNhatMuon() { const a = document.getElementById('dsTb'), b = document.getElementById('gioHang'); if (a) a.innerHTML = veTb(); if (b) b.innerHTML = veGio(); const t = document.getElementById('thanhGio'); if (t) { t.hidden = !soChon(); t.textContent = chuGio(); } }

/* ---------- lịch Studio ---------- */
const H0 = 7, H1 = 22, CAO = 40;
function veLich() {
  const nay = Date.now();
  let h = '<div class="th"></div>', cot = `<div class="gioCot" style="height:${(H1 - H0) * CAO}px">${Array.from({ length: H1 - H0 - 1 }, (_, i) => `<span style="top:${(i + 1) * CAO}px">${H0 + i + 1}h</span>`).join('')}</div>`;
  for (let i = 0; i < 7; i++) {
    const d = +cong(tuan, i), a = d + H0 * GIO, b = d + H1 * GIO;
    h += `<div class="th ${homNay(d) ? 'nay' : ''}">${THU[new Date(d).getDay()]}<b>${ngF(d)}</b></div>`;
    const su = [...(lich || []), ...(chonPhong ? [{ ...chonPhong, chon: 1, ten: 'Giờ bạn chọn' }] : [])].filter(s => s.muon < b && s.tra > a);
    cot += `<div class="ngay ${d + NGAY < nay ? 'qua' : ''}" data-ngay="${d}">${su.map(s => {
      const t = Math.max(s.muon, a), z = Math.min(s.tra, b);
      return `<div class="su ${s.chon ? 'chon' : s.cuaToi ? 'cua' : ''}" style="top:${(t - a) / GIO * CAO}px;height:${Math.max(18, (z - t) / GIO * CAO - 2)}px" title="${e(s.ten)}">${gioF(s.muon)}–${gioF(s.tra)}<br>${e(s.ten)}</div>`;
    }).join('')}</div>`;
  }
  return `<div class="cuon"><div class="lich">${h}${cot}</div></div>`;
}
async function taiLich() {
  const t = tuan;
  try { const kq = await goi('lichPhong', { tu: +t, den: +cong(t, 7) }); if (t !== tuan) return; lich = kq.lich; const o = document.getElementById('oLich'); if (o) o.innerHTML = veLich(); }
  catch (err) { thongBao(err.message, true); }
}
const khoiLich = () => { if (!lich) taiLich(); return `<section class="khoi"><div class="dau" style="margin-bottom:10px"><h2>Tuần ${ngF(tuan)} – ${ngF(cong(tuan, 6))}</h2><div class="hang">
  <button class="nut phu nho" type="button" data-viec="tuan" data-ma="-7">Tuần trước</button><button class="nut phu nho" type="button" data-viec="tuan" data-ma="0">Tuần này</button><button class="nut phu nho" type="button" data-viec="tuan" data-ma="7">Tuần sau</button></div></div><div id="oLich">${veLich()}</div></section>`; };
TRANG['muon-studio'] = () => {
  const c = chonPhong || {};
  return dau('Mượn Studio CS4', 'Bấm vào giờ trống trên lịch để giữ chỗ.') +
    `<div class="muon">${khoiLich()}<form class="khoi gio" id="formPhong"><h2>Đăng ký phòng</h2>
      <label class="o">Giờ nhận phòng<input type="datetime-local" name="muon" id="oMuon" value="${c.muon ? oGio(c.muon) : ''}" required></label>
      <label class="o">Giờ trả phòng<input type="datetime-local" name="tra" id="oTra" value="${c.tra ? oGio(c.tra) : ''}" required></label>
      <label class="o">Nội dung sử dụng<textarea name="lyDo" minlength="15" maxlength="1000" required placeholder="Ví dụ: quay bài tập môn Kỹ thuật quay phim, nhóm 5 người"></textarea></label>
      <label class="tich"><input type="checkbox" name="camKet" required><span>Tôi đã đọc và cam kết thực hiện <a href="../#noi-quy" target="_blank">nội quy phòng Studio</a>, chụp hình phòng khi nhận và khi trả.</span></label>
      <button class="nut" style="width:100%">Đăng ký phòng</button></form></div>`;
};
function capNhatChon() {
  const a = document.getElementById('oMuon'), b = document.getElementById('oTra'), m = +new Date(a.value), t = +new Date(b.value);
  chonPhong = m && t && t > m ? { muon: m, tra: t } : null;
  document.getElementById('oLich').innerHTML = veLich();
}

/* ---------- trang quản lý ---------- */
const sapTheo = k => (a, b) => a[k] - b[k];
function viecCho() {
  const p = gom(D.quanLy.phieu), pg = D.quanLy.phong;
  return { cho: p.filter(x => x.trangThai === 'Chờ duyệt').sort(sapTheo('nhan')), giao: p.filter(x => x.trangThai === 'Đã duyệt').sort(sapTheo('nhan')),
    muon: p.filter(x => x.trangThai === 'Đang mượn').sort(sapTheo('han')), tre: p.filter(quaHan).sort(sapTheo('han')), giaHan: p.filter(x => x.giaHan),
    phongNay: pg.filter(x => (x.trangThai === 'Đã đăng ký' && x.muon < +cong(new Date().setHours(0, 0, 0, 0), 1) && x.tra > new Date().setHours(0, 0, 0, 0)) || x.trangThai === 'Đang sử dụng').sort(sapTheo('muon')),
    suCo: D.quanLy.suCo.filter(s => s.trangThai !== 'Đã xử lý') };
}
TRANG['tong-quan'] = () => {
  const v = viecCho(), han = v.muon.filter(p => homNay(p.han) && !quaHan(p)), giaoNay = v.giao.filter(p => p.nhan < +cong(new Date().setHours(0, 0, 0, 0), 1));
  const o = (n, s, l, x) => `<a href="${l}" class="${x && n ? 'xau' : ''}"><b>${n}</b><span>${s}</span></a>`;
  return dau('Tổng quan', `Hôm nay, ${THU[new Date().getDay()]} ${ngDu(Date.now())}`, '<button class="nut" data-viec="lapPhieu">Lập phiếu tại quầy</button><button class="nut phu" data-viec="taiLai">Tải lại</button>') +
    `<div class="soLieu">${o(v.cho.length, 'phiếu chờ duyệt', '#phieu/cho')}${o(v.tre.length, 'phiếu quá hạn', '#phieu/tre', 1)}${o(giaoNay.length, 'phiếu cần giao hôm nay', '#phieu/giao')}${o(han.length, 'phiếu đến hạn hôm nay', '#phieu/muon')}${o(v.phongNay.length, 'lượt Studio hôm nay', '#phong')}${o(v.suCo.length, 'sự cố đang mở', '#su-co')}</div>
    <div class="hai"><section class="khoi"><h2>Thiết bị cần xử lý</h2>${danhSach([...new Set([...v.tre, ...v.cho, ...v.giaHan, ...giaoNay, ...han])], p => dongPhieu(p, 1), 'Không có phiếu nào cần xử lý.')}</section>
    <section class="khoi"><h2>Studio hôm nay</h2>${danhSach(v.phongNay, p => dongPhong(p, 1), 'Hôm nay không có lượt mượn phòng.')}</section></div>`;
};
const tab = (ds, dang, viec) => `<div class="tab" role="tablist">${ds.map(([k, t, n]) => `<button role="tab" aria-selected="${k === dang}" data-viec="${viec}" data-ma="${k}">${t}${n === undefined ? '' : ' (' + n + ')'}</button>`).join('')}</div>`;
TRANG['phieu'] = () => {
  const v = viecCho();
  return dau('Phiếu thiết bị', '', '<button class="nut" data-viec="lapPhieu">Lập phiếu tại quầy</button>') +
    `<section class="khoi">${tab([['cho', 'Chờ duyệt', v.cho.length], ['giao', 'Chờ giao', v.giao.length], ['muon', 'Đang mượn', v.muon.length], ['tre', 'Quá hạn', v.tre.length], ['lichSu', 'Lịch sử']], tabPhieu, 'tabPhieu')}
    ${tabPhieu === 'lichSu' ? khoiLichSu('thietBi') : danhSach(v[tabPhieu], p => dongPhieu(p, 1), 'Không có phiếu nào.')}</section>`;
};
TRANG['phong'] = () => {
  const v = viecCho(), toi = D.quanLy.phong.filter(p => p.trangThai === 'Đã đăng ký' && !v.phongNay.includes(p) && p.muon > Date.now()).sort(sapTheo('muon'));
  return dau('Phòng Studio CS4', 'Giao phòng, nhận lại và theo dõi lịch dùng.', '<button class="nut" data-viec="lapPhong">Đăng ký phòng hộ</button>') +
    `<section class="khoi">${tab([['nay', 'Hôm nay', v.phongNay.length], ['toi', 'Sắp tới', toi.length], ['lichSu', 'Lịch sử']], tabPhong, 'tabPhong')}
    ${tabPhong === 'lichSu' ? khoiLichSu('phong') : danhSach(tabPhong === 'nay' ? v.phongNay : toi, p => dongPhong(p, 1), 'Không có lượt mượn phòng.')}</section>` + khoiLich();
};
function khoiLichSu(loai) {
  if (!lsLuu || lsLuu.loai !== loai) lsLuu = { loai, tu: +cong(new Date().setHours(0, 0, 0, 0), -30), den: +cong(new Date().setHours(0, 0, 0, 0), 60), ds: null };
  if (!lsLuu.ds) taiLichSu();
  return `<div class="loc"><input type="search" id="timLs" placeholder="Tìm tên, mã, thiết bị" aria-label="Tìm trong lịch sử"><input type="date" id="lsTu" aria-label="Từ ngày" value="${oNgay(lsLuu.tu)}"><input type="date" id="lsDen" aria-label="Đến ngày" value="${oNgay(lsLuu.den - 1)}">
    <button class="nut phu" type="button" data-viec="xuatLs">Xuất CSV</button></div><div id="oLs">${veLs()}</div>`;
}
async function taiLichSu() { const l = lsLuu; try { l.ds = (await goi('lichSu', { loai: l.loai, tu: l.tu, den: l.den })).ds; if (l === lsLuu) { const o = document.getElementById('oLs'); if (o) o.innerHTML = veLs(); } } catch (err) { thongBao(err.message, true); } }
function locLs() { const q = khongDau(document.getElementById('timLs')?.value || ''); return lsLuu.ds.filter(p => !q || khongDau([p.phieu, p.ma, p.tenTb, p.hoTen, p.maSo, p.email, p.lyDo, p.mucDich].join(' ')).includes(q)); }
function veLs() {
  if (!lsLuu.ds) return trong('Đang tải lịch sử…');
  const ds = locLs();
  if (!ds.length) return trong('Không có lượt nào trong khoảng này.');
  const anh = p => p.anhTra ? p.anhTra.split(',').map((a, i) => `<button class="nut phu nho" data-viec="xemAnh" data-ma="${e(a)}">Ảnh ${i + 1}</button>`).join(' ') : '';
  return `<p class="mo">${ds.length} dòng${ds.length > 300 ? ', hiện 300 dòng đầu. Xuất CSV để xem đủ.' : ''}</p><div class="cuon"><table><thead><tr><th>Mã</th><th>${lsLuu.loai === 'phong' ? 'Thời gian' : 'Thiết bị'}</th><th>Người mượn</th><th>${lsLuu.loai === 'phong' ? 'Nội dung' : 'Mượn – trả'}</th><th>Trạng thái</th><th>Khi trả</th></tr></thead><tbody>` +
    ds.slice(0, 300).map(p => lsLuu.loai === 'phong'
      ? `<tr><td class="so">${e(p.ma)}</td><td class="so">${doan(p.muon, p.tra)}</td><td>${e(p.hoTen)}<div class="mo">${e(p.maSo)} · ${e(p.donVi)}</div></td><td>${e(p.lyDo)}</td><td>${nhanPhong(p)}</td><td>${e(p.tinhTrangTra)}<div class="mo">${e(p.ghiChuTra)}</div>${anh(p)}</td></tr>`
      : `<tr><td class="so">${e(p.phieu)}</td><td>${e(p.tenTb)}${p.soLuong > 1 ? ' × ' + p.soLuong : ''}</td><td>${e(p.hoTen)}<div class="mo">${e(p.maSo)}</div></td><td class="so">${luc(p.lucGiao || p.nhan)}<div class="mo">${p.lucTra ? 'Trả ' + luc(p.lucTra) : 'Hạn ' + luc(p.han)}</div></td><td>${nhanPhieu(p)}</td><td>${e(p.tinhTrangTra)}<div class="mo">${e(p.ghiChuTra)}</div>${anh(p)}</td></tr>`).join('') + '</tbody></table></div>';
}
function csv(ten, dong) {
  const o = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + dong.map(r => r.map(o).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = ten + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const tg = t => t ? ngDu(t) + ' ' + gioF(t) : '';

TRANG['kho'] = () => {
  const s = k => D.thietBi.filter(t => t.trangThai !== 'Ngừng dùng').reduce((x, t) => x + t[k], 0);
  return dau('Kho thiết bị', `${D.thietBi.length} mục, ${s('soLuong')} cái. Đang cho mượn ${s('dangMuon')}, tạm ngưng ${s('ngung')}.`, D.toi.quanTri ? '<button class="nut" data-viec="suaTb" data-ma="">Thêm thiết bị</button><button class="nut phu" data-viec="themNhieu">Dán từ Excel</button>' : '') +
    `<section class="khoi"><div class="loc"><input type="search" id="timKho" placeholder="Tìm tên hoặc mã" aria-label="Tìm trong kho"><select id="nhomKho" aria-label="Nhóm"><option value="">Tất cả nhóm</option>${chon(cacNhom())}</select>
    <select id="ttKho" aria-label="Tình trạng"><option value="">Mọi tình trạng</option><option value="muon">Đang cho mượn</option><option value="ngung">Có máy tạm ngưng</option><option>Sẵn sàng</option><option>Cố định tại phòng</option><option>Ngừng dùng</option></select></div><div id="oKho">${veKho()}</div></section>`;
};
function veKho() {
  const g = i => document.getElementById(i)?.value || '', q = khongDau(g('timKho')), n = g('nhomKho'), tt = g('ttKho');
  const ds = D.thietBi.filter(t => (!q || khongDau(t.ten + ' ' + t.maTaiSan + ' ' + t.ma).includes(q)) && (!n || t.nhom === n) && (!tt || (tt === 'muon' ? t.dangMuon : tt === 'ngung' ? t.ngung : t.trangThai === tt)));
  if (!ds.length) return trong('Không có thiết bị phù hợp.');
  return `<div class="cuon"><table><thead><tr><th>Thiết bị</th><th>Nhóm</th><th class="p">Tổng</th><th class="p">Đang mượn</th><th class="p">Tạm ngưng</th><th class="p">Còn</th><th>Tình trạng</th><th></th></tr></thead><tbody>${ds.map(t =>
    `<tr><td>${e(t.ten)}<div class="mo">${e(t.ma)}${t.maTaiSan ? ' · ' + e(t.maTaiSan) : ''}${t.donVi ? ' · ' + e(t.donVi) : ''}</div></td><td>${e(t.nhom)}</td><td class="p">${t.soLuong}</td><td class="p">${t.dangMuon}</td><td class="p">${t.ngung}</td><td class="p">${Math.max(0, t.soLuong - t.ngung - t.dangMuon)}</td>
     <td>${nhan(t.trangThai, t.trangThai === 'Sẵn sàng' ? 'xanh' : '')}</td><td>${D.toi.quanTri ? nut('suaTb', t.ma, 'Sửa', 1) : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
TRANG['su-co'] = () => {
  const ds = D.quanLy.suCo.slice().sort((a, b) => (a.trangThai === 'Đã xử lý') - (b.trangThai === 'Đã xử lý') || b.lucBao - a.lucBao);
  return dau('Sự cố và bảo trì', 'Gồm sự cố đang mở và đã xử lý trong 30 ngày.', '<button class="nut" data-viec="baoSuCo">Báo sự cố</button>') + `<section class="khoi">${danhSach(ds, s =>
    `<li><div><div class="hang" style="justify-content:flex-start">${nhan(s.trangThai, { 'Mới': 'vang', 'Đang xử lý': 'lam', 'Đã xử lý': 'xanh' }[s.trangThai])}<span class="mo so">${e(s.ma)} · mức ${e(s.mucDo.toLowerCase())} · ${luc(s.lucBao)}</span></div><p class="chinh">${e(s.tenTb)}</p><p>${e(s.moTa)}</p>
    <p class="mo">${[s.phieu && 'Lượt ' + s.phieu, s.soLuong && 'Tạm ngưng ' + s.soLuong + ' cái', s.ketQua && 'Kết quả: ' + s.ketQua, s.chiPhi && 'Chi phí ' + s.chiPhi.toLocaleString('vi') + 'đ'].filter(Boolean).map(e).join(' · ')}</p></div><div class="hang">${s.trangThai === 'Đã xử lý' ? '' : nut('xuLySuCo', s.ma, 'Xử lý')}</div></li>`, 'Không có sự cố nào.')}</section>`;
};
TRANG['nguoi-dung'] = () => {
  if (!nguoi) goi('dsNguoiDung').then(k => { nguoi = k.ds; const o = document.getElementById('oNguoi'); if (o) o.innerHTML = veNguoi(); }).catch(err => thongBao(err.message, true));
  return dau('Người mượn', 'Người mượn tự có tên ở đây khi đăng nhập Google lần đầu.') + `<section class="khoi"><div class="loc"><input type="search" id="timNguoi" placeholder="Tìm tên, mã số, email" aria-label="Tìm người dùng"><select id="locNguoi" aria-label="Lọc"><option value="">Tất cả</option><option value="khoa">Đang bị khóa mượn</option><option>Sinh viên</option><option>Giảng viên</option><option>Nhân viên</option></select></div><div id="oNguoi">${veNguoi()}</div></section>`;
};
function veNguoi() {
  if (!nguoi) return trong('Đang tải danh sách…');
  const q = khongDau(document.getElementById('timNguoi')?.value || ''), l = document.getElementById('locNguoi')?.value || '';
  const ds = nguoi.filter(n => (!q || khongDau([n.hoTen, n.maSo, n.email, n.lop].join(' ')).includes(q)) && (!l || (l === 'khoa' ? n.khoa : n.loai === l)));
  if (!ds.length) return trong('Không có người dùng phù hợp.');
  return `<p class="mo">${ds.length} người</p><div class="cuon"><table><thead><tr><th>Người dùng</th><th>Liên hệ</th><th>Lớp / Đơn vị</th><th class="p">Lượt mượn</th><th></th></tr></thead><tbody>${ds.slice(0, 300).map(n =>
    `<tr><td>${e(n.hoTen)}<div class="mo">${e(n.maSo)} · ${e(n.loai)}</div></td><td>${e(n.email)}<div class="mo">${e(n.sdt)}</div></td><td>${e([n.lop, n.donVi].filter(Boolean).join(' · '))}</td><td class="p">${n.soLan}</td>
    <td>${n.khoa ? nhan('Đã khóa', 'do') + `<div class="mo">${e(n.lyDoKhoa)}</div>` : ''}${nut('khoaMuon', n.email, n.khoa ? 'Mở khóa' : 'Khóa mượn', 1)}</td></tr>`).join('')}</tbody></table></div>`;
}
let bcTu = null, bcDen = null;
TRANG['bao-cao'] = () => {
  if (!bcTu) { const d = new Date(); bcTu = +new Date(d.getFullYear(), d.getMonth() - 5, 1); bcDen = +new Date(d.getFullYear(), d.getMonth() + 1, 1); }
  if (!bcLuu) goi('baoCao', { tu: bcTu, den: bcDen }).then(k => { bcLuu = k; const o = document.getElementById('oBc'); if (o) o.innerHTML = veBc(); }).catch(err => thongBao(err.message, true));
  return dau('Báo cáo', '', `<label>Từ <input type="date" id="bcTu" value="${oNgay(bcTu)}" style="display:inline-block;width:auto"></label><label>đến <input type="date" id="bcDen" value="${oNgay(bcDen - 1)}" style="display:inline-block;width:auto"></label><button class="nut phu" data-viec="xuatBc">Xuất CSV</button>`) + `<div id="oBc">${veBc()}</div>`;
};
const cotNgang = (ds, khong) => { if (!ds.length) return trong(khong || 'Chưa có dữ liệu.'); const m = Math.max(...ds.map(x => x[1])); return `<div class="cot">${ds.map(([k, n]) => `<span>${e(k)}</span><i style="width:${n / m * 100}%"></i><b>${n}</b>`).join('')}</div>`; };
const thangDs = o => Object.keys(o).sort().map(k => ['Tháng ' + Number(k.slice(5)) + '/' + k.slice(0, 4), o[k]]);
function veBc() {
  if (!bcLuu) return trong('Đang tính báo cáo…');
  const t = bcLuu.thietBi, g = t.tong, p = bcLuu.phong, s = bcLuu.suCo, o = (n, c) => `<div><b>${n}</b><span>${c}</span></div>`, k = (h, n) => `<section class="khoi"><h2>${h}</h2>${n}</section>`;
  return `<h2 style="margin:4px 0 10px">Thiết bị</h2><div class="soLieu">${o(g.phieu, 'phiếu đã giao')}${o(g.cai, 'thiết bị cho mượn')}${o(g.daTra ? Math.round(g.dungHan / g.daTra * 100) + '%' : '—', 'trả đúng hạn')}${o(g.quaHan, 'món đang quá hạn')}${o(s.tong, 'sự cố')}${o(s.chiPhi.toLocaleString('vi') + 'đ', 'chi phí sửa chữa')}</div>
    <div class="hai">${k('Lượt mượn theo tháng', cotNgang(thangDs(t.thang)))}${k('Thiết bị mượn nhiều', cotNgang(t.topThietBi))}${k('Người mượn nhiều', cotNgang(t.topNguoi))}${k('Mục đích mượn', cotNgang(t.mucDich))}</div>
    <h2 style="margin:26px 0 10px">Studio CS4</h2><div class="soLieu">${o(p.luot, 'lượt mượn phòng')}${o(p.gio, 'giờ sử dụng')}${o(p.huy, 'lượt hủy hoặc bị từ chối')}${o(p.diem ?? '—', 'điểm hài lòng (trên 5)')}</div>
    <div class="hai">${k('Lượt phòng theo tháng', cotNgang(thangDs(p.thang)))}${k('Theo đơn vị', cotNgang(p.donVi))}</div>`;
}
TRANG['cau-hinh'] = () => dau('Cấu hình', 'Quy định mượn và thông báo. Các mục này cũng nằm trong trang Cấu hình của Google Sheet.') +
  `<form class="khoi" id="formCh" style="max-width:720px">${D.cauHinhDayDu.map(c => `<label class="o">${e(c.nhan)}${c.khoa === 'mucDich' ? `<textarea name="${c.khoa}">${e(c.giaTri)}</textarea>` : `<input name="${c.khoa}" value="${e(c.giaTri)}" ${c.khoa === 'clientId' ? 'disabled' : ''}>`}</label>`).join('')}<button class="nut">Lưu cấu hình</button></form>`;

let phanNd = 'Mượn Studio';
const PHAN_ND = ['Mượn Studio', 'Mượn thiết bị', 'Nội quy Studio', 'Giảng viên phụ trách'];
TRANG['noi-dung'] = () => {
  const hd = phanNd === 'Hỏi đáp', ds = D.noiDungGoc.filter(x => x.phan === phanNd).sort((a, b) => a.thuTu - b.thuTu), an = x => /^k/i.test(x.hien) ? nhan('Đang ẩn') : '';
  return dau('Nội dung', 'Sửa ở đây, mọi trang và email đổi theo. Đổi nội quy thì tăng Phiên bản trong Cấu hình.', hd ? '<button class="nut" data-viec="suaHoiDap" data-ma="">Thêm câu hỏi</button>' : '<button class="nut" data-viec="suaNd" data-ma="">Thêm mục</button>') +
    tab([...PHAN_ND, 'Hỏi đáp'].map(p => [p, p]), phanNd, 'tabNd') + `<section class="khoi">${hd
      ? danhSach(D.hoiDap, h => `<li><div>${an(h)}<p class="chinh">${e(h.cauHoi)}</p><p class="mo">${e(h.traLoi)}</p></div><div class="hang">${nut('suaHoiDap', h.ma, 'Sửa', 1)}</div></li>`, 'Chưa có câu hỏi nào.')
      : danhSach(ds, d => `<li><div>${an(d)}<p class="chinh">${e(d.tieuDe)} ${d.nhan ? nhan(d.nhan, 'vang') : ''}</p><p class="mo" style="white-space:pre-line">${e(d.cacY.split('\n').map(y => y.split('||')[0].trim()).join('\n'))}</p></div><div class="hang">${nut('suaNd', d.ma, 'Sửa', 1)}</div></li>`, 'Chưa có mục nào.')}</section>`;
};
TRANG['huong-dan'] = () => dau('Hướng dẫn và nội quy') + (D.toi.daDoc ? '<p class="mo" style="margin-bottom:16px">Bạn đã xác nhận đọc nội quy Studio phiên bản ' + e(D.noiDung.so.phienBan) + '.</p>'
  : `<section class="khoi xn"><div><h2>Xác nhận đã đọc nội quy Studio</h2><p class="mo">Chỉ một lần, trước buổi đầu dùng phòng. Bản đầy đủ gửi về email.</p></div>${nut('xacNhanDoc', '', 'Tôi đã đọc và cam kết thực hiện')}</section>`) + '<div id="oNd"></div>';
let locGy = 'Mới';
const MAU_GY = { 'Mới': 'vang', 'Cần sửa': 'lam', 'Đã sửa': 'xanh' };
TRANG['gop-y'] = () => {
  const ds = D.gopY.filter(g => g.trangThai === locGy).sort((a, b) => b.luc - a.luc), dem = t => D.gopY.filter(g => g.trangThai === t).length;
  return dau('Góp ý của người dùng', 'Duyệt từng góp ý. Khi muốn sửa một lượt, gom các góp ý “Cần sửa” vào thư mục dự án rồi yêu cầu sửa.', '<button class="nut" data-viec="xuatGopY">Gom góp ý cần sửa</button>') +
    `<div class="tab" role="tablist">${['Mới', 'Cần sửa', 'Không sửa', 'Đã sửa'].map(t => `<button role="tab" aria-selected="${t === locGy}" data-viec="tabGy" data-ma="${t}">${t} (${dem(t)})</button>`).join('')}</div>
    <section class="khoi">${danhSach(ds, g => `<li><div><div class="hang" style="justify-content:flex-start">${nhan(g.trangThai, MAU_GY[g.trangThai])}<span class="mo so">${e(g.ma)} · ${luc(g.luc)}</span></div><p class="chinh">${e(g.phan)}</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${e(g.noiDung)}</p><p class="mo">${[g.hoTen + (g.email !== g.hoTen ? ' (' + g.email + ')' : ''), g.noi, g.ghiChu && 'Ghi chú: ' + g.ghiChu].filter(Boolean).map(e).join(' · ')}</p></div>
      <div class="hang">${locGy === 'Cần sửa' ? nut('gyDaSua', g.ma, 'Đã sửa xong') : locGy !== 'Đã sửa' ? nut('gyCanSua', g.ma, 'Cần sửa') : ''}${locGy === 'Mới' || locGy === 'Cần sửa' ? nut('gyKhong', g.ma, 'Không sửa', 1) : ''}</div></li>`, 'Không có góp ý nào ở mục này.')}</section>`;
};
const duyetGy = (ma, trangThai, tieu, nhanNut) => moHop(tieu + ' ' + ma, `<p style="margin-bottom:12px">${e(D.gopY.find(g => g.ma === ma).noiDung)}</p><label class="o">Ghi chú <small>(không bắt buộc)</small><textarea name="ghiChu" maxlength="500">${e(D.gopY.find(g => g.ma === ma).ghiChu)}</textarea></label>`, nhanNut, (f, n) => lam(n, 'duyetGopY', { ma, trangThai, ghiChu: f.ghiChu }, 'Đã chuyển ' + ma + ' sang “' + trangThai + '”.'));
const PHAN_GY = ['Lượt của tôi', 'Mượn thiết bị', 'Mượn Studio', 'Hướng dẫn', 'Trợ lý', 'Email thông báo', 'Trang giới thiệu', 'Trang quản lý', 'Khác'];
function moGopY() {
  const dang = document.querySelector('.muc[aria-current]')?.firstChild.textContent || '', phan = ADMIN ? 'Trang quản lý' : dang;
  moHop('Góp ý cho trang', `<label class="o">Phần muốn góp ý<select name="phan">${chon(PHAN_GY, phan)}</select></label><label class="o">Nội dung<textarea name="noiDung" required minlength="5" maxlength="1500" placeholder="Chỗ nào khó dùng, bị lỗi hoặc cần thêm?"></textarea></label><p class="mo">Góp ý được lưu kèm tên bạn, thời gian và loại thiết bị đang dùng.</p>`, 'Gửi góp ý',
    (f, n) => lam(n, 'gopY', { ...f, noi: (ADMIN ? 'admin' : 'muon') + ' › ' + dang + ' · ' + (innerWidth < 768 ? 'điện thoại' : 'máy tính') + ' ' + innerWidth + '×' + innerHeight }, k => 'Đã ghi nhận góp ý ' + k.ma + '. Cảm ơn bạn.'));
}
let taiKhoan = null;
TRANG['tai-khoan'] = () => {
  if (!taiKhoan) goi('dsTaiKhoan').then(k => { taiKhoan = k.ds; const o = document.getElementById('oTk'); if (o) o.innerHTML = veTk(); }).catch(err => thongBao(err.message, true));
  return dau('Tài khoản quản lý', 'Quản trị làm được mọi việc. Trực kho duyệt, giao, nhận lại, xử lý sự cố và xem báo cáo.', '<button class="nut" data-viec="suaTk" data-ma="">Thêm tài khoản</button>') + `<section class="khoi" id="oTk">${veTk()}</section>`;
};
const veTk = () => !taiKhoan ? trong('Đang tải…') : `<ul class="ds">${taiKhoan.map(t => `<li><div><p class="chinh">${e(t.hoTen)} <span class="mo">${e(t.ten)}</span></p><p class="mo">${e(t.quyen)}${t.vao ? ' · vào lần cuối ' + luc(t.vao) : ' · chưa đăng nhập'}${t.khoa ? ' · đang khóa' : ''}${t.phaiDoi ? ' · chưa đổi mật khẩu ban đầu' : ''}</p></div><div class="hang">${nut('suaTk', t.ten, 'Sửa', 1)}</div></li>`).join('')}</ul>`;

/* ---------- khung trang, điều hướng ---------- */
const HINH = { hoi: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>', gop: '<path d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 17h-8l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 4zm3 4v1.8h10V8zm0 3.6v1.8h6.5v-1.8z"/>' };
const ZALO = () => { const l = (D && D.noiDung || NoiDung.goc()).so.lienHe, sdt = (l.match(/0[\d .]{8,}/) || ['0971367503'])[0].replace(/\D/g, ''); return `<a class="zalo" href="https://zalo.me/${sdt}" target="_blank" rel="noopener" title="Liên hệ Zalo ${e(l)}" aria-label="Liên hệ Zalo ${e(l)}"><b aria-hidden="true">Zalo</b><span>Liên hệ quản lý</span></a>`; };
const NOI = () => `<div class="noi"><button class="moNoi" data-viec="hoTro" aria-expanded="false">Hỗ trợ</button><button data-viec="gopY" title="Góp ý cho trang" aria-label="Góp ý cho trang"><svg viewBox="0 0 24 24" aria-hidden="true">${HINH.gop}</svg><span>Góp ý</span></button>${ADMIN ? '' : ZALO()}<button class="chinhNoi" data-viec="troLy" title="Hỏi trợ lý" aria-label="Hỏi trợ lý"><svg viewBox="0 0 24 24" aria-hidden="true">${HINH.hoi}</svg><span>Hỏi trợ lý</span></button></div>`;
const MUC_ADMIN = [['tong-quan', 'Tổng quan'], ['phieu', 'Phiếu thiết bị'], ['phong', 'Phòng Studio'], ['kho', 'Kho thiết bị'], ['su-co', 'Sự cố'], ['nguoi-dung', 'Người mượn'], ['bao-cao', 'Báo cáo']];
const MUC_QT = [['gop-y', 'Góp ý'], ['noi-dung', 'Nội dung'], ['tai-khoan', 'Tài khoản'], ['cau-hinh', 'Cấu hình']];
const MUC_MUON = [['cua-toi', 'Lượt của tôi'], ['muon-thiet-bi', 'Mượn thiết bị'], ['muon-studio', 'Mượn Studio'], ['huong-dan', 'Hướng dẫn']];
function ve() {
  if (!D) return veVao();
  if (D.toi.phaiDoi) return veDoiMk();
  if (!D.toi.duHoSo) return veHoSo();
  const muc = ADMIN ? (D.toi.quanTri ? [...MUC_ADMIN, ...MUC_QT] : MUC_ADMIN) : MUC_MUON;
  let [r, con] = location.hash.slice(1).split('/'), moGop = r === 'gop-y' && !ADMIN;
  if (moGop) history.replaceState(null, '', '#' + muc[0][0]);   // link góp ý từ trang giới thiệu
  if (!muc.some(m => m[0] === r)) r = muc[0][0];
  if (r === 'phieu' && con) { tabPhieu = con; history.replaceState(null, '', '#phieu'); }
  const v = ADMIN ? viecCho() : null, dem = v ? { 'gop-y': (D.gopY || []).filter(g => g.trangThai === 'Mới').length, phieu: v.cho.length + v.tre.length, phong: v.phongNay.length, 'su-co': v.suCo.length } : {};
  const m = ([k, t]) => `<a class="muc" href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${t}${dem[k] ? `<span class="dem">${dem[k]}</span>` : ''}</a>`;
  const cuon = document.querySelector('.ben')?.scrollLeft || 0;
  app.innerHTML = ADMIN
    ? `<div class="khung"><nav class="ben" aria-label="Mục quản lý"><a class="ten" href="#tong-quan"><img src="../assets/logo-phim-truong-trang.png" alt="Phim Trường Lạc Hồng"></a>${MUC_ADMIN.map(m).join('')}${D.toi.quanTri ? '<div class="nhom">Thiết lập</div>' + MUC_QT.map(m).join('') : ''}
      <div class="toi"><b>${e(D.toi.hoTen)}</b><span>${e(D.toi.quyen)}<br></span><button data-viec="doiMk">Đổi mật khẩu</button><button data-viec="dangXuat">Đăng xuất</button></div></nav><main>${TRANG[r]()}</main></div>`
    : `<header class="tren"><a href="../" aria-label="Trang giới thiệu Studio"><img src="../assets/logo-phim-truong.png" alt="Phim Trường Lạc Hồng"></a><nav class="ngang" aria-label="Mục chính">${MUC_MUON.map(m).join('')}</nav><div class="toi"><button data-viec="hoSo">${e(D.toi.hoTen)}</button><button data-viec="dangXuat">Đăng xuất</button></div></header><main class="giua">${TRANG[r]()}</main>`;
  const oNd = document.getElementById('oNd'); if (oNd) { if (con === 'noi-quy') { NoiDung.chon('Nội quy Studio'); history.replaceState(null, '', '#huong-dan'); } NoiDung.ve(oNd, D.noiDung); }
  app.insertAdjacentHTML('beforeend', NOI());
  if (moGop) { moGop = false; moGopY(); }
  if (ADMIN) document.querySelector('.ben').scrollLeft = cuon;
}
window.addEventListener('hashchange', () => { if (D) { ve(); window.scrollTo(0, 0); } });

// Sinh viên: mã, lớp, khoa. Giảng viên, nhân viên: đơn vị, mã nếu có.
const oTheoLoai = (loai, u) => loai === 'Sinh viên'
  ? `<div class="o2"><label class="o">Mã sinh viên<input name="maSo" value="${e(u.maSo)}" required maxlength="20"></label><label class="o">Lớp<input name="lop" value="${e(u.lop)}" required maxlength="40"></label></div>
  <label class="o">Khoa<input name="donVi" value="${e(u.donVi)}" required maxlength="80"></label>`
  : `<label class="o">Khoa / Đơn vị<input name="donVi" value="${e(u.donVi)}" required maxlength="80"></label>
  <label class="o">Mã ${loai === 'Nhân viên' ? 'nhân viên' : 'giảng viên'} <small>(không có thì để trống)</small><input name="maSo" value="${e(u.maSo)}" maxlength="20"></label>`;
const oHoSo = u => `<div class="o2"><label class="o">Bạn là<select name="loai">${chon(['Sinh viên', 'Giảng viên', 'Nhân viên'], u.loai)}</select></label><label class="o">Số điện thoại<input name="sdt" type="tel" value="${e(u.sdt)}" required autocomplete="tel"></label></div>
  <label class="o">Họ và tên<input name="hoTen" value="${e(u.hoTen)}" required maxlength="80" autocomplete="name"></label>
  <div id="oTheoLoai">${oTheoLoai(u.loai || 'Sinh viên', u)}</div>`;
function veHoSo() {
  app.innerHTML = `<div class="vao" style="padding-top:8vh"><h1>Bổ sung hồ sơ</h1><p>Chỉ cần ghi một lần. Thông tin này dùng để đối chiếu khi giao thiết bị và phòng.</p><form id="formHoSo">${oHoSo(D.toi)}<button class="nut">Lưu và tiếp tục</button> <button class="nut phu" type="button" data-viec="dangXuat">Đăng xuất</button></form></div>`;
}
function veVao() {
  const logo = '<img src="../assets/logo-phim-truong.png" alt="Phim Trường Lạc Hồng">';
  if (ADMIN) {
    app.innerHTML = `<div class="vao">${logo}<h1>Trang quản lý</h1><p>Quản lý thiết bị và Studio CS4, dành cho quản trị và trực kho.</p>
      <form id="formVao"><label class="o">Tên đăng nhập<input name="ten" required autocomplete="username" autocapitalize="none"></label><label class="o">Mật khẩu<span class="mk"><input name="matKhau" type="password" required autocomplete="current-password"><button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">Hiện</button></span></label><button class="nut" style="width:100%">Đăng nhập</button></form>
      <p style="margin-top:22px"><a href="../muon/">Sang trang mượn thiết bị và Studio</a></p></div>`;
    return;
  }
  const san = CH.clientId || window.THU;
  app.innerHTML = `<div class="vao">${logo}<h1>Mượn thiết bị và Studio CS4</h1>
    <p>${san ? 'Đăng nhập bằng tài khoản Google để mượn, theo dõi hạn trả và xem lịch phòng.' : 'Trang đang được cài đặt, chưa mở đăng nhập. Trong lúc chờ, đăng ký phòng bằng biểu mẫu; cần mượn thiết bị thì nhắn Zalo cho quản lý.'}</p>
    ${san ? '<div id="nutGoogle"></div>' : '<div class="hang"><a class="nut" href="https://docs.google.com/forms/d/e/1FAIpQLSd_K6QKq8PW7napNNeCpgOs9NyGvSUvjiO4_RS1k7Qlh1S6SQ/viewform">Đăng ký phòng Studio</a></div>'}
    <p style="margin-top:26px"><a href="../">Về trang giới thiệu Studio</a> · <a href="../rieng-tu/">Quyền riêng tư</a></p></div>`;
  app.insertAdjacentHTML('beforeend', `<div class="noi">${ZALO()}</div>`);
  if (CH.clientId && !window.THU) nutGoogle();
}
const oMk = '<label class="o">Mật khẩu hiện tại<span class="mk"><input type="password" name="cu" required autocomplete="current-password"><button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">Hiện</button></span></label><label class="o">Mật khẩu mới <small>(ít nhất 8 ký tự)</small><span class="mk"><input type="password" name="moi" required minlength="8" autocomplete="new-password"><button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">Hiện</button></span></label><label class="o">Nhập lại mật khẩu mới<span class="mk"><input type="password" name="lai" required minlength="8" autocomplete="new-password"><button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">Hiện</button></span></label>';
function veDoiMk() {
  app.innerHTML = `<div class="vao"><img src="../assets/logo-phim-truong.png" alt="Phim Trường Lạc Hồng"><h1>Đặt mật khẩu mới</h1><p>Mật khẩu ban đầu ai cũng đoán được, vì vậy cần đổi trước khi vào trang quản lý.</p><form id="formDoiMk">${oMk}<button class="nut">Lưu mật khẩu mới</button> <button class="nut phu" type="button" data-viec="dangXuat">Đăng xuất</button></form></div>`;
}
const doiMk = (f, n) => f.moi !== f.lai ? (hop.open ? hop.querySelector('.loiO').textContent = 'Hai lần nhập mật khẩu mới chưa giống nhau.' : thongBao('Hai lần nhập mật khẩu mới chưa giống nhau.', true)) : lam(n, 'doiMatKhau', { cu: f.cu, moi: f.moi }, 'Đã đổi mật khẩu.');
function nutGoogle() {
  const dung = () => {
    google.accounts.id.initialize({ client_id: CH.clientId, callback: r => vaoBang(r.credential) });
    const o = document.getElementById('nutGoogle');
    if (o) google.accounts.id.renderButton(o, { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'vi', width: 280 });
  };
  if (window.google?.accounts) return dung();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = dung;
  s.onerror = () => thongBao('Không tải được đăng nhập Google. Kiểm tra mạng rồi tải lại trang.', true);
  document.head.append(s);
}
async function vaoQL(v, n) {
  n.disabled = true;
  try { await goi('dangNhapQL', v); nguoi = taiKhoan = null; ve(); } catch (err) { n.disabled = false; thongBao(err.message, true); }
}
async function vaoBang(idToken) {
  app.innerHTML = '<p class="cho">Đang đăng nhập…</p>';
  try { await goi('dangNhap', { idToken }); nguoi = null; ve(); } catch (err) { veVao(); thongBao(err.message, true); }
}

/* ---------- thao tác ---------- */
const layPhieu = ma => gom([...(D.quanLy?.phieu || []), ...D.cuaToi.phieu.filter(p => !(D.quanLy?.phieu || []).some(q => q.id === p.id))]).find(p => p.phieu === ma && ['Chờ duyệt', 'Đã duyệt', 'Đang mượn'].includes(p.trangThai));
const layPhong = ma => [...(D.quanLy?.phong || []), ...D.cuaToi.phong].find(p => p.ma === ma);
const lyDoO = (t, bb) => `<label class="o">${t}<textarea name="lyDo" ${bb ? 'required' : ''} maxlength="200"></textarea></label>`;
async function taiNguoi() { if (!nguoi) try { nguoi = (await goi('dsNguoiDung')).ds; } catch (err) { thongBao(err.message, true); } return nguoi; }
const oNguoi = () => `<label class="o">Email người mượn<input type="email" name="choEmail" list="dsNg" required></label><datalist id="dsNg">${nguoi.map(n => `<option value="${e(n.email)}">${e(n.hoTen)} ${e(n.maSo)}</option>`).join('')}</datalist>
  <div id="nguoiMoi" hidden><p class="mo">Người này chưa có đủ hồ sơ, ghi thêm:</p><div class="o2"><label class="o">Họ và tên<input name="hoTen"></label><label class="o">Mã SV/NV<input name="maSo"></label><label class="o">Số điện thoại<input name="sdt" type="tel"></label></div></div>`;
const docDan = s => s.split(/\r?\n/).map(d => d.split('\t').map(x => x.trim())).filter(d => d[0] && !/^(tên|ten)( thiết bị)?$/i.test(d[0])).map(d => ({ ten: d[0], nhom: d[1], soLuong: d[2], maTaiSan: d[3], donVi: d[4], viTri: d[5], ghiChu: d[6] }));

/* ---------- trợ lý ---------- */
const noiChuyen = []; let dangHoi = false;
function moTroLy() {
  moHop('Hỏi trợ lý', `<div id="oChat" class="chat" aria-live="polite">${veChat()}</div><label class="o" style="margin:12px 0 0">Câu hỏi của bạn<input name="hoi" maxlength="600" autocomplete="off" required></label><p class="mo" style="margin-top:6px">Trợ lý có thể sai, việc quan trọng hãy hỏi lại quản lý. Không nhập mật khẩu hoặc thông tin riêng.</p>`, 'Gửi câu hỏi', (f, n, form) => { form.reset(); hoiTroLy(f.hoi); });
  hop.querySelector('[name=hoi]').focus();
}
const veChat = () => noiChuyen.length ? noiChuyen.map(t => `<div class="${t.v}">${e(t.t)}</div>`).join('') + (dangHoi ? '<div class="tl mo">Đang trả lời…</div>' : '')
  : `<p class="mo">Chọn một câu hoặc tự nhập câu hỏi.</p>${D.noiDung.hoiDap.slice(0, 6).map(h => `<button type="button" class="goiY" data-viec="goiY">${e(h.cauHoi)}</button>`).join('')}`;
async function hoiTroLy(hoi) {
  if (dangHoi) return;
  const san = D.noiDung.hoiDap.find(h => h.cauHoi === hoi), truoc = noiChuyen.slice(-6), ve2 = () => { const o = document.getElementById('oChat'); if (o) { o.innerHTML = veChat(); o.scrollTop = o.scrollHeight; } };
  noiChuyen.push({ v: 'hoi', t: hoi });
  if (san) { noiChuyen.push({ v: 'tl', t: san.traLoi }); return ve2(); }   // câu có sẵn: trả lời ngay, không gọi máy chủ
  dangHoi = true; ve2();
  try { noiChuyen.push({ v: 'tl', t: (await goi('hoiAi', { hoi, truoc })).traLoi }); } catch (err) { noiChuyen.push({ v: 'tl', t: err.message }); }
  dangHoi = false; ve2();
}
const VIEC = {
  hienMk(_, b) { const o = b.previousElementSibling, an = o.type === 'text'; o.type = an ? 'password' : 'text'; b.textContent = an ? 'Hiện' : 'Ẩn'; b.setAttribute('aria-label', (an ? 'Hiện' : 'Ẩn') + ' mật khẩu'); o.focus(); },
  dongHop: () => hop.close(),
  dangXuat, taiLai: (_, n) => lam(n, 'taiLai', {}, 'Đã tải dữ liệu mới.'),
  xemPhieu: () => document.getElementById('formMuon').scrollIntoView({ behavior: 'smooth' }),
  hoTro: (_, n) => n.setAttribute('aria-expanded', n.parentNode.classList.toggle('mo')),
  them: ma => { gio[ma] = (gio[ma] || 0) + 1; capNhatMuon(); },
  bot: ma => { if (--gio[ma] < 1) delete gio[ma]; capNhatMuon(); },
  tuan: n => { tuan = Number(n) ? cong(tuan, Number(n)) : dauTuan(new Date()); lich = null; veGiuForm(); },
  tabPhieu: k => { tabPhieu = k; ve(); }, tabPhong: k => { tabPhong = k; ve(); },
  hoSo: () => moHop('Hồ sơ của tôi', `<p class="mo" style="margin-bottom:12px">${e(D.toi.email)}</p>` + oHoSo(D.toi), 'Lưu hồ sơ', (f, n) => lam(n, 'luuHoSo', f, 'Đã lưu hồ sơ.')),
  duyet: (ma, n) => lam(n, 'duyet', { phieu: ma, dongY: true }, 'Đã duyệt phiếu ' + ma + '.'),
  tuChoi: ma => moHop('Từ chối phiếu ' + ma, lyDoO('Lý do từ chối', 1), 'Từ chối phiếu', (f, n) => lam(n, 'duyet', { phieu: ma, dongY: false, lyDo: f.lyDo }, 'Đã từ chối phiếu ' + ma + '.')),
  huyPhieu: ma => { const cua = layPhieu(ma)?.email === D.toi.email; moHop('Hủy phiếu ' + ma, `<p style="margin-bottom:12px">${tenMon(layPhieu(ma))}</p>` + lyDoO('Lý do hủy', !cua), 'Hủy phiếu', (f, n) => lam(n, 'huyPhieu', { phieu: ma, lyDo: f.lyDo }, 'Đã hủy phiếu ' + ma + '.')); },
  giao: ma => { const p = layPhieu(ma); moHop('Giao máy, phiếu ' + ma, `<p><b>${tenMon(p)}</b></p><p style="margin:6px 0 14px">${e(p.hoTen)} (${e(p.maSo)}) · ${e(p.sdt)}<br>Hạn trả ${luc(p.han)}</p><label class="o">Tình trạng khi giao <small>(phụ kiện kèm theo, vết trầy có sẵn)</small><textarea name="ghiChu" maxlength="300"></textarea></label>`, 'Xác nhận đã giao', (f, n) => lam(n, 'giao', { phieu: ma, ghiChu: f.ghiChu }, 'Đã giao máy, phiếu ' + ma + '.')); },
  nhanLai: ma => {
    const p = layPhieu(ma);
    moHop('Nhận lại, phiếu ' + ma, `<p>${e(p.hoTen)} (${e(p.maSo)}) · hạn ${luc(p.han)}</p>${p.ghiChuGiao ? `<p class="mo">Khi giao: ${e(p.ghiChuGiao)}</p>` : ''}
      ${p.mon.map(m => `<div class="dong"><label class="tich" style="margin:0 0 6px"><input type="checkbox" name="co_${m.id}" checked><b>${e(m.tenTb)}${m.soLuong > 1 ? ' × ' + m.soLuong : ''}</b></label><div class="o2"><select name="tt_${m.id}" aria-label="Tình trạng">${chon(['Tốt', 'Có lỗi', 'Hỏng', 'Mất'], 'Tốt')}</select><input name="gc_${m.id}" placeholder="Ghi chú" aria-label="Ghi chú" maxlength="300"></div></div>`).join('')}<div class="dong">${oAnh}</div><p class="mo">Bỏ chọn món chưa trả. Món hỏng hoặc mất được ghi vào Sự cố và tạm ngưng cho mượn.</p>`, 'Xác nhận đã nhận', async (f, n, form) => {
      try {
        const mon = p.mon.filter(m => f['co_' + m.id]).map(m => ({ id: m.id, tinhTrang: f['tt_' + m.id], ghiChu: f['gc_' + m.id] }));
        lam(n, 'nhanLai', { phieu: ma, mon, anh: await docAnh(form, n) }, 'Đã nhận lại ' + mon.length + ' món, phiếu ' + ma + '.');
      } catch (err) { hop.querySelector('.loiO').textContent = err.message; }
    });
  },
  nhac: (ma, n) => lam(n, 'nhacTra', { phieu: ma }, 'Đã gửi email nhắc trả.'),
  xinGiaHan: ma => { const p = layPhieu(ma); moHop('Xin gia hạn, phiếu ' + ma, `<label class="o">Hạn trả mới<input type="datetime-local" name="den" value="${oGio(+cong(p.han, 1))}" required></label><p class="mo">Hạn hiện tại ${luc(p.han)}. Hạn cũ vẫn áp dụng cho đến khi quản lý đồng ý.</p>`, 'Gửi yêu cầu', (f, n) => lam(n, 'xinGiaHan', { phieu: ma, den: +new Date(f.den) }, 'Đã gửi yêu cầu gia hạn.')); },
  giaHanQL: ma => { const p = layPhieu(ma); moHop('Gia hạn phiếu ' + ma, `<p><b>${tenMon(p)}</b><br>${e(p.hoTen)}</p><p style="margin:10px 0 14px">Từ ${luc(p.han)} đến <b>${luc(p.giaHan)}</b></p><label class="o">Quyết định<select name="y"><option value="1">Đồng ý gia hạn</option><option value="">Không đồng ý</option></select></label>`, 'Lưu quyết định', (f, n) => lam(n, 'duyetGiaHan', { phieu: ma, dongY: !!f.y }, f.y ? 'Đã gia hạn.' : 'Đã báo không gia hạn.')); },
  giaoPhong: ma => { const p = layPhong(ma); moHop('Giao phòng, lượt ' + ma, `<p style="margin-bottom:12px"><b>${e(p.hoTen)}</b> (${e(p.maSo)}) · ${e(p.sdt)}<br>${doan(p.muon, p.tra)}</p><label class="o">Tình trạng phòng khi giao<textarea name="ghiChu" maxlength="300"></textarea></label>`, 'Xác nhận đã giao phòng', (f, n) => lam(n, 'giaoPhong', { ma, ghiChu: f.ghiChu }, 'Đã giao phòng.')); },
  nhanPhong: ma => { const p = layPhong(ma); moHop('Nhận lại phòng, lượt ' + ma, `<p style="margin-bottom:12px"><b>${e(p.hoTen)}</b> · ${doan(p.muon, p.tra)}</p>${p.ghiChuNhan ? `<p class="mo">Khi giao: ${e(p.ghiChuNhan)}</p>` : ''}<label class="o">Tình trạng phòng<select name="tinhTrang">${chon(['Tốt', 'Có lỗi', 'Hỏng'], 'Tốt')}</select></label><label class="o">Ghi chú<textarea name="ghiChu" maxlength="300"></textarea></label>${oAnh}`, 'Xác nhận đã nhận phòng', async (f, n, form) => {
    try { lam(n, 'nhanPhong', { ma, tinhTrang: f.tinhTrang, ghiChu: f.ghiChu, anh: await docAnh(form, n) }, 'Đã nhận lại phòng.'); } catch (err) { hop.querySelector('.loiO').textContent = err.message; } }); },
  huyPhong: ma => { const cua = layPhong(ma)?.email === D.toi.email; moHop('Hủy lượt mượn phòng ' + ma, `<p style="margin-bottom:12px">${doan(layPhong(ma).muon, layPhong(ma).tra)}</p>` + lyDoO('Lý do hủy', !cua), 'Hủy lượt mượn', (f, n) => lam(n, 'huyPhong', { ma, lyDo: f.lyDo }, 'Đã hủy lượt ' + ma + '.')); },
  baoSuCo: () => moHop('Báo sự cố', `<label class="o">Đối tượng<select name="maTb"><option value="">Phòng Studio CS4</option>${D.thietBi.map(t => `<option value="${t.ma}">${e(t.ten)}${t.maTaiSan ? ' ' + e(t.maTaiSan) : ''}</option>`).join('')}</select></label><label class="o">Mức độ<select name="mucDo">${chon(['Thấp', 'Vừa', 'Cao'], 'Vừa')}</select></label><label class="o">Mô tả<textarea name="moTa" required minlength="5" maxlength="800"></textarea></label>`, 'Gửi báo cáo', (f, n) => lam(n, 'baoSuCo', f, 'Đã gửi báo sự cố.')),
  xuLySuCo: ma => { const s = D.quanLy.suCo.find(x => x.ma === ma); moHop('Xử lý sự cố ' + ma, `<p style="margin-bottom:12px"><b>${e(s.tenTb)}</b><br>${e(s.moTa)}</p><label class="o">Trạng thái<select name="trangThai">${chon(['Đang xử lý', 'Đã xử lý'], 'Đang xử lý')}</select></label><label class="o">Kết quả xử lý<textarea name="ketQua" maxlength="500">${e(s.ketQua)}</textarea></label><label class="o">Chi phí (đồng)<input type="number" min="0" step="1000" name="chiPhi" value="${s.chiPhi || ''}"></label>${s.soLuong ? `<label class="tich"><input type="checkbox" name="veKho" checked><span>Khi xử lý xong, đưa ${s.soLuong} cái trở lại kho. Bỏ chọn nếu mất hoặc không sửa được, số lượng sẽ bị trừ.</span></label>` : ''}`, 'Lưu', (f, n) => lam(n, 'xuLySuCo', { ...f, ma, veKho: !!f.veKho }, 'Đã lưu sự cố ' + ma + '.')); },
  suaTb: ma => { const t = D.thietBi.find(x => x.ma === ma) || { soLuong: 1, ngung: 0, trangThai: 'Sẵn sàng', viTri: 'F401' }; moHop(ma ? 'Sửa thiết bị ' + ma : 'Thêm thiết bị', `<label class="o">Tên thiết bị<input name="ten" value="${e(t.ten)}" required maxlength="150"></label><div class="o2"><label class="o">Nhóm<input name="nhom" list="dsNhom" value="${e(t.nhom)}" required></label><label class="o">Tình trạng<select name="trangThai">${chon(['Sẵn sàng', 'Cố định tại phòng', 'Ngừng dùng'], t.trangThai)}</select></label>
    <label class="o">Số lượng<input type="number" min="0" name="soLuong" value="${t.soLuong}" required></label><label class="o">Tạm ngưng (hỏng, mất)<input type="number" min="0" name="ngung" value="${t.ngung}"></label><label class="o">Mã tài sản / Serial<input name="maTaiSan" value="${e(t.maTaiSan)}"></label><label class="o">Đơn vị sở hữu<input name="donVi" value="${e(t.donVi)}"></label><label class="o">Vị trí<input name="viTri" value="${e(t.viTri)}"></label><label class="o">Link ảnh<input type="url" name="anh" value="${e(t.anh)}"></label></div>
    <label class="o">Ghi chú<textarea name="ghiChu" maxlength="300">${e(t.ghiChu)}</textarea></label><datalist id="dsNhom">${cacNhom().map(n => `<option value="${e(n)}">`).join('')}</datalist>`, 'Lưu thiết bị', (f, n) => lam(n, 'luuThietBi', { tb: { ...f, ma } }, 'Đã lưu ' + f.ten + '.')); },
  khoaMuon: (email, n) => { const u = nguoi.find(x => x.email === email), xong = k => { nguoi = k.ds; return u.khoa ? 'Đã mở khóa.' : 'Đã khóa mượn.'; };
    if (u.khoa) return lam(n, 'khoaMuon', { email, khoa: false }, xong);
    moHop('Khóa mượn: ' + u.hoTen, lyDoO('Lý do', 1), 'Khóa mượn', (f, b) => lam(b, 'khoaMuon', { email, khoa: true, lyDo: f.lyDo }, xong)); },
  xemAnh: async id => { moHop('Ảnh khi trả', '<div id="oAnh">Đang tải ảnh…</div>'); try { const k = await goi('layAnh', { id }); document.getElementById('oAnh').innerHTML = `<img alt="Ảnh khi trả" src="data:image/jpeg;base64,${k.anh}">`; } catch (err) { document.getElementById('oAnh').textContent = err.message; } },
  xuatLs: () => { if (!lsLuu?.ds) return; const ph = lsLuu.loai === 'phong'; csv(ph ? 'lich-su-studio' : 'lich-su-thiet-bi', ph
    ? [['Mã lượt', 'Họ tên', 'Mã SV/NV', 'Email', 'SĐT', 'Đơn vị', 'Nhận phòng', 'Trả phòng', 'Nội dung', 'Trạng thái', 'Tình trạng trả', 'Ghi chú'], ...locLs().map(p => [p.ma, p.hoTen, p.maSo, p.email, p.sdt, p.donVi, tg(p.muon), tg(p.tra), p.lyDo, p.trangThai, p.tinhTrangTra, p.ghiChuTra])]
    : [['Mã phiếu', 'Thiết bị', 'Số lượng', 'Họ tên', 'Mã SV/NV', 'Email', 'SĐT', 'Lớp / Đơn vị', 'Nhận', 'Hạn trả', 'Lúc trả', 'Mục đích', 'Nội dung', 'Trạng thái', 'Tình trạng trả', 'Ghi chú'], ...locLs().map(p => [p.phieu, p.tenTb, p.soLuong, p.hoTen, p.maSo, p.email, p.sdt, p.donVi, tg(p.lucGiao || p.nhan), tg(p.han), tg(p.lucTra), p.mucDich, p.noiDung, p.trangThai, p.tinhTrangTra, p.ghiChuTra])]); },
  xuatBc: () => { if (!bcLuu) return; const t = bcLuu.thietBi, p = bcLuu.phong, k = (h, ds) => [[h, 'Số lượng'], ...ds, []]; csv('bao-cao-' + oNgay(bcTu) + '-' + oNgay(bcDen - 1), [['Phiếu đã giao', t.tong.phieu], ['Thiết bị cho mượn', t.tong.cai], ['Món đã trả', t.tong.daTra], ['Trả đúng hạn', t.tong.dungHan], ['Đang quá hạn', t.tong.quaHan], ['Lượt Studio', p.luot], ['Giờ dùng Studio', p.gio], ['Sự cố', bcLuu.suCo.tong], ['Chi phí sửa chữa', bcLuu.suCo.chiPhi], [], ...k('Lượt thiết bị theo tháng', thangDs(t.thang)), ...k('Thiết bị', t.topThietBi), ...k('Người mượn thiết bị', t.topNguoi), ...k('Mục đích', t.mucDich), ...k('Lượt Studio theo tháng', thangDs(p.thang)), ...k('Đơn vị dùng Studio', p.donVi)]); },
  troLy: moTroLy,
  gopY: moGopY,
  tabNd: t => { phanNd = t; ve(); },
  xacNhanDoc: (_, n) => lam(n, 'xacNhanDoc', {}, 'Đã xác nhận. Bản nội quy được gửi về email của bạn.'),
  suaNd: ma => { const d = D.noiDungGoc.find(x => x.ma === ma) || { phan: phanNd, hien: 'Có' }; moHop(ma ? 'Sửa mục nội dung' : 'Thêm mục nội dung', `<label class="o">Tiêu đề<input name="tieuDe" value="${e(d.tieuDe)}" required maxlength="120"></label><label class="o">Các ý <small>(mỗi dòng một ý, viết: câu ngắn || nguyên văn)</small><textarea name="cacY" required style="min-height:200px">${e(d.cacY)}</textarea></label>
    <p class="mo" style="margin-bottom:12px">Các cụm như {toiDaMon}, {toiDaNgay}, {gioMo}, {gioDong}, {noiNhanTra}, {lienHe} tự lấy giá trị trong Cấu hình.</p>
    <div class="o2"><label class="o">Phần<select name="phan">${chon(PHAN_ND, d.phan)}</select></label><label class="o">Thứ tự<input name="thuTu" type="number" value="${e(d.thuTu)}"></label><label class="o">Nhãn nhấn mạnh<input name="nhan" value="${e(d.nhan)}" maxlength="30"></label><label class="o">Hiện trên trang<select name="hien">${chon(['Có', 'Không'], d.hien || 'Có')}</select></label></div>`, 'Lưu nội dung', (f, n) => lam(n, 'luuNoiDung', { ...f, ma }, 'Đã lưu nội dung.')); },
  tabGy: t => { locGy = t; ve(); },
  gyCanSua: ma => duyetGy(ma, 'Cần sửa', 'Duyệt sửa góp ý', 'Đưa vào danh sách cần sửa'),
  gyKhong: ma => duyetGy(ma, 'Không sửa', 'Không sửa góp ý', 'Xác nhận không sửa'),
  gyDaSua: ma => duyetGy(ma, 'Đã sửa', 'Hoàn tất góp ý', 'Đánh dấu đã sửa'),
  xuatGopY: (_, n) => lam(n, 'xuatGopY', {}, k => k.so ? 'Đã gom ' + k.so + ' góp ý vào du-lieu/gop-y/can-sua.md.' : 'Chưa có góp ý nào ở mục Cần sửa.'),
  goiY: (_, n) => hoiTroLy(n.textContent),
  doiMk: () => moHop('Đổi mật khẩu', oMk, 'Đổi mật khẩu', doiMk),
  suaHoiDap: ma => { const h = D.hoiDap.find(x => x.ma === ma) || { hien: 'Có' }; moHop(ma ? 'Sửa câu hỏi' : 'Thêm câu hỏi', `<label class="o">Câu hỏi<input name="cauHoi" value="${e(h.cauHoi)}" required maxlength="300"></label><label class="o">Trả lời<textarea name="traLoi" required maxlength="2000" style="min-height:150px">${e(h.traLoi)}</textarea></label><label class="o">Hiện trên trang<select name="hien">${chon(['Có', 'Không'], h.hien || 'Có')}</select></label>`, 'Lưu câu hỏi', (f, n) => lam(n, 'luuHoiDap', { ...f, ma }, 'Đã lưu câu hỏi.')); },
  suaTk: ten => { const t = (taiKhoan || []).find(x => x.ten === ten) || {}; moHop(ten ? 'Sửa tài khoản ' + ten : 'Thêm tài khoản', `${ten ? '' : '<label class="o">Tên đăng nhập<input name="ten" required pattern="[a-z0-9._\\-]{3,40}" autocapitalize="none" autocomplete="off"></label>'}<label class="o">Họ và tên<input name="hoTen" value="${e(t.hoTen)}" required></label><label class="o">Quyền<select name="quyen">${chon(['Trực kho', 'Quản trị'], t.quyen)}</select></label>
    <label class="o">${ten ? 'Đặt lại mật khẩu <small>(để trống nếu giữ nguyên)</small>' : 'Mật khẩu ban đầu <small>(ít nhất 8 ký tự, người dùng sẽ đổi khi vào lần đầu)</small>'}<span class="mk"><input name="matKhau" type="password" minlength="8" ${ten ? '' : 'required'} autocomplete="new-password"><button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">Hiện</button></span></label>${ten ? `<label class="tich"><input type="checkbox" name="khoa" ${t.khoa ? 'checked' : ''}><span>Khóa tài khoản này</span></label>` : ''}`, 'Lưu tài khoản', (f, n) => lam(n, 'luuTaiKhoan', { ...f, ten: ten || f.ten, moi: !ten, khoa: !!f.khoa }, k => { taiKhoan = k.ds; return 'Đã lưu tài khoản.'; })); },
  themNhieu: () => moHop('Thêm nhiều thiết bị', `<p class="mo" style="margin-bottom:10px">Trong Excel hoặc Google Sheet, chép các cột theo thứ tự: Tên, Nhóm, Số lượng, Mã tài sản, Đơn vị sở hữu, Vị trí, Ghi chú. Chỉ cột Tên là bắt buộc. Dán vào ô dưới đây.</p><label class="o">Danh sách thiết bị<textarea name="bang" required style="min-height:170px;white-space:pre;overflow:auto" id="oDan"></textarea></label><div id="xemDan"></div>`, 'Thêm vào kho', (f, n) => lam(n, 'luuNhieuTb', { ds: docDan(f.bang) }, k => 'Đã thêm ' + k.so + ' thiết bị.')),
  lapPhong: async () => {
    if (!await taiNguoi()) return;
    moHop('Đăng ký phòng hộ', `${oNguoi()}<div class="o2"><label class="o">Giờ nhận phòng<input type="datetime-local" name="muon" required></label><label class="o">Giờ trả phòng<input type="datetime-local" name="tra" required></label></div><label class="o">Nội dung sử dụng<textarea name="lyDo" required minlength="15" maxlength="1000"></textarea></label><label class="tich"><input type="checkbox" name="camKet" required><span>Người mượn đã được phổ biến nội quy phòng Studio.</span></label>`, 'Đăng ký phòng', (f, n) => lam(n, 'muonPhong', { ...f, muon: +new Date(f.muon), tra: +new Date(f.tra), camKet: !!f.camKet }, k => { nguoi = null; return 'Đã giữ phòng, mã ' + k.ma + '.'; }));
  },
  lapPhieu: async () => {
    if (!await taiNguoi()) return;
    const k = khoangMacDinh(), tb = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng');
    const dong = `<div class="hang" style="margin-bottom:8px;flex-wrap:nowrap" data-dong><select aria-label="Thiết bị" style="margin:0"><option value="">Chọn thiết bị</option>${tb.map(t => `<option value="${t.ma}" ${t.ranh ? '' : 'disabled'}>${e(t.ten)}${t.maTaiSan ? ' ' + e(t.maTaiSan) : ''} (còn ${t.ranh})</option>`).join('')}</select><input type="number" min="1" value="1" aria-label="Số lượng" style="margin:0;width:76px;flex:none"></div>`;
    moHop('Lập phiếu tại quầy', `${oNguoi()}
      <b style="font-size:14px">Thiết bị</b><div id="dsDong" style="margin-top:6px">${dong}</div><button class="nut phu nho" type="button" data-viec="themDong" style="margin-bottom:14px">Thêm dòng</button>
      <label class="tich"><input type="checkbox" name="giaoNgay" checked><span>Giao máy ngay bây giờ</span></label><div class="o2"><label class="o" id="oNhanQuay" hidden>Giờ nhận<input type="datetime-local" name="nhan" value="${oGio(k.nhan)}"></label><label class="o">Hạn trả<input type="datetime-local" name="han" value="${oGio(k.han)}" required></label></div>
      <label class="o">Mục đích<select name="mucDich" required><option value="">Chọn mục đích</option>${chon(D.cauHinh.mucDich)}</select></label><label class="o">Nội dung sử dụng<input name="noiDung"></label><label class="o">Tình trạng khi giao<input name="ghiChuGiao"></label>`, 'Lập phiếu', (f, n, form) =>
      lam(n, 'taoPhieu', { ...f, giaoNgay: !!f.giaoNgay, nhan: +new Date(f.nhan), han: +new Date(f.han), mon: [...form.querySelectorAll('[data-dong]')].map(d => ({ ma: d.children[0].value, soLuong: d.children[1].value })).filter(m => m.ma) }, kq => { nguoi = null; return 'Đã lập phiếu ' + kq.phieu + '.'; }));
  },
  themDong: () => { const o = document.getElementById('dsDong'), d = o.firstElementChild.cloneNode(true); d.children[0].value = ''; d.children[1].value = 1; o.append(d); }
};
/** Vẽ lại nhưng giữ chữ đang gõ trong phiếu đăng ký phòng. */
function veGiuForm() { const f = document.getElementById('formPhong'), v = f && Object.fromEntries(new FormData(f)); ve(); const g = document.getElementById('formPhong'); if (v && g) { g.lyDo.value = v.lyDo; g.camKet.checked = !!v.camKet; g.muon.value = v.muon; g.tra.value = v.tra; } }

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-viec]');
  if (b) { ev.preventDefault(); return VIEC[b.dataset.viec](b.dataset.ma, b); }
  const ng = ev.target.closest('.ngay');
  if (ng && !ev.target.closest('.su') && document.getElementById('formPhong')) {
    const h = H0 + Math.floor((ev.clientY - ng.getBoundingClientRect().top) / CAO), m = Number(ng.dataset.ngay) + h * GIO;
    if (m < Date.now()) return thongBao('Giờ này đã qua.', true);
    const ke = (lich || []).filter(s => s.muon > m).sort(sapTheo('muon'))[0], t = Math.min(m + 2 * GIO, ke ? ke.muon : Infinity, Number(ng.dataset.ngay) + H1 * GIO);
    document.getElementById('oMuon').value = oGio(m); document.getElementById('oTra').value = oGio(t); capNhatChon();
  }
});
document.addEventListener('submit', ev => {
  const f = ev.target; if (hop.contains(f)) return;
  ev.preventDefault();
  const v = Object.fromEntries(new FormData(f)), n = ev.submitter || f.querySelector('button:not([type=button])');
  if (f.id === 'formVao') vaoQL(v, n);
  if (f.id === 'formDoiMk') doiMk(v, n);
  if (f.id === 'formHoSo') lam(n, 'luuHoSo', v, 'Đã lưu hồ sơ.');
  if (f.id === 'formCh') lam(n, 'luuCauHinh', { gt: v }, 'Đã lưu cấu hình.');
  if (f.id === 'formMuon') {
    const mon = Object.keys(gio).map(ma => ({ ma, soLuong: gio[ma] }));
    if (!mon.length) return thongBao('Chưa chọn thiết bị nào.', true);
    lam(n, 'taoPhieu', { ...v, nhan: +new Date(v.nhan), han: +new Date(v.han), mon }, k => { Object.keys(gio).forEach(m => delete gio[m]); khoang = null; history.replaceState(null, '', '#cua-toi'); return k.trangThai === 'Chờ duyệt' ? 'Đã gửi phiếu ' + k.phieu + ', chờ quản lý duyệt.' : 'Phiếu ' + k.phieu + ' đã được duyệt.'; });
  }
  if (f.id === 'formPhong') lam(n, 'muonPhong', { muon: +new Date(v.muon), tra: +new Date(v.tra), lyDo: v.lyDo, camKet: !!v.camKet }, k => { chonPhong = null; history.replaceState(null, '', '#cua-toi'); return 'Đã giữ phòng, mã ' + k.ma + '.'; });
});
document.addEventListener('input', ev => {
  const i = ev.target.id, o = (id, f) => { document.getElementById(id).innerHTML = f(); };
  if (i === 'tim' || i === 'locNhom') o('dsTb', veTb);
  if (['timKho', 'nhomKho', 'ttKho'].includes(i)) o('oKho', veKho);
  if (i === 'timNguoi' || i === 'locNguoi') o('oNguoi', veNguoi);
  if (i === 'oDan') { const d = docDan(ev.target.value); document.getElementById('xemDan').innerHTML = d.length ? `<p class="mo">Đọc được ${d.length} thiết bị: ${d.slice(0, 5).map(x => e(x.ten) + ' × ' + (parseInt(x.soLuong) || 1)).join(', ')}${d.length > 5 ? '…' : ''}</p>` : ''; }
  if (i === 'timLs' && lsLuu.ds) o('oLs', veLs);
});
document.addEventListener('change', ev => {
  const t = ev.target, i = t.id;
  if (i === 'oNhan' || i === 'oHan') {
    const a = +new Date(document.getElementById('oNhan').value), b = +new Date(document.getElementById('oHan').value);
    if (!(b > a)) return thongBao('Hạn trả phải sau giờ nhận.', true);
    khoang = { nhan: a, han: b }; taiRanh();
  }
  if (t.name === 'loai' && document.getElementById('oTheoLoai')) document.getElementById('oTheoLoai').innerHTML = oTheoLoai(t.value, Object.fromEntries(new FormData(t.form)));
  if (i === 'oMuon' || i === 'oTra') capNhatChon();
  if (i === 'lsTu' || i === 'lsDen') { const a = +new Date(document.getElementById('lsTu').value + 'T00:00'), b = +cong(document.getElementById('lsDen').value + 'T00:00', 1); if (a < b) { lsLuu = { ...lsLuu, tu: a, den: b, ds: null }; document.getElementById('oLs').innerHTML = veLs(); taiLichSu(); } }
  if (i === 'bcTu' || i === 'bcDen') { const a = +new Date(document.getElementById('bcTu').value + 'T00:00'), b = +cong(document.getElementById('bcDen').value + 'T00:00', 1); if (a < b) { bcTu = a; bcDen = b; bcLuu = null; ve(); } }
  if (t.name === 'choEmail') document.getElementById('nguoiMoi').hidden = !t.value || nguoi.some(n => n.email.toLowerCase() === t.value.trim().toLowerCase() && n.hoTen && n.maSo && n.sdt);
  if (t.name === 'giaoNgay') document.getElementById('oNhanQuay').hidden = t.checked;
});

/* ---------- khởi động ---------- */
async function batDau() {
  // Chạy thử trên máy: http://localhost:8765/muon/?thu hoặc /admin/?thu – dùng mã Apps Script thật với dịch vụ Google giả lập (kiem-thu/)
  if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('thu')) {
    await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = '../kiem-thu/gia-lap.js'; s.onload = ok; s.onerror = loi; document.head.append(s); });
    await window.THU.sanSang; window.THU.vao = vaoBang; if (!ADMIN) window.THU.veNut(); return veVao();
  }
  phien = kho.get();
  if (!phien || !ADMIN && !CH.clientId) return veVao();
  try { await goi('taiLai'); ve(); } catch (err) { if (phien) app.innerHTML = `<p class="cho">${e(err.message)}<br><br><button class="nut" onclick="location.reload()">Tải lại</button></p>`; else thongBao(err.message, true); }
}
batDau();
})();
