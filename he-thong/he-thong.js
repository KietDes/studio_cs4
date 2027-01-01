/* Dùng chung cho trang mượn (muon/) và trang quản lý (admin/), phân biệt bằng data-trang ở thẻ <html>. Dữ liệu nằm ở Google Sheet, gọi qua Apps Script (apps-script/HeThong.gs). */
(() => {
'use strict';
const CH = window.CAU_HINH, app = document.getElementById('app'), hop = document.getElementById('hop'), bao = document.getElementById('bao');
const ADMIN = document.documentElement.dataset.trang === 'admin';
const GIO = 36e5, NGAY = 864e5;
{ const den = new URLSearchParams(location.search).get('den'); if (/^[\w\/-]+$/.test(den || '')) history.replaceState(null, '', location.pathname + '#' + den); }   // từ Zalo sang Safari vẫn vào đúng mục đang xem
let phien = null, D = null;                          // phiên đăng nhập, dữ liệu mới nhất từ máy chủ
const gio = {}; let khoang = null, nhomChon = '';     // giỏ mượn, giờ nhận và hạn trả, nhóm đang lọc
let tuan = dauTuan(new Date()), lich = null, lichTu = 0, lichDen = 0, ngayXem = 0, chonPhong = null;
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
const dauNgay = t => new Date(t).setHours(0, 0, 0, 0);
const conLai = ms => { const p = Math.max(1, Math.round(Math.abs(ms) / 6e4)); return p < 60 ? p + ' phút' : p < 1440 ? Math.round(p / 60) + ' giờ' : Math.round(p / 1440) + ' ngày'; };
function dauTuan(d) { d = new Date(d); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
const cong = (d, n) => { d = new Date(d); d.setDate(d.getDate() + n); return d; };
const homNay = t => ngDu(t) === ngDu(Date.now());
const khongDau = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const chon = (ds, gt) => ds.map(x => `<option${x === gt ? ' selected' : ''}>${e(x)}</option>`).join('');
const nhan = (s, m) => `<span class="nhan ${m || ''}">${e(s)}</span>`;
const trong = s => `<p class="trong">${e(s)}</p>`;
const VE = {
  nha: '<path d="M3.5 11 12 4l8.5 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>', may: '<path d="M3 8.500h3.500L8.5 5.500h7l2 3H21V19H3z"/><circle cx="12" cy="13.3" r="3.6"/>', lich: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.800V7M16 2.800V7M9.5 15l2 2 3.5-3.7"/>',
  sach: '<path d="M12 6.500C10 5 7 4.5 3.5 4.800V18.500C7 18.2 10 18.7 12 20.200c2-1.5 5-2 8.5-1.700V4.800C17 4.5 14 5 12 6.500zM12 6.500v13.5"/>', bang: '<path d="M4 4h7v8H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>', phieu: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8.500h6M9 12.500h6"/>',
  phong: '<path d="M4 3.500h16M6 3.500v9.500c0 5 3 7 9 7h5M18 3.500v9"/>', kho: '<path d="M4 8l8-4.500L20 8v8.500L12 21l-8-4.500zM4 8l8 4.500L20 8M12 12.500V21"/>', loi: '<path d="M12 3.5 21.5 20h-19zM12 10v4.500M12 17.300v.2"/>', nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.500c.8-5 14.2-5 15 0"/>',
  cot: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>', gop: '<path d="M4 5h16v11h-8l-4.5 3.500V16H4z"/>', but: '<path d="M4 20l1-4.500L16.5 4 20 7.5 8.5 19z"/>', khoa: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.5"/>', chinh: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  them: '<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="3"/>', duyet: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.800L16.2 9.4"/>', gio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.300l3.5 2"/>', tra: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.5 5.5 0 0 1 0 11H8"/>', giao: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.500a5.5 5.5 0 0 0 0 11H16"/>', xoa: '<path d="m6 6 12 12M18 6 6 18"/>', tim: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  den: '<path d="M8 4h8l3 8H5zM12 12v8M8 20.500h8"/>', chan: '<path d="M9 3.500h6v4H9zM12 7.500v5M12 12.5 6 21M12 12.5 18 21M12 12.500V21"/>', song: '<path d="M12 13v8M8.5 9.500a5 5 0 0 1 7 0M5.5 6.500a9.2 9.2 0 0 1 13 0"/><circle cx="12" cy="13" r="1.5"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3.5"/>', pin: '<rect x="4" y="7.5" width="14" height="9.5" rx="2"/><path d="M20.5 10.500v3.500M8 10.500v3.500M11.5 10.500v3.5"/>', dam: '<rect x="7" y="8" width="10" height="13" rx="2"/><path d="M9.5 8V2.500M10 11.500h4M10 14.500h4"/>', tui: '<path d="M4.5 8.500h15V20h-15zM9 8.500V6a3 3 0 0 1 6 0v2.500M4.5 13h15"/>',
  mat: '<path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>', matTat: '<path d="M3 10c2.300 3.200 5.300 4.800 9 4.800s6.700-1.600 9-4.800M5.800 13l-1.900 2.600M9.800 14.700 9 17.800M14.200 14.700l.8 3.100M18.200 13l1.900 2.600"/>'
};
const I = k => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VE[k]}</svg>`;
const MAT = `<button type="button" data-viec="hienMk" aria-label="Hiện mật khẩu">${I('matTat')}</button>`;   // mắt nhắm: đang giấu mật khẩu
/* Nhóm thiết bị: hình thay thế khi chưa có ảnh, và thứ tự hiện (máy ảnh trước) */
const NHOM = [[/may anh|ong kinh|gimbal|quay/, 'may'], [/den|anh sang/, 'den'], [/chan/, 'chan'], [/am thanh|mic|loa/, 'mic'], [/tin hieu|live/, 'song'], [/pin|the nho|sac/, 'pin'], [/dam/, 'dam']];
const thuNhom = n => { const i = NHOM.findIndex(x => x[0].test(khongDau(n))); return i < 0 ? 99 : i; };
const COANH = new Set((CH.anhNho || '').split(' '));
const anhNho = (a, rong) => { const m = /^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]{8})[\w-]+$/.exec(a); return !m ? a : COANH.has(m[1]) ? `../assets/thiet-bi/${m[1]}.webp` : `${a}=w${rong}-rw-l45`; };
const anhTb = (t, rong = 320) => `<span class="anh">${I((NHOM[thuNhom(t?.nhom || '')] || [0, 'tui'])[1])}${t?.anh ? `<img src="${e(anhNho(t.anh, rong))}" alt="" loading="lazy" decoding="async">` : ''}</span>`;
document.addEventListener('error', ev => { if (ev.target.matches?.('.anh img')) ev.target.remove(); }, true);   // ảnh hỏng: hiện lại hình nhóm

/* Hoạt cảnh 3D ở banner và trang đăng nhập: ảnh hiện trước, phim (4 cảnh, mỗi cảnh 5 giây) chỉ tải khi trang đã mở xong.
 * Máy bật tiết kiệm dữ liệu thì chỉ có ảnh. Có nút tạm dừng, trang nhớ lựa chọn đó. */
const CANH = '<div class="canh3d"></div>';
let phim = null, phimSan = false, phimDung = false, nutPhim = null;
try { phimDung = localStorage.getItem('phimDung') === '1'; } catch {}
const chayPhim = () => phimDung ? phim.pause() : phim.play().catch(() => {});
const nhinPhim = new IntersectionObserver(ds => { if (ds.at(-1).isIntersecting) chayPhim(); else phim.pause(); });
const veNutPhim = () => { nutPhim.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${phimDung ? 'M8 5v14l11-7z' : 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z'}"/></svg>`; nutPhim.setAttribute('aria-label', phimDung ? 'Chạy hoạt cảnh' : 'Tạm dừng hoạt cảnh'); };
function ganPhim() {
  const o = document.querySelector('.canh3d');
  if (!o || !phimSan || document.querySelector('.moNgoai, #choGoogle:not([data-xong])') || navigator.connection?.saveData) return;
  if (!phim) {
    phim = document.createElement('video');
    Object.assign(phim, { muted: true, loop: true, playsInline: true, src: '../assets/canh-3d.mp4', oncanplay: () => phim.classList.add('hien') });
    phim.setAttribute('aria-hidden', 'true');
    nutPhim = document.createElement('button'); nutPhim.type = 'button'; nutPhim.className = 'nutPhim';
    nutPhim.onclick = () => { phimDung = !phimDung; try { localStorage.setItem('phimDung', phimDung ? '1' : ''); } catch {} chayPhim(); veNutPhim(); };
    veNutPhim(); nhinPhim.observe(phim);
  }
  if (phim.parentNode !== o) { o.append(phim); o.parentNode.append(nutPhim); chayPhim(); }
}
setTimeout(() => { phimSan = true; ganPhim(); }, 1500);

/* Chọn ngày và giờ bằng danh sách: dễ bấm trên điện thoại, luôn hiện ngày/tháng. Giá trị thật (mili giây) nằm ở ô ẩn. */
const tenNgay = d => { const n = Math.round((dauNgay(d) - dauNgay(Date.now())) / NGAY); return (n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : THU[new Date(d).getDay()]) + ' ' + ngF(d); };
const tenGio = p => p2(Math.floor(p / 60)) + ':' + p2(p % 60);
function oLuc(name, gt, { id = '', tu = 420, den = 1320, mo = null, so = 45 } = {}) {
  const ng = [], gi = [], ngay = gt ? dauNgay(gt) : 0, ph = gt ? Math.round((gt - ngay) / 6e4) : -1;
  const nghi = ADMIN ? [] : D?.cauHinh?.ngayNghi || [];   // quản lý lập phiếu hộ thì không chặn ngày nghỉ
  for (let i = 0; i < so; i++) { const d = +cong(dauNgay(Date.now()), i); if ((!mo || mo.includes(THU[new Date(d).getDay()])) && !nghi.includes(ngF(d)) && !nghi.includes(ngDu(d))) ng.push(d); }
  if (ngay && !ng.includes(ngay)) ng.push(ngay);
  for (let p = tu; p <= den; p += 30) gi.push(p);
  if (ph >= 0 && !gi.includes(ph)) gi.push(ph);
  const so_ = (a, b) => a - b, op = (ds, v, ten) => ds.sort(so_).map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${ten(x)}</option>`).join('');
  return `<span class="luc"><input type="hidden" name="${name}" ${id ? `id="${id}"` : ''} value="${gt || ''}"><select data-ng required aria-label="Ngày"><option value="">Ngày</option>${op(ng, ngay, tenNgay)}</select><select data-gi required aria-label="Giờ"><option value="">Giờ</option>${op(gi, ph, tenGio)}</select></span>`;
}
function datLuc(id, ms) {
  const o = document.getElementById(id), [ng, gi] = o.parentNode.querySelectorAll('select'), d = ms ? dauNgay(ms) : '', p = ms ? Math.round((ms - d) / 6e4) : '';
  const dat = (s, v, ten) => { if (v !== '' && ![...s.options].some(x => x.value === String(v))) s.add(new Option(ten(v), v)); s.value = v; };
  dat(ng, d, tenNgay); dat(gi, p, tenGio); o.value = ms || '';
}
/* Bảng: trên điện thoại mỗi dòng thành một thẻ, tên cột hiện trước giá trị */
const bang = (cot, dong) => `<div class="cuon"><table class="bang"><thead><tr>${cot.map(c => `<th${c[1] ? ' class="p"' : ''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${dong.map(d => `<tr>${d.map((o, i) => `<td${cot[i][1] ? ' class="p"' : ''} data-n="${e(cot[i][0])}">${o}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
let baoHen;
let dangGoi = 0; const thanh = n => { dangGoi += n; document.documentElement.classList.toggle('dangTai', dangGoi > 0); };
function thongBao(s, loi) { const noi = hop.open ? hop : document.body; if (bao.parentNode !== noi) noi.append(bao);   // hộp thoại đang mở nằm ở lớp trên cùng: đưa thông báo vào trong mới thấy
  bao.textContent = s; bao.className = 'hien' + (loi ? ' loi' : ''); clearTimeout(baoHen); baoHen = setTimeout(() => bao.className = '', loi ? 6000 : 3500); }

/* ---------- gọi máy chủ ---------- */
const maNgauNhien = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const nghi = ms => new Promise(r => setTimeout(r, ms));
async function goi(viec, duLieu) {
  thanh(1);
  try { return await goi_(viec, duLieu); } finally { thanh(-1); }
}
const maCu = new Map();
async function goi_(viec, duLieu) {
  // maYc giống nhau ở mọi lần gửi lại, kể cả khi người dùng bấm lại sau lúc mất mạng → máy chủ không làm một việc hai lần
  const phienGui = phien, lucGui = Date.now(), khoaYc = JSON.stringify({ ...duLieu, viec, phien }), maYc = maCu.get(khoaYc) || maNgauNhien();
  const goiTin = JSON.stringify({ ...duLieu, viec, phien, maYc });
  let kq;
  for (let lan = 0; ; lan++) {
    const ngat = new AbortController(), hen = setTimeout(() => ngat.abort(), 45000 + goiTin.length / 10);   // quá 45 giây (gửi kèm ảnh thì lâu hơn) coi như mất kết nối, gửi lại cùng mã
    try {
      kq = window.THU ? await window.THU.goi(goiTin)
        : await (await fetch(CH.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: goiTin, keepalive: goiTin.length < 5e4, signal: ngat.signal })).json();
      if (!kq.ban) break;
    } catch { kq = null; } finally { clearTimeout(hen); }
    // Đông người (Apps Script chạy tối đa 30 yêu cầu cùng lúc) hoặc mạng chập chờn: chờ rồi tự gửi lại, giãn cách ngẫu nhiên
    if (lan >= 4) { maCu.set(khoaYc, maYc); if (kq) break; throw new Error('Không kết nối được hệ thống. Kiểm tra mạng rồi thử lại.'); }
    if (lan === 1) thongBao('Hệ thống đang đông, trang tự thử lại…');
    await nghi(600 * 2 ** lan * (.6 + Math.random() * .8));
  }
  if (phien !== phienGui) throw new Error('Tài khoản vừa thay đổi. Hãy tải lại trang.');   // đã đăng xuất hoặc đổi người trong lúc chờ: bỏ dữ liệu cũ
  if (!kq.ban) maCu.delete(khoaYc);
  if (kq.hetPhien) { dangXuat(); thongBao('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', true); throw new Error(kq.loi); }
  if (kq.phien) { phien = kq.phien; kho.set(phien); }
  if (kq.duLieu && (viec !== 'taiLai' || lucD <= lucGui)) nhanDuLieu(kq.duLieu);   // bản tải ở nền về trễ hơn một thao tác vừa xong thì bỏ
  if (kq.sau) lamNen();
  if (kq.loi) throw Object.assign(new Error(kq.loi), { kq });
  return kq;
}
/** Email, lịch Google, hẹn nhắc: máy chủ cất lại, trang gọi tiếp ở nền để người dùng không phải chờ. */
function lamNen() {
  const b = JSON.stringify({ viec: 'xuLySau', phien });
  if (window.THU) window.THU.goi(b); else fetch(CH.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: b, keepalive: true }).catch(() => {});
}
/* Bản dữ liệu gần nhất giữ trên máy: mở lại trang là thấy ngay, dữ liệu mới tải ở nền. Đăng xuất là xóa.
 * Trang quản lý có thông tin người mượn: chỉ giữ lâu khi quản lý chọn "Ghi nhớ đăng nhập", không thì đóng tab là mất. */
const nhoQL = () => { try { return localStorage.getItem('nhoQL') === '1'; } catch { return false; } };
const khoBan = () => ADMIN && !nhoQL() ? sessionStorage : localStorage, KHOA_BAN = KHOA_LUU + 'Ban4';
try { khoBan().removeItem(KHOA_LUU + 'Ban3'); } catch {}
addEventListener('storage', ev => { if (ev.key === KHOA_LUU && (ev.newValue || null) !== phien) location.reload(); });   // đăng xuất, đổi người ở tab khác
let lucD = 0; const choGhi = new Map();   // việc đã hiện trên màn hình nhưng máy chủ chưa ghi xong
function nhanDuLieu(d) {
  D = d; choGhi.forEach(f => f()); lucD = Date.now(); lich = d.lich ? d.lich.ds : null; lichTu = d.lich ? d.lich.tu : 0; lichDen = d.lich ? d.lich.den : 0;
  if (d.thietBi) { tinhRanh(document.getElementById('dsTb') ? khoang : null); catGio(); }
  if (!window.THU) try { d.toi.phaiDoi ? khoBan().removeItem(KHOA_BAN) : khoBan().setItem(KHOA_BAN, JSON.stringify({ cua: phien.slice(-16), d })); } catch {}
}
/** Số máy còn trong khoảng giờ kh (không ghi = lúc này). Máy người khác đặt cho ngày khác không tính. Giống demGiu_ ở máy chủ. */
function tinhRanh(kh) {
  const bay = Date.now(), a = kh ? kh.nhan : bay, b = kh ? kh.han : bay + 6e4;
  if (!D?.coGiu) return;   // bản dữ liệu cũ còn giữ trên máy chưa có các khoảng giữ: dùng số máy chủ đã tính
  (D?.thietBi || []).forEach(t => {
    if (t.trangThai !== 'Sẵn sàng') return;
    let giu = 0, ve = 0;
    (t.giu || []).forEach(([nhan, han, so]) => { if (nhan < b && (han || Infinity) > a) { giu += so; if (han > bay && (!ve || han < ve)) ve = han; } });
    t.ranh = Math.max(0, t.soLuong - (t.ngung || 0) - giu); t.ve = t.ranh ? 0 : ve;
  });
}
/** Máy trong giỏ vừa hết (người khác mượn trước, hoặc đổi giờ): bớt khỏi giỏ và nói rõ, không lặng lẽ bỏ. */
function catGio() {
  const bo = [];
  Object.keys(gio).forEach(m => { const t = D.thietBi.find(x => x.ma === m), con = t ? t.ranh : 0; if (con < gio[m]) { bo.push(t ? t.ten : m); gio[m] = con; } if (!gio[m]) delete gio[m]; });
  if (bo.length) thongBao('Không đủ máy trong giờ bạn chọn, đã bớt khỏi phiếu: ' + bo.join(', ') + '.', true);
}
/** Tải số liệu mới ở nền rồi vẽ lại, không làm mất chỗ đang gõ. */
let dangMoi = false;
async function lamMoi() {
  if (!D || !phien || dangMoi || D.toi.phaiDoi) return;
  dangMoi = true;
  try { await goi_('taiLai'); veNhe(); } catch (err) { if (phien && !lucD) thongBao(err.message, true); } finally { dangMoi = false; }
}
function veNhe() {
  if (hop.open) { choVe = true; return; }
  if (document.getElementById('dsTb')) return capNhatMuon();
  if (document.getElementById('formPhong')) { if (!coLich()) taiLich(); return veLaiLich(); }
  if (document.querySelector('main details[open]')) return;
  if (app.contains(document.activeElement) && document.activeElement.matches('input,select,textarea') || document.querySelector('#formHoSo,#formCh,#formDoiMk')) return;
  const y = scrollY; ve(); scrollTo(0, y);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lucD > 45000) lamMoi(); });
setInterval(() => { if (!document.hidden && Date.now() - lucD > 120000) lamMoi(); }, 30000);
let choVe = false; const dangLam = new Set(); window.DANG_BAN = () => dangLam.size || document.querySelector('#choGoogle:not([hidden]), [aria-busy=true]') || Object.keys(gio).length;   // choVe: đang mở hộp thoại khác thì đóng hộp mới vẽ lại trang
hop.addEventListener('close', () => { document.body.append(bao); if (choVe && D) { choVe = false; const y = scrollY; ve(); scrollTo(0, y); } });
/** Làm một việc từ nút bấm: khóa nút, gọi, báo kết quả, vẽ lại. */
async function lam(nut, viec, duLieu, xong) {
  const khoa = viec + '|' + (duLieu.phieu || duLieu.ma || duLieu.email || duLieu.ten || ''), cua = () => hop.open && (!nut || hop.contains(nut));
  if (dangLam.has(khoa)) return thongBao('Yêu cầu trước đang được gửi, vui lòng chờ.', true);
  dangLam.add(khoa);
  const chu = nut && nut.textContent;
  if (nut) { nut.disabled = true; nut.textContent = 'Đang xử lý…'; }
  try {
    const kq = await goi(viec, duLieu);
    if (cua()) hop.close();
    thongBao(typeof xong === 'function' ? xong(kq) : xong);
    bcLuu = lsLuu = null; kyNho = {};
    if (hop.open) choVe = true; else ve();
    return kq;
  } catch (err) {
    const o = cua() && hop.querySelector('.loiO');
    if (err.kq?.trung) { (lich = lich || []).push(...err.kq.trung.map(x => ({ ...x, ten: 'Đã có người' }))); if (o) o.textContent = 'Giờ này đã có người. ' + goiYGio(duLieu.muon, duLieu.tra).chu; else hopBan(duLieu.muon, duLieu.tra); }
    else if (o) o.textContent = err.message; else thongBao(err.message, true);
    if (viec === 'taoPhieu' || viec === 'muonPhong') lamMoi();   // vừa bị người khác lấy trước: cập nhật số còn
    if (nut) { nut.disabled = false; nut.textContent = chu; }
  } finally { dangLam.delete(khoa); }
}
/** Duyệt, hủy, nhận lại: màn hình đổi ngay, máy chủ ghi ở nền. Ghi không được thì trả màn hình về như cũ và báo lỗi. doi() phải chạy lại nhiều lần được. */
async function lamNgay(viec, duLieu, doi, chu) {
  const khoa = viec + '|' + (duLieu.phieu || duLieu.ma), cu = JSON.stringify(D), veLai = () => { if (hop.open) choVe = true; else if (D) veNhe(); };
  if (dangLam.has(khoa)) return;
  dangLam.add(khoa); choGhi.set(khoa, doi); doi(); lucD = Date.now(); bcLuu = lsLuu = null; kyNho = {};
  if (hop.open) hop.close();
  const y = scrollY; ve(); scrollTo(0, y); thongBao(chu);
  try { await goi(viec, duLieu); choGhi.delete(khoa); veLai(); }
  catch (err) {
    choGhi.delete(khoa); if (!phien) return;
    D = JSON.parse(cu); try { await goi('taiLai'); } catch {}
    veLai(); thongBao('Chưa lưu được: ' + err.message, true);
  } finally { dangLam.delete(khoa); }
}
addEventListener('beforeunload', ev => { if (choGhi.size) ev.preventDefault(); });
/** Đổi trạng thái một phiếu, một lượt phòng ngay trên bản dữ liệu đang có. */
function doiPhieu(ma, tt, chi) {
  return () => [D.quanLy?.phieu || [], D.cuaToi.phieu].forEach((ds, i) => ds.filter(p => p.phieu === ma && (!chi || chi.includes(p.id)) && p.trangThai !== tt).forEach(p => {
    const t = tbCua(p), giu = x => ['Chờ duyệt', 'Đã duyệt', 'Đang mượn'].includes(x), a = p.trangThai;
    p.trangThai = tt; if (tt === 'Đang mượn') p.lucGiao = Math.max(p.nhan, Date.now()); if (tt === 'Đã trả') p.lucTra = Date.now();
    if (!t || i && D.quanLy) return;
    t.dangMuon += ((tt === 'Đang mượn') - (a === 'Đang mượn')) * p.soLuong;
    if (giu(a) && !giu(tt)) { t.ranh += p.soLuong; const k = (t.giu || []).findIndex(g => g[0] === p.nhan && g[2] === p.soLuong); if (k >= 0) t.giu.splice(k, 1); }
    const T = D.quanLy?.thongKe, gi = { 'Đang mượn': 'giao', 'Đã trả': 'tra' }[tt];
    if (T && gi) { T.gan.unshift({ luc: Date.now(), viec: gi, ten: p.hoTen, gi: p.tenTb, ma }); T.gan.length = Math.min(T.gan.length, 7); if (gi === 'giao') T.ngay.at(-1).tb += p.soLuong; }
  }));
}
const doiPhong = (ma, tt) => () => { [...(D.quanLy?.phong || []), ...D.cuaToi.phong].filter(p => p.ma === ma).forEach(p => { p.trangThai = tt; if (tt === 'Đã hủy' && D.lich) D.lich.ds = D.lich.ds.filter(s => s.muon !== p.muon || s.tra !== p.tra); }); lich = D.lich?.ds || lich; };
function dangXuat() { phien = null; Object.keys(nhap).forEach(k => delete nhap[k]); choGhi.clear(); D = bcLuu = lsLuu = nguoi = taiKhoan = null; kyNho = {}; maCu.clear(); choVe = false; Object.keys(gio).forEach(m => delete gio[m]); try { khoBan().removeItem(KHOA_BAN); } catch {} noiChuyen.length = 0; kho.set(null); if (hop.open) hop.close(); veVao(); }

/* ---------- hộp thoại ---------- */
let hopGui = null;
function moHop(tieuDe, than, nutChu, gui) {
  hopGui = gui; document.body.append(bao);
  hop.innerHTML = `<form method="dialog"><div class="dauHop"><h2>${e(tieuDe)}</h2><button class="tron" type="button" data-viec="dongHop" aria-label="Đóng">${I('xoa')}</button></div>${than}<p class="loiO" role="alert"></p>
    <div class="chan"><button class="nut phu" type="button" data-viec="dongHop">Đóng</button>${nutChu ? `<button class="nut" type="submit">${e(nutChu)}</button>` : ''}</div></form>`;
  if (!hop.open) hop.showModal();
}
hop.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; if (hopGui) hopGui(Object.fromEntries(new FormData(f)), ev.submitter || f.querySelector('[type=submit]'), f); });

async function nenAnh(tep, canh = 1280) {
  const bm = await createImageBitmap(tep), k = Math.min(1, canh / Math.max(bm.width, bm.height));
  const c = document.createElement('canvas'); c.width = bm.width * k; c.height = bm.height * k;
  c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .75).split(',')[1];
}
async function docAnh(f, nut) {
  const tep = [...f.querySelector('[type=file]').files];
  if (!tep.length) throw new Error('Cần ít nhất 1 ảnh khi nhận lại.');
  if (tep.length > 4) throw new Error('Chọn tối đa 4 ảnh.');
  nut.disabled = true;
  try { return await Promise.all(tep.map(t => nenAnh(t))); } catch { throw new Error('Không đọc được ảnh. Hãy chọn ảnh JPG hoặc PNG.'); } finally { nut.disabled = false; }
}
const oAnh = '<label class="o">Ảnh khi nhận lại <small>(1 đến 4 ảnh)</small><input type="file" accept="image/*" multiple></label>';

/* ---------- gom phiếu ---------- */
function gom(ds) {
  const m = new Map();
  ds.forEach(p => { const k = p.phieu + '|' + p.trangThai; if (!m.has(k)) m.set(k, { ...p, mon: [] }); m.get(k).mon.push(p); });
  return [...m.values()];
}
const quaHan = p => p.trangThai === 'Đang mượn' && p.han < Date.now();
const tbCua = m => D.thietBi.find(t => t.ma === m.maTb);
const tenMon = p => p.mon.map(m => e(m.tenTb) + (m.maTaiSan ? ' ' + e(m.maTaiSan) : '') + (m.soLuong > 1 ? ' × ' + m.soLuong : '')).join(', ');
const nhanPhieu = p => quaHan(p) ? nhan('Quá hạn', 'do') : nhan(p.trangThai, { 'Chờ duyệt': 'vang', 'Đã duyệt': 'lam', 'Đang mượn': 'xanh', 'Từ chối': 'do' }[p.trangThai]);
const nhanPhong = p => nhan(p.trangThai, { 'Đã đăng ký': 'lam', 'Đang sử dụng': 'xanh', 'Bị từ chối': 'do' }[p.trangThai]);
const nut = (viec, ma, chu, phu) => `<button class="nut nho${phu ? ' phu' : ''}" data-viec="${viec}" data-ma="${e(ma)}">${e(chu)}</button>`;

const chuaNhan = p => p.trangThai === 'Đang mượn' && p.nhan > Date.now();   // đã duyệt, chưa tới giờ nhận
const nutPhieu = p => {
  const n = [];
  if (p.trangThai === 'Chờ duyệt') n.push(nut('duyet', p.phieu, 'Duyệt'), nut('tuChoi', p.phieu, 'Từ chối', 1));
  if (p.trangThai === 'Đang mượn') { n.push(nut('nhanLai', p.phieu, 'Nhận lại')); if (p.giaHan) n.push(nut('giaHanQL', p.phieu, 'Xem gia hạn', 1)); n.push(chuaNhan(p) ? nut('huyPhieu', p.phieu, 'Hủy', 1) : nut('nhac', p.phieu, 'Nhắc trả', 1)); }
  return n.join('');
};
const hinhMon = p => `<div class="hinhMon">${p.mon.slice(0, 3).map(m => anhTb(tbCua(m), 160)).join('')}${p.mon.length > 3 ? `<span class="anh">+${p.mon.length - 3}</span>` : ''}</div>`;
const ghiChuPhieu = (p, ql) => [p.trangThai === 'Chờ duyệt' && p.lyDoDuyet && 'Cần duyệt vì: ' + p.lyDoDuyet, p.giaHan && 'Xin gia hạn đến ' + luc(p.giaHan), p.lyDo && 'Lý do: ' + p.lyDo, ql && p.soNhac && 'Đã nhắc trễ ' + p.soNhac + ' lần'].filter(Boolean).map(x => `<p class="mo">${e(x)}</p>`).join('');
const kd = s => `<span translate="no">${e(s)}</span>`;   // chữ người dùng nhập: không dịch
/** Dòng phiếu trong trang quản lý. */
const dongPhieu = p => `<li>${hinhMon(p)}<div class="giua1"><div class="hang">${nhanPhieu(p)}<span class="mo so">${e(p.phieu)}</span></div>
    <p class="chinh">${tenMon(p)}</p><p>${kd(p.hoTen)} <span class="mo">${e(p.maSo)}${p.sdt ? ` · <a href="tel:${e(p.sdt)}">${e(p.sdt)}</a>` : ''}</span></p>
    <p class="mo so">${doan(p.lucGiao || p.nhan, p.han)} · ${e(p.mucDich)}${p.noiDung ? ': ' + kd(p.noiDung) : ''}</p>${ghiChuPhieu(p, 1)}</div><div class="hang nutDs">${nutPhieu(p)}</div></li>`;
/** Thẻ phiếu của người mượn: hình máy, đang ở bước nào, còn bao lâu. */
const BUOC = ['Gửi phiếu', 'Được duyệt', 'Nhận máy', 'Trả máy'];
function thePhieu(p) {
  const tre = quaHan(p), cn = chuaNhan(p), b = p.trangThai === 'Chờ duyệt' ? 1 : cn ? 2 : 3, con = p.han - Date.now();
  const lon = tre ? 'Trễ ' + conLai(con) : b === 1 ? 'Chờ quản lý duyệt' : cn ? 'Đã giữ máy, mời đến nhận' : 'Còn ' + conLai(con);
  const nho = b === 3 ? 'Trả trước ' + luc(p.han) : doan(p.nhan, p.han);
  return `<article class="luot${tre ? ' tre' : ''}"><div class="luotDau">${hinhMon(p)}<div><p class="chinh">${tenMon(p)}</p><p class="mo so">${e(p.phieu)}</p></div></div>
    <p class="lonHan">${lon}</p><p class="so">${nho}</p><p class="mo">${e(D.cauHinh.noiNhanTra)}</p>${ghiChuPhieu(p)}
    <ol class="tien">${BUOC.map((t, i) => `<li class="${i < b ? 'xong' : i === b ? 'dang' : ''}">${t}</li>`).join('')}</ol>
    <div class="hang">${b < 3 ? nut('huyPhieu', p.phieu, 'Hủy phiếu', 1) : p.giaHan ? '' : nut('xinGiaHan', p.phieu, 'Xin gia hạn', 1)}</div></article>`;
}
const chuaNhanPhong = p => !p.lucTra && p.muon <= Date.now() && (p.trangThai === 'Đang sử dụng' || ['Đã trả', 'Đã qua giờ'].includes(p.trangThai) && p.tra > Date.now() - 2 * NGAY);
function dongPhong(p) {
  const n = [];
  if (chuaNhanPhong(p)) n.push(nut('nhanPhong', p.ma, 'Nhận lại phòng'));
  if (['Đã đăng ký', 'Đang sử dụng'].includes(p.trangThai)) n.push(nut('huyPhong', p.ma, 'Hủy', 1));
  return `<li><span class="anh hinh1">${I('phong')}</span><div class="giua1"><div class="hang">${nhanPhong(p)}<span class="mo so">${e(p.ma)}</span></div>
    <p class="chinh so">${doan(p.muon, p.tra)}</p><p>${kd(p.hoTen)} <span class="mo">${e(p.maSo)}${p.sdt ? ` · <a href="tel:${e(p.sdt)}">${e(p.sdt)}</a>` : ''} · ${e(p.donVi)}</span></p><p class="mo">${kd(p.lyDo)}</p>
    ${p.tinhTrangTra ? `<p class="mo">Khi trả: ${e(p.tinhTrangTra)}${p.ghiChuTra ? ', ' + e(p.ghiChuTra) : ''}</p>` : ''}</div><div class="hang nutDs">${n.join('')}</div></li>`;
}
const thePhong = p => `<article class="luot"><div class="luotDau"><div class="hinhMon"><span class="anh">${I('phong')}</span></div><div><p class="chinh">Phim trường</p><p class="mo so">${e(p.ma)}</p></div></div>
    <p class="lonHan">${p.trangThai === 'Đang sử dụng' ? (p.tra > Date.now() ? 'Đang dùng, còn ' + conLai(p.tra - Date.now()) : 'Đã quá giờ trả ' + conLai(Date.now() - p.tra)) : p.muon < Date.now() ? 'Đến giờ dùng phòng' : 'Sau ' + conLai(p.muon - Date.now())}</p><p class="so">${doan(p.muon, p.tra)}</p><p class="mo">${kd(p.lyDo)}</p>
    <div class="hang">${p.trangThai === 'Đã đăng ký' && p.muon > Date.now() ? nut('huyPhong', p.ma, 'Hủy lịch', 1) : ''}</div></article>`;
const danhSach = (ds, f, khong) => ds.length ? `<ul class="ds">${ds.map(f).join('')}</ul>` : trong(khong);
const rong = (h, t, mo) => `<div class="rong">${I(h)}<b>${t}</b>${mo ? `<p>${mo}</p>` : ''}</div>`;
const dau = (t, mo, phai) => `<div class="dau"><div><h1>${t}</h1>${mo ? `<p>${mo}</p>` : ''}</div>${phai ? `<div class="hang">${phai}</div>` : ''}</div>`;

/* ---------- trang người mượn ---------- */
const TRANG = {};
/** Một ngày của phim trường, 7h đến 22h: chỗ tô là đã có người. */
function trucNgay(d) {
  const a = +d + H0 * GIO, b = +d + H1 * GIO, x = t => (Math.min(b, Math.max(a, t)) - a) / (b - a) * 100, ds = (D.lich?.ds || []).filter(s => s.muon < b && s.tra > a), nay = Date.now();
  return `<div class="truc" role="img" aria-label="${ds.length ? 'Đã có người: ' + ds.map(s => gioF(s.muon) + ' đến ' + gioF(s.tra)).join(', ') : 'Trống cả ngày'}"><div class="trucNen">${ds.map(s => `<i class="${s.cuaToi ? 'cua' : ''}" style="left:${x(s.muon)}%;width:${x(s.tra) - x(s.muon)}%" title="${gioF(s.muon)}–${gioF(s.tra)} ${e(s.ten)}"></i>`).join('')}${nay > a && nay < b ? `<u style="left:${x(nay)}%"></u>` : ''}</div>
    <div class="trucGio">${[7, 10, 13, 16, 19, 22].map(h => `<span>${h}h</span>`).join('')}</div></div>`;
}
/** 6 máy còn sẵn, có ảnh, lần lượt mỗi nhóm một máy để thấy đủ loại. */
function noiBat(san) {
  const nh = {}, dem = {}; san.filter(t => t.ranh).sort((a, b) => !!b.anh - !!a.anh || thuNhom(a.nhom) - thuNhom(b.nhom) || b.ranh - a.ranh).forEach(t => { if (!nh[t.ten]) nh[t.ten] = t; });
  return Object.values(nh).map(t => [dem[t.nhom] = (dem[t.nhom] || 0) + 1, t]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]);
}
TRANG['cua-toi'] = () => {
  tinhRanh();
  const ph = gom(D.cuaToi.phieu).reverse(), dang = ph.filter(p => ['Chờ duyệt', 'Đã duyệt', 'Đang mượn'].includes(p.trangThai)).sort((a, b) => a.han - b.han), cu = ph.filter(p => !dang.includes(p));
  const pg = D.cuaToi.phong.slice().sort((a, b) => a.muon - b.muon), pgDang = pg.filter(p => p.trangThai === 'Đang sử dụng' || p.trangThai === 'Đã đăng ký' && p.tra > Date.now()), pgCu = pg.filter(p => !pgDang.includes(p));
  const tre = dang.filter(quaHan).length, giu = dang.filter(p => p.trangThai === 'Đang mượn').reduce((n, p) => n + p.mon.reduce((a, m) => a + m.soLuong, 0), 0);
  const cau = tre ? `Có ${tre} phiếu quá hạn, vui lòng trả tại ${e(D.cauHinh.noiNhanTra)}.` : giu ? `Bạn đang giữ ${giu} thiết bị.` : dang.length || pgDang.length ? 'Lượt đăng ký của bạn ở ngay bên dưới.' : 'Hôm nay bạn cần mượn gì?';
  const san = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng'), con = noiBat(san), nay = dauNgay(Date.now());
  const xong = [...cu.map(p => ({ t: p.nhan, h: 'may', ten: tenMon(p), n: nhanPhieu(p), khi: p.lucTra ? 'Trả ' + luc(p.lucTra) : luc(p.nhan) })), ...pgCu.map(p => ({ t: p.muon, h: 'phong', ten: 'Phim trường', n: nhanPhong(p), khi: doan(p.muon, p.tra) }))].sort((a, b) => b.t - a.t).slice(0, 20);
  return `<section class="chao">${CANH}<div><h1>${GD.anh ? 'Hi, ' : 'Chào '}<span translate="no">${e(D.toi.hoTen.trim().split(/\s+/).pop())}</span></h1><p>${cau}</p></div>
      <div class="chaoNut"><a href="#muon-thiet-bi">${I('may')}<b>Mượn thiết bị</b><span>${san.filter(t => t.ranh).length} loại đang sẵn</span></a><a href="#muon-studio">${I('lich')}<b>Mượn phim trường</b><span>Xem lịch trống</span></a></div></section>` +
    (D.toi.khoa ? `<p class="canh do">Bạn đang bị khóa mượn thiết bị: ${e(D.toi.lyDoKhoa)}. Liên hệ quản lý để mở lại.</p>` : '') +
    (dang.length || pgDang.length ? `<h2 class="tieu">Đang mượn</h2><div class="luots">${dang.map(thePhieu).join('')}${pgDang.map(thePhong).join('')}</div>` : '') +
    `<div class="tieu"><h2>Phim trường hôm nay</h2><a href="#muon-studio">Đặt lịch</a></div><section class="khoi">${trucNgay(nay)}<p class="chuThich"><span><i class="ban"></i>Đã có người</span><span><i class="cua"></i>Lượt của bạn</span></p></section>
     <h2 class="tieu">Thiết bị nổi bật</h2><div class="truot">${con.map(t => `<a class="theNho" href="#muon-thiet-bi/${t.ma}">${anhTb(t)}<b>${e(t.ten)}</b><span class="mo">Còn ${t.ranh}</span></a>`).join('')}</div>` +
    (xong.length ? `<details class="khoi cuLuot"><summary>Đã xong <span class="mo">${xong.length} lượt gần nhất</span></summary><ul class="ds nho">${xong.map(x => `<li><span class="anh hinh1">${I(x.h)}</span><div class="giua1"><p class="chinh">${x.ten}</p><p class="mo so">${x.khi}</p></div><div>${x.n}</div></li>`).join('')}</ul></details>` : '');
};

/** Hạn mới gợi ý khi xin gia hạn: cùng giờ, ngày mở cửa kế tiếp sau hạn cũ và sau lúc này (tránh Chủ nhật, ngày nghỉ, ngày đã qua). */
function hanGoiY(han) {
  const m = moCua(), nghi = D.cauHinh.ngayNghi || []; let d = +cong(Math.max(han, dauNgay(Date.now()) + (han - dauNgay(han))), 1);
  for (let i = 0; i < 14 && (!m.mo.includes(THU[new Date(d).getDay()]) || nghi.includes(ngF(d)) || nghi.includes(ngDu(d))); i++) d = +cong(d, 1);
  return d;
}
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
const moCua = () => { const c = D.cauHinh, h = s => { const m = String(s).match(/(\d+)\D*(\d*)/); return Number(m?.[1] ?? 8) * 60 + Number(m?.[2] || 0); }; return { tu: h(c.gioMo), den: h(c.gioDong), mo: c.ngayMo.toUpperCase().split(/[\s,;]+/) }; };
const cacNhom = () => [...new Set(D.thietBi.map(t => t.nhom))].sort((a, b) => thuNhom(a) - thuNhom(b) || a.localeCompare(b, 'vi'));
TRANG['muon-thiet-bi'] = con => {
  khoang = khoang && khoang.nhan > Date.now() ? khoang : khoangMacDinh();
  tinhRanh(khoang); catGio();
  const c = D.cauHinh, m = moCua(), san = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng'), nh = cacNhom().filter(n => san.some(t => t.nhom === n)), cuoi = D.cuaToi.phieu[D.cuaToi.phieu.length - 1];
  if (con && D.thietBi.some(t => t.ma === con && t.ranh) && !gio[con]) gio[con] = 1;   // bấm từ trang chủ: chọn sẵn
  if (!nh.includes(nhomChon)) nhomChon = '';
  return `<div class="muon"><div><h1 class="anTo">Mượn thiết bị</h1>${D.toi.khoa ? `<p class="canh do">Bạn đang bị khóa mượn thiết bị: ${e(D.toi.lyDoKhoa)}.</p>` : ''}
      <div class="timTb"><label class="oTim">${I('tim')}<input type="search" id="tim" placeholder="Tìm máy ảnh, đèn, mic…" aria-label="Tìm thiết bị" enterkeyhint="search"></label>
      <div class="chips" role="group" aria-label="Nhóm thiết bị">${['', ...nh].map(n => `<button type="button" data-viec="locNhom" data-ma="${e(n)}" aria-pressed="${n === nhomChon}">${e(n || 'Tất cả')}</button>`).join('')}</div></div><div id="dsTb">${veTb()}</div></div>
     <form class="gio" id="formMuon" aria-label="Phiếu mượn"><div class="dauHop"><h2>Phiếu mượn</h2><button class="tron" type="button" data-viec="dongPhieu" aria-label="Đóng phiếu">${I('xoa')}</button></div>
      <div id="gioMon">${veMon()}</div>
      <div class="o">Giờ nhận${oLuc('nhan', khoang.nhan, { id: 'oNhan', so: 30, ...m })}</div><div class="o">Hạn trả${oLuc('han', khoang.han, { id: 'oHan', so: 60, ...m })}</div>
      <label class="o">Mục đích<select name="mucDich" required><option value="">Chọn mục đích</option>${chon(c.mucDich, cuoi?.mucDich)}</select></label>
      <label class="o">Môn học, sự kiện <small>(không bắt buộc)</small><input name="noiDung" maxlength="500"></label>
      <div id="gioLuat">${veLuat()}</div><button class="nut to" ${D.toi.khoa ? 'disabled' : ''}>Gửi phiếu mượn</button><p class="mo giuaChu">Nhận và trả tại ${e(c.noiNhanTra)}, ${e(c.gioMo)} – ${e(c.gioDong)}</p></form>
     <button class="thanhGio" id="thanhGio" data-viec="xemPhieu" ${soChon() ? '' : 'hidden'}>${chuGio()}</button><div class="man" data-viec="dongPhieu"></div></div>`;
};
const theTb = t => {
  const g = gio[t.ma] || 0, r = t.ranh;
  return `<article class="the${r ? '' : ' het'}${g ? ' co' : ''}" data-the="${t.ma}">${anhTb(t)}<span class="con">${g ? 'Đã chọn ' + g : r ? 'Còn ' + r + (t.soLuong > 1 ? '/' + t.soLuong : '') : 'Đã hết'}</span>
    <div class="theChu"><h3>${e(t.ten)}</h3>${t.maTaiSan ? `<p class="mo">${e(t.maTaiSan)}</p>` : ''}</div>
    ${!r ? `<p class="veLai">${t.ve ? 'Dự kiến có lại ' + luc(t.ve) : 'Chờ người mượn trả'}</p>` : g ? `<span class="buoc"><button type="button" data-viec="bot" data-ma="${t.ma}" aria-label="Bớt ${e(t.ten)}">−</button><b class="so" aria-live="polite">${g}</b><button type="button" data-viec="them" data-ma="${t.ma}" aria-label="Thêm ${e(t.ten)}" ${g < r ? '' : 'disabled'}>+</button></span>`
      : `<button type="button" class="nut phu chonTb" data-viec="them" data-ma="${t.ma}" aria-label="Chọn ${e(t.ten)}">Chọn</button>`}</article>`;
};
/* Tìm thiết bị: không cần dấu, hiểu từ gần nghĩa (cặp = túi), đang gõ thì tìm trong mọi nhóm. */
const GAN_NGHIA = ['túi|cặp|ba lô|balo|vali|bao đựng|bag', 'máy ảnh|máy chụp|máy quay|camera|canon|lumix|panasonic gh', 'ống kính|lens|len|nikon', 'đèn|flash|softbox|chiếu sáng|ánh sáng|light', 'mic|micro|thu âm|âm thanh|audio', 'chân máy|chân đèn|chân quay|chân mic|chân jinbei|tripod|giá đỡ', 'bộ đàm|đàm|máy đàm|walkie',
  'gimbal|chống rung|tay cầm chống rung', 'dây|cáp', 'thẻ nhớ|thẻ|sd|memory', 'pin|sạc|battery', 'livestream|live|phát trực tiếp|truyền video|bàn trộn|switcher', 'kẹp|gá|plate', 'nhắc chữ|prompter|teleprompter', 'hắt sáng|tản sáng|xốp|phản quang', 'phông|nền'].map(d => d.split('|'));
const goc = s => String(s).toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();
function timMay(ds, chu) {
  const q = goc(chu); if (!q) return ds;
  const nha = t => t.kho_ || Object.defineProperty(t, 'kho_', { value: ' ' + goc([t.ten, GD.dich(t.ten), t.maTaiSan, t.ma, t.nhom, GD.dich(t.nhom)].join(' ')).replace(/[^\p{L}\p{N}.]+/gu, ' ') + ' ' }).kho_;
  const giong = (a, b) => a === b || b === khongDau(b) && khongDau(a) === b;   // gõ không dấu thì so không dấu
  const hop1 = (t, w, long) => { const s = nha(t); return s.includes(w) || (long || w === khongDau(w)) && khongDau(s).includes(khongDau(w)) || GAN_NGHIA.some(n => n.some(x => giong(x, w)) && n.some(x => s.includes(' ' + x))); };
  // Điểm: 5 đúng tên nhóm, 4 đúng cả cụm, 3 đủ các từ trong tên, 2 đủ các từ kể cả nhóm và từ gần nghĩa, 1 không kể dấu. Gõ nhiều từ mà đã có máy đúng thì chỉ hiện các máy đó.
  const tu = q.split(' '), co = (s, w) => s.includes(w) || w === khongDau(w) && khongDau(s).includes(w);
  const diem = t => { const n = goc(t.ten + ' ' + t.maTaiSan + ' ' + t.ma + ' ' + GD.dich(t.ten)); return co(goc(t.nhom), q) && khongDau(t.nhom).startsWith(khongDau(q)) ? 5 : co(n, q) ? 4 : tu.every(w => co(n, w)) ? 3 : hop1(t, q) || tu.every(w => hop1(t, w)) ? 2 : tu.every(w => hop1(t, w, 1)) ? 1 : 0; };
  const k = ds.map(t => [diem(t), t]).filter(x => x[0]).sort((x, y) => y[0] - x[0]);
  return k.filter(x => tu.length < 2 || k[0][0] < 3 || k[0][0] > 4 || GAN_NGHIA.some(n => n.some(y => giong(y, q))) || x[0] > 2).map(x => x[1]);
}
function veTb() {
  const q = goc(document.getElementById('tim')?.value || ''), san = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng'), ds = q ? timMay(san, q) : san.filter(t => !nhomChon || t.nhom === nhomChon);
  document.querySelectorAll('.chips button').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.ma === nhomChon));
  if (!ds.length) return rong('tim', 'Không tìm thấy thiết bị', 'Thử từ ngắn hơn, ví dụ: túi, đèn, mic.');
  if (q) return `<h2 class="nhomTb">Kết quả <span>${ds.length} loại</span></h2><div class="luoi">${ds.map(theTb).join('')}</div>`;
  return cacNhom().filter(n => ds.some(t => t.nhom === n)).map(n => { const x = ds.filter(t => t.nhom === n).sort((a, b) => !!b.ranh - !!a.ranh); return `<h2 class="nhomTb">${e(n)} <span>${x.filter(t => t.ranh).length}/${x.length} loại còn</span></h2><div class="luoi">${x.map(theTb).join('')}</div>`; }).join('');
}
const soChon = () => Object.values(gio).reduce((a, b) => a + b, 0), chuGio = () => `<span><b>${soChon()}</b> thiết bị đã chọn</span><span>Tiếp tục</span>`;
const veMon = () => Object.keys(gio).length ? `<ul class="mon">${Object.keys(gio).map(m => { const t = D.thietBi.find(x => x.ma === m); return `<li>${anhTb(t, 160)}<span>${e(t.ten)}${gio[m] > 1 ? ' × ' + gio[m] : ''}</span><button type="button" class="tron" data-viec="boMon" data-ma="${m}" aria-label="Bỏ ${e(t.ten)}">${I('xoa')}</button></li>`; }).join('')}</ul>` : rong('may', 'Chưa chọn thiết bị', 'Bấm Chọn ở thiết bị cần mượn.');
function veLuat() {
  const c = D.cauHinh, tong = soChon(), ly = [];
  const giu = D.cuaToi.phieu.reduce((n, p) => n + (p.trangThai === 'Đang mượn' || ['Chờ duyệt', 'Đã duyệt'].includes(p.trangThai) && p.han > Date.now() ? p.soLuong : 0), 0);   // giống taoPhieu_ ở máy chủ
  if (tong + giu > c.toiDaMon) ly.push(giu ? `tổng số máy bạn giữ hơn ${c.toiDaMon}` : `mượn hơn ${c.toiDaMon} thiết bị`);
  if (khoang.han - khoang.nhan > c.toiDaNgay * NGAY) ly.push(`mượn quá ${c.toiDaNgay} ngày`);
  if (c.duyetQuaDem && ngDu(khoang.nhan) !== ngDu(khoang.han)) ly.push('mượn qua đêm');
  return !(khoang.han > khoang.nhan) ? '<p class="luat do">Hạn trả phải sau giờ nhận.</p>' : !tong ? '' : ly.length ? `<p class="luat vang">${I('gio')}<span>Cần quản lý duyệt vì ${ly.join(', ')}.</span></p>` : `<p class="luat xanh">${I('duyet')}<span>Đúng quy định, được duyệt ngay.</span></p>`;
}
/** Chọn, bớt một thiết bị: chỉ vẽ lại đúng thẻ đó và phiếu. */
function capNhatMon(ma) { const t = D.thietBi.find(x => x.ma === ma); giuCho(() => { const o = document.querySelector(`[data-the="${ma}"]`); if (o) o.outerHTML = theTb(t); veGio(); }); }
/** Vẽ lại một phần mà không làm mất chỗ đang đứng của người dùng bàn phím, trình đọc màn hình. */
function giuCho(f) {
  const a = document.activeElement, { viec, ma } = a?.dataset || {}; f();
  if (!viec || a.isConnected) return;
  const ds = [...app.querySelectorAll('[data-viec]')].filter(b => b.dataset.ma === ma && !b.disabled);
  (ds.find(b => b.dataset.viec === viec) || ds[0])?.focus({ preventScroll: true });
}
function veGio() { const a = document.getElementById('gioMon'); if (!a) return; a.innerHTML = veMon(); document.getElementById('gioLuat').innerHTML = veLuat(); const t = document.getElementById('thanhGio'); t.hidden = !soChon(); t.innerHTML = chuGio(); }
function capNhatMuon() { const a = document.getElementById('dsTb'); if (a) { a.innerHTML = veTb(); veGio(); } }

/* ---------- lịch phim trường ---------- */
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
async function taiLich() {   // 6 tuần quanh hôm nay có sẵn trong D.lich, ngoài khoảng đó mới gọi
  const a = +cong(tuan, -7), b = +cong(tuan, 28);
  try { const kq = await goi('lichPhong', { tu: a, den: b }); lich = kq.lich; lichTu = a; lichDen = b; veLaiLich(); }
  catch (err) { thongBao(err.message, true); }
}
const coLich = () => lich && +tuan >= lichTu && +cong(tuan, 7) <= lichDen;
function veLaiLich() { giuCho(() => { const o = document.getElementById('oLich'), g = document.getElementById('oNgay'), x = g?.querySelector('.daiNgay')?.scrollLeft; if (o) o.innerHTML = veLich(); if (g) { g.innerHTML = veNgay(); g.querySelector('.daiNgay').scrollLeft = x; } }); }
const khoiLich = () => { if (!coLich()) taiLich(); return `<section class="khoi lichTuan"><div class="dau"><h2>Tuần ${ngF(tuan)} – ${ngF(cong(tuan, 6))}</h2><div class="hang">
  <button class="nut phu nho" type="button" data-viec="tuan" data-ma="-7">Tuần trước</button><button class="nut phu nho" type="button" data-viec="tuan" data-ma="0">Tuần này</button><button class="nut phu nho" type="button" data-viec="tuan" data-ma="7">Tuần sau</button></div></div><div id="oLich">${veLich()}</div></section>`; };
/** Điện thoại: chọn ngày ở dải trên, chọn giờ bằng ô lớn. Bấm ô đầu rồi bấm ô cuối. */
function veNgay() {
  const nay = dauNgay(Date.now()); if (!ngayXem || ngayXem < nay) ngayXem = chonPhong ? dauNgay(chonPhong.muon) : nay;
  const ban = (a, b) => (lich || []).find(s => s.muon < b && s.tra > a);
  return `<div class="daiNgay" role="group" aria-label="Chọn ngày">${Array.from({ length: 28 }, (_, i) => +cong(nay, i)).map(d => `<button type="button" data-viec="ngayXem" data-ma="${d}" aria-pressed="${d === ngayXem}"><span>${i7(d)}</span><b>${new Date(d).getDate()}</b><i class="${ban(d + H0 * GIO, d + H1 * GIO) ? 'co' : ''}"></i></button>`).join('')}</div>
    <div class="oGio">${Array.from({ length: H1 - H0 }, (_, i) => { const a = ngayXem + (H0 + i) * GIO, b = a + GIO, s = ban(a, b), qua = a < Date.now(), ch = chonPhong && chonPhong.muon < b && chonPhong.tra > a;
      return `<button type="button" data-viec="oGio" data-ma="${a}" ${s || qua ? 'disabled' : ''} class="${s ? s.cuaToi ? 'cua' : 'ban' : ch ? 'chon' : ''}" ${ch ? 'aria-pressed="true"' : ''}><b>${H0 + i}h</b><span>${s ? s.cuaToi ? 'Của bạn' : 'Đã có người' : qua ? 'Đã qua' : ch ? 'Đã chọn' : 'Trống'}</span></button>`; }).join('')}</div>`;
}
const i7 = d => d === dauNgay(Date.now()) ? 'Nay' : THU[new Date(d).getDay()];
TRANG['muon-studio'] = () => {
  const c = chonPhong || {};
  return dau('Mượn phim trường', 'Bấm giờ bắt đầu, rồi bấm giờ cuối nếu cần dùng lâu hơn.') +
    `<div class="muon studio"><div>${khoiLich()}<section class="khoi lichNgay" id="oNgay">${veNgay()}</section></div><form class="khoi gioPhong" id="formPhong"><h2>Đăng ký phòng</h2>
      <div class="o">Giờ nhận phòng${oLuc('muon', c.muon, { id: 'oMuon', so: 60 })}</div>
      <div class="o">Giờ trả phòng${oLuc('tra', c.tra, { id: 'oTra', so: 60 })}</div>
      ${oNoiDung()}
      <label class="tich"><input type="checkbox" name="camKet" required><span>Tôi đã đọc và cam kết thực hiện <a href="#huong-dan/noi-quy">nội quy phim trường</a>, chụp hình phòng khi nhận và khi trả.</span></label>
      <button class="nut to">Đăng ký phòng</button></form></div>`;
};
/** Chỗ trống gần nhất, cùng độ dài, kể từ giờ người dùng chọn. */
function gioRanh(a, b) {
  const dai = b - a, nua = GIO / 2; let t = Math.max(Math.ceil(a / nua), Math.ceil(Date.now() / nua)) * nua;
  for (const het = Date.now() + 60 * NGAY; t < het; t += nua) {
    const d = dauNgay(t), h = (t - d) / GIO;
    if (h < H0 || h * GIO + dai > Math.max(H1 * GIO, H0 * GIO + dai)) continue;
    if (!(lich || []).some(s => s.muon < t + dai && s.tra > t)) return t;
  }
  return 0;
}
const goiYGio = (a, b) => { const t = gioRanh(a, b); return { t, chu: t ? 'Trống gần nhất: ' + doan(t, t + b - a) + '.' : 'Chưa thấy khung giờ trống cùng độ dài.' }; };
function hopBan(a, b) {
  const ban = (lich || []).filter(s => s.muon < b && s.tra > a), g = goiYGio(a, b);
  moHop('Giờ này đã có người', `<div class="ketQua do">${I('gio')}<p>Phim trường bận</p>${ban.map(s => `<b class="so">${doan(s.muon, s.tra)}</b>`).join('')}</div>${g.t ? `<div class="ketQua xanh">${I('duyet')}<p>Trống gần nhất</p><b class="so">${doan(g.t, g.t + b - a)}</b></div>` : `<p>${g.chu}</p>`}`,
    g.t ? 'Chọn giờ trống này' : '', () => { hop.close(); datLuc('oMuon', g.t); datLuc('oTra', g.t + b - a); capNhatChon(); document.querySelector('#formPhong .to')?.scrollIntoView({ block: 'center' }); });
}
/** Báo đã giữ phòng, kèm Zalo của người quản lý và sẵn câu nhắn. */
function hopXong(k) {
  const l = lienHe(), cau = `Chào ${l.ten}, mình là ${D.toi.hoTen}, đã đăng ký phim trường ${doan(k.muon, k.tra)}, mã ${k.ma}.`;
  moHop('Đăng ký phòng thành công', `<div class="ketQua xanh">${I('duyet')}<p>Phòng đã được giữ cho bạn</p><b class="so">${doan(k.muon, k.tra)}</b><span class="mo so">${e(k.ma)}</span></div>
    <p style="margin:14px 0 8px"><b>Nhắn Zalo báo cho người quản lý</b></p><a class="nut to" href="https://zalo.me/${l.sdt}" target="_blank" rel="noopener" data-chep="${e(cau)}">Zalo ${e(l.ten)} · ${l.sdt.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3')}</a><p class="mo giuaChu">Câu nhắn được chép sẵn, mở Zalo rồi dán vào.</p>`);
}
/** Nội dung sử dụng phải ghi thật: đủ từ, không gõ lặp. Máy chủ kiểm lại giống vậy (roNghia_ trong HeThong.gs). */
function roNghia(v, soTu) {
  const s = khongDau(v), tu = s.split(/[^a-z0-9]+/).filter(Boolean);
  return tu.length >= soTu && s.replace(/[^a-z0-9]/g, '').length >= (soTu > 1 ? 6 : 2) && !/(.)\1{3}/.test(s) && (/[aeiouy]/.test(s) || /\d/.test(s));
}
const LOI_RO = { suKien: 'Ghi rõ tên sự kiện hoặc môn học, ví dụ: Quay bài tập môn Kỹ thuật quay phim.', oDau: 'Ghi rõ nơi diễn ra, ví dụ: Tại phim trường.' };
function kiemRo(o, hien) { const dung = roNghia(o.value, o.name === 'suKien' ? 2 : 1), l = o.parentNode.querySelector('.loiO'); o.setCustomValidity(dung ? '' : LOI_RO[o.name]); if (dung || hien) l.textContent = dung ? '' : LOI_RO[o.name]; }
const oNoiDung = () => `<label class="o">Sự kiện hoặc môn học gì?<input name="suKien" data-ro required maxlength="300" placeholder="Ví dụ: Quay bài tập môn Kỹ thuật quay phim" autocomplete="off"><span class="loiO" role="alert"></span></label>
  <label class="o">Diễn ra ở đâu?<input name="oDau" data-ro required maxlength="200" placeholder="Ví dụ: Tại phim trường, nhóm 5 người" autocomplete="off"><span class="loiO" role="alert"></span></label>`;
function capNhatChon() {
  const m = Number(document.getElementById('oMuon').value), t = Number(document.getElementById('oTra').value);
  chonPhong = m && t && t > m ? { muon: m, tra: t } : null;
  if (chonPhong) ngayXem = dauNgay(m);
  if (chonPhong && lich && !(m >= lichTu && t <= lichDen)) { tuan = dauTuan(new Date(m)); return veGiuForm(); }   // ngày xa hơn phần lịch đã tải: tải tuần đó, không hiện "Trống" khi chưa biết
  veLaiLich();
}

/* ---------- trang quản lý ---------- */
const sapTheo = k => (a, b) => a[k] - b[k];
function viecCho() {
  const p = gom(D.quanLy.phieu), pg = D.quanLy.phong;
  return { cho: p.filter(x => x.trangThai === 'Chờ duyệt').sort(sapTheo('nhan')),
    muon: p.filter(x => x.trangThai !== 'Chờ duyệt' && ['Đã duyệt', 'Đang mượn'].includes(x.trangThai)).sort(sapTheo('han')), tre: p.filter(quaHan).sort(sapTheo('han')), giaHan: p.filter(x => x.giaHan),
    phongNay: pg.filter(x => (x.trangThai === 'Đã đăng ký' && x.muon < +cong(new Date().setHours(0, 0, 0, 0), 1) && x.tra > new Date().setHours(0, 0, 0, 0)) || chuaNhanPhong(x)).sort(sapTheo('muon')),
    phongToi: pg.filter(x => x.trangThai === 'Đã đăng ký' && x.muon >= +cong(dauNgay(Date.now()), 1)).sort(sapTheo('muon')),
    suCo: D.quanLy.suCo.filter(s => s.trangThai !== 'Đã xử lý') };
}
/** Cột theo ngày: hai loại đứng cạnh nhau, rê hoặc chạm để xem số. */
function cotNgay(ds) {
  const m = Math.max(4, ...ds.map(d => Math.max(d.tb, d.ph))), moc = Math.ceil(m / 2), cao = n => n / (moc * 2) * 100;
  return `<div class="bd"><div class="bdTruc"><span>${moc * 2}</span><span>${moc}</span><span>0</span></div><div class="bdCot">${ds.map(d => { const [, th, ng] = d.ngay.split('-'), t = new Date(d.ngay + 'T00:00');
    return `<div tabindex="0" aria-label="${ng}/${th}: ${d.tb} thiết bị, ${d.ph} lượt phim trường"><span class="bdTip"><b>${THU[t.getDay()]} ${ng}/${th}</b>${d.tb} thiết bị<br>${d.ph} lượt phim trường</span><i style="height:${cao(d.tb)}%"></i><i class="ph" style="height:${cao(d.ph)}%"></i><em>${ng}</em></div>`; }).join('')}</div></div>`;
}
/* Tab "Tuần, tháng": số của một kỳ, so với kỳ liền trước. Kỳ đang chạy thì so đúng từng ấy ngày của kỳ trước. */
let tabTq = 'nay', loaiKy = 'tuan', luiKy = 0, kyNho = {};
function khoangKy(loai, lui) {
  const nay = dauNgay(Date.now()), d = new Date(nay), thu2 = +cong(nay, -((d.getDay() + 6) % 7)), dau1 = n => loai === 'tuan' ? +cong(thu2, -7 * n) : +new Date(d.getFullYear(), d.getMonth() - n, 1);
  const tu = dau1(lui), het = dau1(lui - 1), den = lui ? het : +cong(nay, 1), truoc = dau1(lui + 1);
  return { tu, den, het, truoc, truocDen: lui ? tu : Math.min(tu, +cong(truoc, Math.round((den - tu) / 864e5))) };
}
function layKy(tu, den) {
  const ma = tu + '-' + den, c = kyNho[ma] ||= { k: null, luc: 0 };
  if (!c.dang && Date.now() - c.luc > 120000) {
    c.dang = 1; c.loi = 0;
    goi('baoCao', { tu, den }).then(k => { c.k = k; }).catch(err => { c.loi = 1; thongBao(err.message, true); }).finally(() => { c.dang = 0; c.luc = Date.now(); const o = document.getElementById('oKy'); if (o) o.innerHTML = veKy(); });
  }
  return c;
}
function veKy() {
  const r = khoangKy(loaiKy, luiKy), A = layKy(r.tu, r.den), B = layKy(r.truoc, r.truocDen), tuan = loaiKy === 'tuan', d = new Date(r.tu), kh = (a, b) => ngF(a) === ngF(b - 1) ? ngF(a) : ngF(a) + ' – ' + ngF(b - 1);
  const dauKy = `<div class="kyChon"><button class="tron" data-viec="doiKy" data-ma="1" aria-label="${tuan ? 'Tuần trước' : 'Tháng trước'}">‹</button><div><b>${tuan ? ['Tuần này', 'Tuần trước'][luiKy] || kh(r.tu, r.het) : 'Tháng ' + (d.getMonth() + 1) + ' năm ' + d.getFullYear()}</b><span class="mo so">${kh(r.tu, r.den)}</span></div><button class="tron" data-viec="doiKy" data-ma="-1" aria-label="${tuan ? 'Tuần sau' : 'Tháng sau'}" ${luiKy ? '' : 'disabled'}>›</button></div>`;
  if (!A.k || !B.k) return dauKy + (A.loi || B.loi ? rong('loi', 'Chưa tải được số liệu', 'Kiểm tra mạng rồi bấm Tải lại.') : trong('Đang tính số liệu…'));
  const x = A.k, y = B.k, tr = k => k.thietBi.tong, soSanh = (a, b) => a > b ? 'Tăng ' + +(a - b).toFixed(1) : a < b ? 'Giảm ' + +(b - a).toFixed(1) : 'Bằng kỳ trước';
  const o = (h, a, b, ten, mau, phu) => `<div class="kpi ${a ? mau : ''}">${I(h)}<b>${a}</b><span>${ten}</span><small>${phu || soSanh(a, b)}</small></div>`;
  const g = tr(x), ngay = tuan ? D.quanLy.thongKe.ngay.filter(n => { const t = +new Date(n.ngay + 'T00:00'); return t >= r.tu && t < r.den; }) : [], k = (ten, ds) => ds.length ? `<section class="khoi"><h2>${ten}</h2>${cotNgang(ds.slice(0, 5))}</section>` : '';
  const ds = k('Thiết bị mượn nhiều', x.thietBi.topThietBi) + k('Người mượn nhiều', x.thietBi.topNguoi) + k('Phim trường theo đơn vị', x.phong.donVi) + k('Người dùng phim trường nhiều', x.phong.topNguoi);
  return dauKy + `<p class="mo kySo">So với ${kh(r.truoc, r.truocDen)}</p>
    <div class="kpis">${o('phieu', g.phieu, tr(y).phieu, 'Số phiếu mượn', 'lam')}${o('may', g.cai, tr(y).cai, 'Thiết bị cho mượn', 'lam')}${o('tra', g.daTra ? Math.round(g.dungHan / g.daTra * 100) + '%' : '—', 0, 'Trả đúng hạn', g.daTra ? 'lam' : '', g.daTra ? `${g.dungHan} / ${g.daTra} lượt đã trả` : 'Chưa có lượt trả')}${o('phong', x.phong.luot, y.phong.luot, 'Lượt phim trường', 'lam')}${o('gio', x.phong.gio, y.phong.gio, 'Giờ dùng phim trường', 'lam')}${o('loi', x.suCo.tong, y.suCo.tong, 'Sự cố', 'do')}</div>
    ${ngay.length > 1 && ngay.length >= Math.round((r.den - r.tu) / NGAY) ? `<section class="khoi"><div class="dauK"><h2>Từng ngày, theo ngày duyệt</h2><p class="chuThich"><span><i></i>Thiết bị cho mượn</span><span><i class="ph"></i>Lượt phim trường</span></p></div>${cotNgay(ngay)}</section>` : ''}
    ${ds ? `<div class="hai">${ds}</div>` : rong('lich', 'Chưa có lượt mượn nào', 'Bấm mũi tên trái để xem kỳ trước.')}`;
}
TRANG['tong-quan'] = () => {
  const tabs = tab([['nay', 'Hiện tại'], ['ky', 'Tuần, tháng']], tabTq, 'tabTq');
  if (tabTq === 'ky') return dau('Tổng quan', '', '<a class="nut phu" href="#bao-cao">Báo cáo đầy đủ</a><button class="nut phu" data-viec="taiLai">Tải lại</button>') + tabs +
    `<div class="chips kyLoai">${[['tuan', 'Theo tuần'], ['thang', 'Theo tháng']].map(([k, t]) => `<button class="chip" aria-pressed="${k === loaiKy}" data-viec="loaiKy" data-ma="${k}">${t}</button>`).join('')}</div><div id="oKy">${veKy()}</div>`;
  const v = viecCho(), T = D.quanLy.thongKe, han = v.muon.filter(p => homNay(p.han) && !quaHan(p)), caiMuon = v.muon.reduce((n, p) => n + p.mon.reduce((a, m) => a + m.soLuong, 0), 0);
  const kho1 = D.thietBi.filter(t => t.trangThai !== 'Ngừng dùng'), so = f => kho1.reduce((n, t) => n + f(t), 0), tong = so(t => t.soLuong), ra = so(t => t.dangMuon), ngung = so(t => t.ngung), con = Math.max(0, tong - ra - ngung);
  const the = (h, n, ten, phu, link, mau) => `<a href="${link}" class="kpi ${n ? mau : ''}">${I(h)}<b>${n}</b><span>${ten}</span><small>${phu}</small></a>`;
  const viec = [...new Set([...v.tre, ...v.cho, ...v.giaHan, ...han])], tl = n => tong ? n / tong * 100 : 0, tongTb = T.ngay.reduce((n, d) => n + d.tb, 0), tongPh = T.ngay.reduce((n, d) => n + d.ph, 0);
  const nhom = cacNhom().map(n => { const x = kho1.filter(t => t.nhom === n); return [n, x.reduce((a, t) => a + Math.max(0, t.soLuong - t.ngung - t.dangMuon), 0), x.reduce((a, t) => a + t.soLuong, 0)]; });
  const VG = { giao: ['giao', 'mượn'], tra: ['tra', 'trả'], phong: ['phong', 'đăng ký'] };
  return dau('Tổng quan', `${THU[new Date().getDay()]} ${ngDu(Date.now())}, cập nhật lúc ${gioF(D.luc || lucD)}`, '<button class="nut" data-viec="lapPhieu">Lập phiếu tại quầy</button><button class="nut phu" data-viec="taiLai">Tải lại</button>') + tabs +
    `<div class="kpis">${the('phieu', v.cho.length, 'Chờ duyệt', v.cho.length ? 'Cần bạn quyết định' : 'Không có phiếu chờ', '#phieu/cho', 'vang')}${the('may', v.muon.length, 'Phiếu đang mượn', caiMuon + ' thiết bị', '#phieu/muon', 'lam')}${the('tra', han.length, 'Đến hạn hôm nay', 'Cần nhận lại trong ngày', '#phieu/muon', 'lam')}${the('gio', v.tre.length, 'Quá hạn', v.tre.length ? 'Trễ nhất ' + conLai(Date.now() - v.tre[0].han) : 'Mọi người trả đúng hạn', '#phieu/tre', 'do')}${the('phong', v.phongNay.length + v.phongToi.length, 'Lượt phim trường', v.phongNay.length + ' lượt hôm nay, ' + v.phongToi.length + ' lượt sắp tới', '#phong', 'lam')}${the('loi', v.suCo.length, 'Sự cố đang mở', v.suCo.length ? v.suCo.filter(s => s.mucDo === 'Cao').length + ' mức cao' : 'Không có sự cố', '#su-co', 'do')}</div>
    <div class="bang2"><div>
      <section class="khoi"><div class="dauK"><h2>Cần xử lý</h2>${viec.length > 6 ? `<a href="#phieu">Xem cả ${viec.length} phiếu</a>` : ''}</div>${viec.length ? `<ul class="ds">${viec.slice(0, 6).map(dongPhieu).join('')}</ul>` : rong('duyet', 'Không còn phiếu nào cần xử lý', 'Phiếu mới, đến hạn hoặc quá hạn sẽ hiện ở đây.')}</section>
      <section class="khoi"><div class="dauK"><h2>14 ngày qua</h2><p class="chuThich"><span><i></i>Thiết bị cho mượn: ${tongTb}</span><span><i class="ph"></i>Lượt phim trường: ${tongPh}</span></p></div>${cotNgay(T.ngay)}</section>
      <section class="khoi"><div class="dauK"><h2>Hoạt động gần đây</h2><a href="#phieu/lichSu">Lịch sử</a></div>${T.gan.length ? `<ul class="ds nho">${T.gan.map(g => `<li><span class="anh hinh1">${I(VG[g.viec][0])}</span><div class="giua1"><p><b translate="no">${e(g.ten)}</b> ${VG[g.viec][1]} ${e(g.gi)}</p><p class="mo so">${luc(g.luc)} · ${e(g.ma)}</p></div></li>`).join('')}</ul>` : rong('gio', 'Chưa có hoạt động', 'Có người mượn, trả hoặc đăng ký phòng là hiện ở đây.')}</section>
    </div><div>
      <section class="khoi"><div class="dauK"><h2>Phim trường hôm nay</h2><a href="#phong">Xem lịch</a></div>${trucNgay(dauNgay(Date.now()))}${v.phongNay.length ? `<ul class="ds nho">${v.phongNay.map(dongPhong).join('')}</ul>` : '<p class="mo" style="margin-top:10px">Chưa có ai đặt phòng hôm nay.</p>'}${v.phongToi.length ? `<h3 style="margin:16px 0 0">Sắp tới</h3><ul class="ds nho">${v.phongToi.slice(0, 4).map(dongPhong).join('')}</ul>` : ''}</section>
      <section class="khoi"><div class="dauK"><h2>Kho thiết bị</h2><a href="#kho">Mở kho</a></div><p class="khoLon"><b>${con}</b> / ${tong} cái đang trong kho</p>
        <div class="chong" role="img" aria-label="Trong kho ${con}, đang mượn ${ra}, tạm ngưng ${ngung}"><i style="width:${tl(con)}%"></i><i class="ra" style="width:${tl(ra)}%"></i><i class="ngung" style="width:${tl(ngung)}%"></i></div>
        <p class="chuThich"><span><i></i>Trong kho ${con}</span><span><i class="ra"></i>Đang mượn ${ra}</span><span><i class="ngung"></i>Tạm ngưng ${ngung}</span></p>
        <ul class="nhomKho">${nhom.map(([n, c, t]) => `<li><span>${e(n)}</span><i><u style="width:${t ? c / t * 100 : 0}%"></u></i><b class="so">${c}/${t}</b></li>`).join('')}</ul></section>
      <section class="khoi"><div class="dauK"><h2>Mượn nhiều, 90 ngày</h2><a href="#bao-cao">Báo cáo</a></div>${T.top.length ? cotNgang(T.top) : '<p class="mo">Chưa có lượt mượn nào để xếp hạng.</p>'}</section>
    </div></div>`;
};
const tab = (ds, dang, viec) => `<div class="tab" role="tablist">${ds.map(([k, t, n]) => `<button role="tab" aria-selected="${k === dang}" data-viec="${viec}" data-ma="${k}">${t}${n === undefined ? '' : ' (' + n + ')'}</button>`).join('')}</div>`;
TRANG['phieu'] = () => {
  const v = viecCho();
  return dau('Phiếu thiết bị', '', '<button class="nut" data-viec="lapPhieu">Lập phiếu tại quầy</button>') +
    `<section class="khoi">${tab([['cho', 'Chờ duyệt', v.cho.length], ['muon', 'Đang mượn', v.muon.length], ['tre', 'Quá hạn', v.tre.length], ['lichSu', 'Lịch sử']], tabPhieu, 'tabPhieu')}
    ${tabPhieu === 'lichSu' ? khoiLichSu('thietBi') : danhSach(v[tabPhieu] || [], dongPhieu, 'Không có phiếu nào.')}</section>`;
};
TRANG['phong'] = () => {
  const v = viecCho(), toi = v.phongToi;
  return dau('Phim trường', 'Đăng ký không trùng giờ là được ghi nhận ngay.', '<button class="nut" data-viec="lapPhong">Đăng ký phòng hộ</button>') +
    `<section class="khoi">${tab([['nay', 'Hôm nay', v.phongNay.length], ['toi', 'Sắp tới', toi.length], ['lichSu', 'Lịch sử']], tabPhong, 'tabPhong')}
    ${tabPhong === 'lichSu' ? khoiLichSu('phong') : danhSach(tabPhong === 'nay' ? v.phongNay : toi, dongPhong, 'Không có lượt mượn phòng.')}</section>` + khoiLich();
};
const KY = [['7', '7 ngày qua'], ['30', '30 ngày qua'], ['90', '3 tháng qua'], ['365', '1 năm qua'], ['0', 'Tất cả']];
const tuKy = k => Number(k) ? +cong(dauNgay(Date.now()), -Number(k)) : 0;
let kyLs = '30';
function khoiLichSu(loai) {
  if (!lsLuu || lsLuu.loai !== loai) lsLuu = { loai, tu: tuKy(kyLs), den: +cong(dauNgay(Date.now()), 400), ds: null };
  if (!lsLuu.ds) taiLichSu();
  return `<div class="loc"><input type="search" id="timLs" placeholder="Tìm tên, mã, thiết bị" aria-label="Tìm trong lịch sử" value="${e(document.getElementById('timLs')?.value || '')}"><select id="kyLs" aria-label="Khoảng thời gian">${KY.map(([k, t]) => `<option value="${k}"${k === kyLs ? ' selected' : ''}>${t}</option>`).join('')}</select>
    <button class="nut phu" type="button" data-viec="xuatLs">Xuất CSV</button></div><div id="oLs">${veLs()}</div>`;
}
async function taiLichSu() { const l = lsLuu; try { l.ds = (await goi('lichSu', { loai: l.loai, tu: l.tu, den: l.den })).ds; if (l === lsLuu) { const o = document.getElementById('oLs'); if (o) o.innerHTML = veLs(); } } catch (err) { thongBao(err.message, true); } }
function locLs() { const q = khongDau(document.getElementById('timLs')?.value || ''); return lsLuu.ds.filter(p => !q || khongDau([p.phieu, p.ma, p.tenTb, p.hoTen, p.maSo, p.email, p.lyDo, p.mucDich].join(' ')).includes(q)); }
function veLs() {
  if (!lsLuu.ds) return trong('Đang tải lịch sử…');
  const ds = locLs();
  if (!ds.length) return trong('Không có lượt nào trong khoảng này.');
  const anh = p => p.anhTra ? p.anhTra.split(',').map((a, i) => `<button class="nut phu nho" data-viec="xemAnh" data-ma="${e(a)}">Ảnh ${i + 1}</button>`).join(' ') : '';
  const ph = lsLuu.loai === 'phong';
  return `<p class="mo">${ds.length} dòng${ds.length > 300 ? ', hiện 300 dòng đầu. Xuất CSV để xem đủ.' : ''}</p>` + bang([['Mã'], [ph ? 'Thời gian' : 'Thiết bị'], ['Người mượn'], [ph ? 'Nội dung' : 'Mượn, trả'], ['Trạng thái'], ['Khi trả']], ds.slice(0, 300).map(p => ph
    ? [e(p.ma), doan(p.muon, p.tra), `${e(p.hoTen)}<div class="mo">${e(p.maSo)} · ${e(p.donVi)}</div>`, e(p.lyDo), nhanPhong(p), `${e(p.tinhTrangTra)}<div class="mo">${e(p.ghiChuTra)}</div>${anh(p)}`]
    : [e(p.phieu), e(p.tenTb) + (p.soLuong > 1 ? ' × ' + p.soLuong : ''), `${e(p.hoTen)}<div class="mo">${e(p.maSo)}</div>`, `${luc(p.lucGiao || p.nhan)}<div class="mo">${p.lucTra ? 'Trả ' + luc(p.lucTra) : 'Hạn ' + luc(p.han)}</div>`, nhanPhieu(p), `${e(p.tinhTrangTra)}<div class="mo">${e(p.ghiChuTra)}</div>${anh(p)}`]));
}
function csv(ten, dong) {
  const o = v => { v = String(v ?? ''); if (/^0\d+$/.test(v)) return '"=""' + v + '"""';   // số điện thoại, mã số: Excel không cắt số 0 đầu
    if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + dong.map(r => r.map(o).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = ten + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const tg = t => t ? ngDu(t) + ' ' + gioF(t) : '';

let locKho = { q: '', n: '', tt: '' };
TRANG['kho'] = () => {
  const s = k => D.thietBi.filter(t => t.trangThai !== 'Ngừng dùng').reduce((x, t) => x + t[k], 0), thieu = D.thietBi.filter(t => !t.anh && t.trangThai !== 'Ngừng dùng').length;
  return dau('Kho thiết bị', `${D.thietBi.length} mục, ${s('soLuong')} cái. Đang cho mượn ${s('dangMuon')}, tạm ngưng ${s('ngung')}.`, D.toi.quanTri ? '<button class="nut" data-viec="suaTb" data-ma="">Thêm thiết bị</button><button class="nut phu" data-viec="themNhieu">Dán từ Excel</button>' : '') +
    (thieu ? `<p class="canh">Còn ${thieu} thiết bị chưa có ảnh. Bấm vào ô hình ở đầu dòng để chụp hoặc chọn ảnh. <button class="chuNut" data-viec="locThieuAnh">Chỉ xem thiết bị thiếu ảnh</button></p>` : '') +
    `<section class="khoi"><div class="loc"><input type="search" id="timKho" placeholder="Tìm tên hoặc mã" aria-label="Tìm trong kho" value="${e(locKho.q)}"><select id="nhomKho" aria-label="Nhóm"><option value="">Tất cả nhóm</option>${chon(cacNhom(), locKho.n)}</select>
    <select id="ttKho" aria-label="Tình trạng">${[['', 'Mọi tình trạng'], ['anh', 'Chưa có ảnh'], ['muon', 'Đang cho mượn'], ['ngung', 'Có máy tạm ngưng'], ['Sẵn sàng', 'Sẵn sàng'], ['Cố định tại phòng', 'Cố định tại phòng'], ['Ngừng dùng', 'Ngừng dùng']].map(([k, t]) => `<option value="${k}"${k === locKho.tt ? ' selected' : ''}>${t}</option>`).join('')}</select></div><div id="oKho">${veKho()}</div></section>`;
};
function veKho() {
  const g = (i, k) => { const o = document.getElementById(i); if (o) locKho[k] = o.value; return locKho[k]; }, q = g('timKho', 'q'), n = g('nhomKho', 'n'), tt = g('ttKho', 'tt');
  const ds = timMay(D.thietBi, q).filter(t => (!n || t.nhom === n) && (!tt || (tt === 'muon' ? t.dangMuon : tt === 'ngung' ? t.ngung : tt === 'anh' ? !t.anh : t.trangThai === tt)));
  if (!ds.length) return rong('kho', 'Không có thiết bị phù hợp');
  return bang([['Ảnh'], ['Thiết bị'], ['Nhóm'], ['Tổng', 1], ['Đang mượn', 1], ['Tạm ngưng', 1], ['Còn', 1], ['Tình trạng'], ['']], ds.map(t => [
    `<label class="anhNut" title="Đổi ảnh">${anhTb(t, 160)}<input type="file" accept="image/*" data-anh="${t.ma}" aria-label="Đổi ảnh ${e(t.ten)}"></label>`,
    `<b>${e(t.ten)}</b><div class="mo">${e(t.ma)}${t.maTaiSan ? ' · ' + e(t.maTaiSan) : ''}${t.donVi ? ' · ' + e(t.donVi) : ''}</div>`, e(t.nhom), t.soLuong, t.dangMuon, t.ngung, `<b>${Math.max(0, t.soLuong - t.ngung - t.dangMuon)}</b>`, nhan(t.trangThai, t.trangThai === 'Sẵn sàng' ? 'xanh' : ''), D.toi.quanTri ? nut('suaTb', t.ma, 'Sửa', 1) : '']));
}
async function doiAnhTb(o) {
  const tep = o.files[0], ma = o.dataset.anh, l = o.closest('.anhNut'); if (!tep) return;
  l.classList.add('dangTaiAnh');
  try { await goi('luuAnhTb', { ma, anh: await nenAnh(tep, 800).catch(() => { throw new Error('Không đọc được ảnh. Hãy chọn ảnh JPG hoặc PNG.'); }) }); thongBao('Đã lưu ảnh.'); const k = document.getElementById('oKho'); if (k) k.innerHTML = veKho(); }
  catch (err) { l.classList.remove('dangTaiAnh'); thongBao(err.message, true); }
}
TRANG['su-co'] = () => {
  const ds = D.quanLy.suCo.slice().sort((a, b) => (a.trangThai === 'Đã xử lý') - (b.trangThai === 'Đã xử lý') || b.lucBao - a.lucBao);
  return dau('Sự cố và bảo trì', 'Gồm sự cố đang mở và đã xử lý trong 30 ngày.', '<button class="nut" data-viec="baoSuCo">Báo sự cố</button>') + `<section class="khoi">${danhSach(ds, s =>
    `<li><div><div class="hang" style="justify-content:flex-start">${nhan(s.trangThai, { 'Mới': 'vang', 'Đang xử lý': 'lam', 'Đã xử lý': 'xanh' }[s.trangThai])}<span class="mo so">${e(s.ma)} · mức ${e(s.mucDo.toLowerCase())} · ${luc(s.lucBao)}</span></div><p class="chinh">${e(s.tenTb)}</p><p>${kd(s.moTa)}</p>
    <p class="mo">${[s.phieu && 'Lượt ' + s.phieu, s.soLuong && 'Tạm ngưng ' + s.soLuong + ' cái', s.ketQua && 'Kết quả: ' + s.ketQua, s.chiPhi && 'Chi phí ' + s.chiPhi.toLocaleString('vi') + 'đ'].filter(Boolean).map(e).join(' · ')}</p></div><div class="hang">${s.trangThai === 'Đã xử lý' ? '' : nut('xuLySuCo', s.ma, 'Xử lý')}</div></li>`, 'Không có sự cố nào.')}</section>`;
};
TRANG['nguoi-dung'] = () => {
  if (!nguoi) goi('dsNguoiDung').then(k => { nguoi = k.ds; const o = document.getElementById('oNguoi'); if (o) o.innerHTML = veNguoi(); }).catch(err => thongBao(err.message, true));
  return dau('Người mượn', 'Người mượn tự có tên ở đây khi đăng nhập Google lần đầu.') + `<section class="khoi"><div class="loc"><input type="search" id="timNguoi" placeholder="Tìm tên, mã số, email" aria-label="Tìm người dùng"><select id="locNguoi" aria-label="Lọc"><option value="">Tất cả</option><option value="khoa">Đang bị khóa mượn</option><option value="trung">Trùng thông tin</option><option>Sinh viên</option><option>Giảng viên</option><option>Nhân viên</option></select></div><div id="oNguoi">${veNguoi()}</div></section>`;
};
function veNguoi() {
  if (!nguoi) return trong('Đang tải danh sách…');
  const q = khongDau(document.getElementById('timNguoi')?.value || ''), l = document.getElementById('locNguoi')?.value || '';
  const ds = nguoi.filter(n => (!q || khongDau([n.hoTen, n.maSo, n.email, n.lop].join(' ')).includes(q)) && (!l || (l === 'khoa' ? n.khoa : l === 'trung' ? n.trung : n.loai === l)));
  if (!ds.length) return trong('Không có người dùng phù hợp.');
  return `<p class="mo">${ds.length} người${ds.length > 300 ? ', hiện 300 người đầu' : ''}</p>` + bang([['Người mượn'], ['Liên hệ'], ['Lớp, đơn vị'], ['Lượt mượn', 1], ['']], ds.slice(0, 300).map(n => [`<b>${e(n.hoTen)}</b><div class="mo">${e(n.maSo)} · ${e(n.loai)}</div>`, `${e(n.email)}<div class="mo">${e(n.sdt)}</div>`, e([n.lop, n.donVi].filter(Boolean).join(' · ')), n.soLan,
    (n.khoa ? nhan('Đã khóa', 'do') + `<div class="mo">${e(n.lyDoKhoa)}</div>` : '') + nut('khoaMuon', n.email, n.khoa ? 'Mở khóa' : 'Khóa mượn', 1) + (n.trung ? `<div class="mo">Trùng mã số hoặc số điện thoại</div>${D.toi.quanTri ? nut('gopNguoi', n.email, 'Gộp hồ sơ', 1) : ''}` : '')]));
}
let bcTu = null, bcDen = null, kyBc = '6';
TRANG['bao-cao'] = () => {
  if (bcTu === null) { const d = new Date(), k = Number(kyBc); bcTu = k ? +new Date(d.getFullYear(), d.getMonth() - k + 1, 1) : 0; bcDen = +new Date(d.getFullYear(), d.getMonth() + 1, 1); }
  if (!bcLuu) goi('baoCao', { tu: bcTu, den: bcDen }).then(k => { bcLuu = k; const o = document.getElementById('oBc'); if (o) o.innerHTML = veBc(); }).catch(err => thongBao(err.message, true));
  return dau('Báo cáo', '', `<select id="kyBc" class="gon" aria-label="Khoảng thời gian">${[['1', 'Tháng này'], ['3', '3 tháng'], ['6', '6 tháng'], ['12', '12 tháng'], ['0', 'Tất cả']].map(([k, t]) => `<option value="${k}"${k === kyBc ? ' selected' : ''}>${t}</option>`).join('')}</select><button class="nut phu" data-viec="xuatBc">Xuất CSV</button>`) + `<div id="oBc">${veBc()}</div>`;
};
const cotNgang = (ds, khong) => { if (!ds.length) return trong(khong || 'Chưa có dữ liệu.'); const m = Math.max(...ds.map(x => x[1])); return `<div class="cot">${ds.map(([k, n]) => `<span>${e(k)}</span><i style="width:${n / m * 100}%"></i><b>${n}</b>`).join('')}</div>`; };
const thangDs = o => Object.keys(o).sort().map(k => ['Tháng ' + Number(k.slice(5)) + '/' + k.slice(0, 4), o[k]]);
function veBc() {
  if (!bcLuu) return trong('Đang tính báo cáo…');
  const t = bcLuu.thietBi, g = t.tong, p = bcLuu.phong, s = bcLuu.suCo, o = (n, c) => `<div><b>${n}</b><span>${c}</span></div>`, k = (h, n) => `<section class="khoi"><h2>${h}</h2>${n}</section>`;
  return `<h2 style="margin:4px 0 10px">Thiết bị</h2><div class="soLieu">${o(g.phieu, 'phiếu đã mượn')}${o(g.cai, 'thiết bị cho mượn')}${o(g.daTra ? Math.round(g.dungHan / g.daTra * 100) + '%' : '—', 'trả đúng hạn')}${o(g.quaHan, 'món đang quá hạn')}${o(s.tong, 'sự cố')}${o(s.chiPhi.toLocaleString('vi') + 'đ', 'chi phí sửa chữa')}</div>
    <div class="hai">${k('Lượt mượn theo tháng', cotNgang(thangDs(t.thang)))}${k('Thiết bị mượn nhiều', cotNgang(t.topThietBi))}${k('Người mượn nhiều', cotNgang(t.topNguoi))}${k('Mục đích mượn', cotNgang(t.mucDich))}</div>
    <h2 style="margin:26px 0 10px">Phim trường</h2><div class="soLieu">${o(p.luot, 'lượt mượn phòng')}${o(p.gio, 'giờ sử dụng')}${o(p.huy, 'lượt hủy hoặc bị từ chối')}${o(p.diem ?? '—', 'điểm hài lòng (trên 5)')}</div>
    <div class="hai">${k('Lượt phòng theo tháng', cotNgang(thangDs(p.thang)))}${k('Theo đơn vị', cotNgang(p.donVi))}</div>`;
}
TRANG['cau-hinh'] = () => dau('Cấu hình', 'Quy định mượn và thông báo. Các mục này cũng nằm trong trang Cấu hình của Google Sheet.') +
  `<form class="khoi" id="formCh" style="max-width:720px">${D.cauHinhDayDu.map(c => `<label class="o">${e(c.nhan)}${['mucDich', 'dsDonVi', 'dsNhom'].includes(c.khoa) ? `<textarea name="${c.khoa}">${e(c.giaTri)}</textarea>` : `<input name="${c.khoa}" value="${e(c.giaTri)}" ${c.khoa === 'clientId' ? 'disabled' : ''}>`}</label>`).join('')}<button class="nut">Lưu cấu hình</button></form>
  <section class="khoi" style="max-width:720px;margin-top:16px"><h2>Sao lưu</h2><p style="margin:8px 0 12px">Mỗi ngày lúc 2 giờ sáng, toàn bộ dữ liệu được chép thành tệp Excel vào thư mục du-lieu/sao-luu trên Drive, giữ 45 bản gần nhất. Sao lưu lỗi thì hệ thống gửi email báo.</p><p style="margin-bottom:12px"><b>Bản gần nhất: ${D.saoLuuCuoi ? luc(D.saoLuuCuoi) : 'chưa ghi nhận'}</b></p><button class="nut phu" type="button" data-viec="saoLuuNgay">Sao lưu ngay</button></section>`;

let phanNd = 'Mượn Studio';
const PHAN_ND = ['Mượn Studio', 'Mượn thiết bị', 'Nội quy Studio', 'Giảng viên phụ trách'];
TRANG['noi-dung'] = () => {
  const hd = phanNd === 'Hỏi đáp', ds = D.noiDungGoc.filter(x => x.phan === phanNd).sort((a, b) => a.thuTu - b.thuTu), an = x => /^k/i.test(x.hien) ? nhan('Đang ẩn') : '';
  return dau('Nội dung', 'Sửa ở đây, mọi trang và email đổi theo. Đổi nội quy thì tăng Phiên bản trong Cấu hình.', hd ? '<button class="nut" data-viec="suaHoiDap" data-ma="">Thêm câu hỏi</button>' : '<button class="nut" data-viec="suaNd" data-ma="">Thêm mục</button>') +
    tab([...PHAN_ND, 'Hỏi đáp'].map(p => [p, NoiDung.tenPhan(p)]), phanNd, 'tabNd') + `<section class="khoi" translate="no">${hd
      ? danhSach(D.hoiDap, h => `<li><div>${an(h)}<p class="chinh">${e(h.cauHoi)}</p><p class="mo">${e(h.traLoi)}</p></div><div class="hang">${nut('suaHoiDap', h.ma, 'Sửa', 1)}</div></li>`, 'Chưa có câu hỏi nào.')
      : danhSach(ds, d => `<li><div>${an(d)}<p class="chinh">${e(d.tieuDe)} ${d.nhan ? nhan(d.nhan, 'vang') : ''}</p><p class="mo" style="white-space:pre-line">${e(d.cacY.split('\n').map(y => y.split('||')[0].trim()).join('\n'))}</p></div><div class="hang">${nut('suaNd', d.ma, 'Sửa', 1)}</div></li>`, 'Chưa có mục nào.')}</section>`;
};
TRANG['huong-dan'] = () => dau('Hướng dẫn và nội quy', D.toi.daDoc ? 'Bạn đã xác nhận nội quy bản ' + e(D.noiDung.so.phienBan) + '.' : '') + (D.toi.daDoc ? ''
  : `<section class="khoi xn"><div><h2>Xác nhận đã đọc nội quy</h2><p class="mo">Chỉ một lần, trước buổi đầu dùng phòng. Bản đầy đủ gửi về email.</p></div>${nut('xacNhanDoc', '', 'Tôi đã đọc và cam kết thực hiện nội quy')}</section>`) + '<div id="oNd"></div>';
let locGy = 'Mới';
const MAU_GY = { 'Mới': 'vang', 'Cần sửa': 'lam', 'Đã sửa': 'xanh' };
TRANG['gop-y'] = () => {
  const ds = D.gopY.filter(g => g.trangThai === locGy).sort((a, b) => b.luc - a.luc), dem = t => D.gopY.filter(g => g.trangThai === t).length;
  return dau('Góp ý của người dùng', 'Duyệt từng góp ý. Khi muốn sửa một lượt, gom các góp ý “Cần sửa” vào thư mục dự án rồi yêu cầu sửa.', '<button class="nut" data-viec="xuatGopY">Gom góp ý cần sửa</button>') +
    `<div class="tab" role="tablist">${['Mới', 'Cần sửa', 'Không sửa', 'Đã sửa'].map(t => `<button role="tab" aria-selected="${t === locGy}" data-viec="tabGy" data-ma="${t}">${t} (${dem(t)})</button>`).join('')}</div>
    <section class="khoi">${danhSach(ds, g => `<li><div><div class="hang" style="justify-content:flex-start">${nhan(g.trangThai, MAU_GY[g.trangThai])}<span class="mo so">${e(g.ma)} · ${luc(g.luc)}</span></div><p class="chinh">${e(g.phan)}</p><p translate="no" style="white-space:pre-wrap;overflow-wrap:anywhere">${e(g.noiDung)}</p><p class="mo">${[g.hoTen + (g.email !== g.hoTen ? ' (' + g.email + ')' : ''), g.noi, g.ghiChu && 'Ghi chú: ' + g.ghiChu].filter(Boolean).map(e).join(' · ')}</p></div>
      <div class="hang">${locGy === 'Cần sửa' ? nut('gyDaSua', g.ma, 'Đã sửa xong') : locGy !== 'Đã sửa' ? nut('gyCanSua', g.ma, 'Cần sửa') : ''}${locGy === 'Mới' || locGy === 'Cần sửa' ? nut('gyKhong', g.ma, 'Không sửa', 1) : ''}</div></li>`, 'Không có góp ý nào ở mục này.')}</section>`;
};
const duyetGy = (ma, trangThai, tieu, nhanNut) => moHop(tieu + ' ' + ma, `<p style="margin-bottom:12px">${e(D.gopY.find(g => g.ma === ma).noiDung)}</p><label class="o">Ghi chú <small>(không bắt buộc)</small><textarea name="ghiChu" maxlength="500">${e(D.gopY.find(g => g.ma === ma).ghiChu)}</textarea></label>`, nhanNut, (f, n) => lam(n, 'duyetGopY', { ma, trangThai, ghiChu: f.ghiChu }, 'Đã chuyển ' + ma + ' sang “' + trangThai + '”.'));
const PHAN_GY = ['Lượt của tôi', 'Mượn thiết bị', 'Mượn phim trường', 'Hướng dẫn', 'Trợ lý', 'Email thông báo', 'Trang giới thiệu', 'Trang quản lý', 'Khác'];
function moGopY() {
  const dang = document.querySelector('.muc[aria-current]')?.dataset.t || '', phan = ADMIN ? 'Trang quản lý' : dang === 'Phim trường' ? 'Mượn phim trường' : dang;
  moHop('Góp ý cho trang', `<label class="o">Phần muốn góp ý<select name="phan">${chon(PHAN_GY, phan)}</select></label><label class="o">Nội dung<textarea name="noiDung" required minlength="5" maxlength="1500" placeholder="Chỗ nào khó dùng, bị lỗi hoặc cần thêm?"></textarea></label><p class="mo">Góp ý được lưu kèm tên bạn, thời gian và loại thiết bị đang dùng.</p>`, 'Gửi góp ý',
    (f, n) => lam(n, 'gopY', { ...f, noi: (ADMIN ? 'admin' : 'muon') + ' › ' + dang + ' · ' + (innerWidth < 768 ? 'điện thoại' : 'máy tính') + ' ' + innerWidth + '×' + innerHeight }, k => 'Đã ghi nhận góp ý ' + k.ma + '. Cảm ơn bạn.'));
}
let taiKhoan = null;
TRANG['tai-khoan'] = () => {
  if (!taiKhoan) goi('dsTaiKhoan').then(k => { taiKhoan = k.ds; const o = document.getElementById('oTk'); if (o) o.innerHTML = veTk(); }).catch(err => thongBao(err.message, true));
  return dau('Tài khoản quản lý', 'Quản trị làm được mọi việc. Trực kho duyệt, nhận lại, xử lý sự cố và xem báo cáo.', '<button class="nut" data-viec="suaTk" data-ma="">Thêm tài khoản</button>') + `<section class="khoi" id="oTk">${veTk()}</section>`;
};
const veTk = () => !taiKhoan ? trong('Đang tải…') : `<ul class="ds">${taiKhoan.map(t => `<li><div><p class="chinh">${e(t.hoTen)} <span class="mo">${e(t.ten)}</span></p><p class="mo">${e(t.quyen)}${t.vao ? ' · vào lần cuối ' + luc(t.vao) : ' · chưa đăng nhập'}${t.khoa ? ' · đang khóa' : ''}${t.phaiDoi ? ' · chưa đổi mật khẩu ban đầu' : ''}</p></div><div class="hang">${nut('suaTk', t.ten, 'Sửa', 1)}</div></li>`).join('')}</ul>`;

/* ---------- khung trang, điều hướng ---------- */
const HINH = { hoi: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>', gop: '<path d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 17h-8l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 4zm3 4v1.8h10V8zm0 3.6v1.8h6.5v-1.8z"/>' };
const lienHe = () => { const l = (D && D.noiDung || NoiDung.goc()).so.lienHe; return { l, sdt: (l.match(/0[\d .]{8,}/) || ['0971367503'])[0].replace(/\D/g, ''), ten: (l.match(/(?:Thầy|Cô|Anh|Chị)\s+\p{L}+/u) || ['Thầy Kiệt'])[0] }; };
const ZALO = () => { const { l, sdt } = lienHe(); return `<a class="zalo" href="https://zalo.me/${sdt}" target="_blank" rel="noopener" title="Liên hệ Zalo ${e(l)}" aria-label="Liên hệ Zalo ${e(l)}"><b aria-hidden="true">Zalo</b><span>Liên hệ quản lý</span></a>`; };
const NOI = () => `<div class="noi"><button class="moNoi" data-viec="hoTro" aria-expanded="false" aria-label="Hỗ trợ: hỏi trợ lý, Zalo, góp ý"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.500 3 2.500 6.500 2.500 11c0 2.500 1.200 4.700 3.200 6.100L5 21l4.200-2.300c.9.200 1.800.3 2.800.3 5.500 0 9.500-3.500 9.500-8S17.500 3 12 3zM8 12.300a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600zm4 0a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600zm4 0a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600z"/></svg></button>${ADMIN ? '' : `<button class="noiLoi" data-viec="baoSuCo" title="Báo sự cố" aria-label="Báo sự cố: thiết bị hoặc phòng bị hỏng"><b aria-hidden="true">!</b></button>`}<button data-viec="gopY" title="Góp ý cho trang" aria-label="Góp ý cho trang"><svg viewBox="0 0 24 24" aria-hidden="true">${HINH.gop}</svg><span>Góp ý</span></button>${ADMIN ? '' : ZALO()}<button class="chinhNoi" data-viec="troLy" title="Hỏi trợ lý" aria-label="Hỏi trợ lý"><svg viewBox="0 0 24 24" aria-hidden="true">${HINH.hoi}</svg><span>Hỏi trợ lý</span></button></div>`;
const HINH_MUC = { 'cua-toi': 'nha', 'muon-thiet-bi': 'may', 'muon-studio': 'lich', 'huong-dan': 'sach', 'tong-quan': 'bang', phieu: 'phieu', phong: 'phong', kho: 'kho', 'su-co': 'loi', 'nguoi-dung': 'nguoi', 'bao-cao': 'cot', 'gop-y': 'gop', 'noi-dung': 'but', 'tai-khoan': 'khoa', 'cau-hinh': 'chinh' };
const MUC_ADMIN = [['tong-quan', 'Tổng quan'], ['phieu', 'Phiếu thiết bị'], ['phong', 'Phim trường'], ['kho', 'Kho thiết bị'], ['su-co', 'Sự cố'], ['nguoi-dung', 'Người mượn'], ['bao-cao', 'Báo cáo']];
const MUC_QT = [['gop-y', 'Góp ý'], ['noi-dung', 'Nội dung'], ['tai-khoan', 'Tài khoản'], ['cau-hinh', 'Cấu hình']];
const MUC_MUON = [['cua-toi', 'Lượt của tôi'], ['muon-thiet-bi', 'Mượn thiết bị'], ['muon-studio', 'Phim trường'], ['huong-dan', 'Hướng dẫn']];
/* Chữ đang gõ trong phiếu được giữ lại khi trang vẽ lại hoặc khi sang mục khác rồi quay về (ví dụ bấm xem nội quy). Gửi xong mới bỏ. */
const nhap = {}, boNhap = new Set(), FORM_GIU = ['formPhong', 'formMuon', 'formCh'], O_TIM = ['timNguoi', 'timKho'];
function catNhap() {
  FORM_GIU.forEach(id => { const f = document.getElementById(id); if (boNhap.has(id)) delete nhap[id]; else if (f) nhap[id] = [...f.elements].filter(o => o.name && !['hidden', 'file', 'submit', 'button'].includes(o.type)).map(o => [o.name, o.type === 'checkbox' ? o.checked : o.value]); });
  boNhap.clear();
  O_TIM.forEach(id => { const o = document.getElementById(id); nhap[id] = o && o.value ? document.body.dataset.muc + '|' + o.value : ''; });
}
function traNhap() {
  FORM_GIU.forEach(id => { const f = document.getElementById(id); if (f && nhap[id]) nhap[id].forEach(([ten, gt]) => { const o = f.elements[ten]; if (!o || o.length && !o.options) return; if (o.type === 'checkbox') o.checked = gt; else if (gt !== '' && (!o.options || [...o.options].some(x => x.value === gt))) o.value = gt; }); });
  O_TIM.forEach(id => { const o = document.getElementById(id), [muc, ...gt] = (nhap[id] || '').split('|'); if (o && gt.length && muc === document.body.dataset.muc) { o.value = gt.join('|'); o.dispatchEvent(new Event('input', { bubbles: true })); } });
}
/** Màn hình hẹp: lịch tuần cuộn ngang tới cột hôm nay. */
function cuonLichNay() { const n = document.querySelector('.lich .th.nay'), c = n?.closest('.cuon'); if (c && c.scrollWidth > c.clientWidth) c.scrollLeft = n.offsetLeft - 52; }
function ve() {
  catNhap();
  if (!D) return veVao();
  if (D.toi.phaiDoi) return veDoiMk();
  if (!D.toi.duHoSo) return veHoSo();
  const muc = ADMIN ? (D.toi.quanTri ? [...MUC_ADMIN, ...MUC_QT] : MUC_ADMIN) : MUC_MUON;
  let [r, con] = location.hash.slice(1).split('/'), moGop = r === 'gop-y' && !ADMIN;
  if (moGop) history.replaceState(null, '', '#' + muc[0][0]);   // link góp ý từ trang giới thiệu
  if (!muc.some(m => m[0] === r)) r = muc[0][0];
  if (r === 'phieu' && con) { tabPhieu = ['cho', 'muon', 'tre', 'lichSu'].includes(con) ? con : 'cho'; history.replaceState(null, '', '#phieu'); }
  const v = ADMIN ? viecCho() : null, dem = v ? { 'gop-y': (D.gopY || []).filter(g => g.trangThai === 'Mới').length, phieu: v.cho.length + v.tre.length, phong: v.phongNay.length, 'su-co': v.suCo.length } : {};
  if (con && (r === 'muon-thiet-bi')) history.replaceState(null, '', '#' + r);
  const m = ([k, t]) => `<a class="muc" href="#${k}" data-t="${t}" ${k === r ? 'aria-current="page"' : ''}>${I(HINH_MUC[k])}<span>${t}</span>${dem[k] ? `<b class="dem">${dem[k]}</b>` : ''}</a>`;
  const ten = D.toi.hoTen.trim(), avt = `<button class="avt" data-viec="toi" aria-label="Tài khoản: ${e(ten)}">${e((ten.split(/\s+/).pop() || '?')[0].toUpperCase())}</button>`, duoiQL = [['tong-quan', 'Tổng quan'], ['phieu', 'Phiếu'], ['phong', 'Phòng'], ['kho', 'Kho']], than = TRANG[r](con);
  app.innerHTML = ADMIN
    ? `<div class="khung"><nav class="ben" aria-label="Mục quản lý"><a class="ten" href="#tong-quan"><img src="../assets/logo-phim-truong-trang.png" alt="Phim trường Lạc Hồng"></a>${MUC_ADMIN.map(m).join('')}${D.toi.quanTri ? '<div class="nhom">Thiết lập</div>' + MUC_QT.map(m).join('') : ''}
      <div class="toi"><b>${e(ten)}</b><span>${e(D.toi.quyen)}<br></span><button data-viec="doiMk">Đổi mật khẩu</button><button data-viec="dangXuat">Đăng xuất</button>${GD.nut()}</div></nav>
      <header class="tren nhoThoi"><a href="#tong-quan"><img src="../assets/logo-phim-truong.png" alt="Phim trường Lạc Hồng"></a>${GD.nut()}${avt}</header><main>${than}</main>
      <nav class="duoi" aria-label="Mục chính">${duoiQL.map(m).join('')}<button class="muc" data-viec="mucThem" ${duoiQL.some(x => x[0] === r) ? '' : 'aria-current="page"'}>${I('them')}<span>Thêm</span></button></nav></div>`
    : `<header class="tren"><a href="../" aria-label="Trang giới thiệu"><img src="../assets/logo-phim-truong.png" alt="Phim trường Lạc Hồng"></a><nav class="ngang" aria-label="Mục chính">${MUC_MUON.map(m).join('')}</nav>${GD.nut()}${avt}</header><main class="giua">${than}</main>`;
  document.body.dataset.muc = r;
  document.querySelector('.tab [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const oNd = document.getElementById('oNd'); if (oNd) { if (con === 'noi-quy') { NoiDung.chon('Nội quy Studio'); history.replaceState(null, '', '#huong-dan'); } NoiDung.ve(oNd, D.noiDung); }
  app.insertAdjacentHTML('beforeend', NOI());
  ganPhim();
  traNhap(); cuonLichNay();
  if (moGop) { moGop = false; moGopY(); }
}
window.addEventListener('hashchange', () => { if (D) { if (hop.open) hop.close(); ve(); window.scrollTo(0, 0); } });

// Khoa, đơn vị chọn trong danh sách cố định (admin › Cấu hình), không gõ tay
const oDonVi = (nhan, u) => { const ds = D.cauHinh?.donVi || []; return `<label class="o">${nhan}<select name="donVi" required><option value="">Chọn trong danh sách</option>${chon(ds, u.donVi)}</select></label>`; };
// Sinh viên: mã, lớp, khoa. Giảng viên, nhân viên: đơn vị, mã nếu có.
const oTheoLoai = (loai, u) => loai === 'Sinh viên'
  ? `<div class="o2"><label class="o">Mã sinh viên<input name="maSo" value="${e(u.maSo)}" required maxlength="10" inputmode="numeric" data-qt="masv" placeholder="123000456" autocomplete="off"><span class="loiO" role="alert"></span></label><label class="o">Mã lớp<input name="lop" value="${e(u.lop)}" required maxlength="12" pattern="(?=.*[0-9])[A-Za-zĐđ0-9.\\-]{4,12}" title="Mã lớp viết liền, ví dụ 23CT111" placeholder="23CT111" autocapitalize="characters" autocomplete="off"></label></div>
  ${oDonVi('Khoa', u)}`
  : `${oDonVi('Khoa / Đơn vị', u)}
  <label class="o">Mã ${loai === 'Nhân viên' ? 'nhân viên' : 'giảng viên'} <small>(không có thì để trống)</small><input name="maSo" value="${e(u.maSo)}" maxlength="20"></label>`;
/* Quy tắc nhập hồ sơ: báo ngay dưới ô, bằng tiếng Việt, kèm ví dụ. Máy chủ kiểm lại giống vậy (tenDung_, sdtDung_, maSvDung_ trong HeThong.gs). */
const QT = {
  sdt: [v => /^0[35789]\d{8}$/.test(v.replace(/^\s*\+84/, '0').replace(/\D/g, '')), 'Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.'],
  ten: [v => /^[\p{L}][\p{L}.'\-]*(\s+[\p{L}][\p{L}.'\-]*)+$/u.test(v.trim()), 'Ghi đủ họ và tên, chỉ gồm chữ. Ví dụ: Nguyễn Văn An.'],
  masv: [v => /^\d{8,10}$/.test(v.trim()), 'Mã sinh viên gồm 9 chữ số, ghi như trên thẻ sinh viên.']
};
function kiemQt(o, hien) { const [dung, loi] = QT[o.dataset.qt], ok = dung(o.value), l = o.parentNode.querySelector('.loiO'); o.setCustomValidity(ok ? '' : loi); if (l && (ok || hien)) l.textContent = ok ? '' : loi; }
const oHoSo = u => `<div class="o2"><label class="o">Bạn là<select name="loai">${chon(['Sinh viên', 'Giảng viên', 'Nhân viên'], u.loai)}</select></label><label class="o">Số điện thoại<input name="sdt" type="tel" value="${e(u.sdt)}" required autocomplete="tel" inputmode="tel" maxlength="15" data-qt="sdt" placeholder="0912345678"><span class="loiO" role="alert"></span></label></div>
  <label class="o">Họ và tên<input name="hoTen" value="${e(u.hoTen)}" required maxlength="80" autocomplete="name" data-qt="ten" placeholder="Nguyễn Văn An"><span class="loiO" role="alert"></span></label>
  <div id="oTheoLoai">${oTheoLoai(u.loai || 'Sinh viên', u)}</div>`;
function veHoSo() {
  app.innerHTML = `<div class="vao" style="padding-top:8vh"><h1>Bổ sung hồ sơ</h1><p>Chỉ cần ghi một lần. Thông tin này dùng để đối chiếu khi giao thiết bị và phòng.</p><form id="formHoSo">${oHoSo(D.toi)}<button class="nut">Lưu và tiếp tục</button> <button class="nut phu" type="button" data-viec="dangXuat">Đăng xuất</button></form></div>`;
}
/** Máy chủ nạp sẵn dữ liệu chung trong lúc người dùng còn đang chọn tài khoản, đăng nhập xong đỡ chờ. */
let lucDanhThuc = 0;
const danhThuc = () => { if (window.THU || Date.now() - lucDanhThuc < 20000) return; lucDanhThuc = Date.now(); fetch(CH.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"viec":"san"}' }).catch(() => {}); };
function veVao() { veVao_(); ganPhim(); }
function veVao_() {
  const logo = '<img class="logo" src="../assets/logo-phim-truong.png" alt="Phim trường Lạc Hồng">';
  delete document.body.dataset.muc;
  danhThuc();
  if (ADMIN) {
    app.innerHTML = `<div class="cong"><div class="congAnh">${CANH}</div><div class="vao">${GD.nut()}${logo}<h1>Trang quản lý</h1><p>Dành cho quản trị và trực kho.</p>
      <form id="formVao"><label class="o">Tên đăng nhập<input name="ten" required autocomplete="username" autocapitalize="none"></label><label class="o">Mật khẩu<span class="mk"><input name="matKhau" type="password" required autocomplete="current-password">${MAT}</span></label><label class="tich"><input type="checkbox" name="nho" ${nhoQL() ? 'checked' : ''}><span>Ghi nhớ đăng nhập trên máy này <small class="mo">(30 ngày, chỉ dùng trên máy riêng)</small></span></label><button class="nut to">Đăng nhập</button></form>
      <p class="duoiVao"><a href="../muon/">Sang trang mượn phim trường và thiết bị</a></p></div></div>`;
    return;
  }
  const san = CH.clientId || window.THU;
  app.innerHTML = `<div class="cong"><div class="congAnh">${CANH}</div><div class="vao">${GD.nut()}${logo}<h1>Mượn phim trường và thiết bị</h1>
    <p>${san ? 'Chọn máy, giữ phòng, theo dõi hạn trả. Đăng nhập một lần bằng Google.' : 'Trang đang được cài đặt, chưa mở đăng nhập. Trong lúc chờ, đăng ký phòng bằng biểu mẫu; cần mượn thiết bị thì nhắn Zalo cho quản lý.'}</p>
    ${san ? TRONG_APP() || '<div id="nutGoogle"><span class="mo">Đang tải nút đăng nhập Google…</span></div><p class="mo" id="choGoogle" hidden>Đang mở cửa sổ Google, thường mất vài giây. Chọn tài khoản xong trang tự vào.</p>' : '<div class="hang"><a class="nut" href="https://docs.google.com/forms/d/e/1FAIpQLSd_K6QKq8PW7napNNeCpgOs9NyGvSUvjiO4_RS1k7Qlh1S6SQ/viewform">Đăng ký phim trường</a></div>'}
    <p class="duoiVao"><a href="../">Trang giới thiệu</a><a href="../rieng-tu/">Quyền riêng tư</a></p></div></div>`;
  app.insertAdjacentHTML('beforeend', `<div class="noi">${ZALO()}</div>`);
  if (CH.clientId && !window.THU) nutGoogle();
}
const XUONG = () => `<header class="tren"><img src="../assets/logo-phim-truong.png" alt=""></header><main class="giua" aria-busy="true"><p class="cho1">${ADMIN ? 'Đang mở trang quản lý…' : 'Đang đăng nhập…'}</p><div class="xuong lon"></div><div class="luoi">${'<div class="xuong"></div>'.repeat(4)}</div></main>`;
const oMk = `<label class="o">Mật khẩu hiện tại<span class="mk"><input type="password" name="cu" required autocomplete="current-password">${MAT}</span></label><label class="o">Mật khẩu mới <small>(ít nhất 8 ký tự)</small><span class="mk"><input type="password" name="moi" required minlength="8" autocomplete="new-password">${MAT}</span></label><label class="o">Nhập lại mật khẩu mới<span class="mk"><input type="password" name="lai" required minlength="8" autocomplete="new-password">${MAT}</span></label>`;
function veDoiMk() {
  app.innerHTML = `<div class="vao"><img src="../assets/logo-phim-truong.png" alt="Phim trường Lạc Hồng"><h1>Đặt mật khẩu mới</h1><p>Mật khẩu ban đầu ai cũng đoán được, vì vậy cần đổi trước khi vào trang quản lý.</p><form id="formDoiMk">${oMk}<button class="nut">Lưu mật khẩu mới</button> <button class="nut phu" type="button" data-viec="dangXuat">Đăng xuất</button></form></div>`;
}
const doiMk = (f, n) => f.moi !== f.lai ? (hop.open ? hop.querySelector('.loiO').textContent = 'Hai lần nhập mật khẩu mới chưa giống nhau.' : thongBao('Hai lần nhập mật khẩu mới chưa giống nhau.', true)) : lam(n, 'doiMatKhau', { cu: f.cu, moi: f.moi }, 'Đã đổi mật khẩu.');
/* Mở link trong Zalo, Facebook: Google không cho đăng nhập ở đó, trang Google hiện trắng. Bỏ hẳn nút Google, chỉ đường sang trình duyệt thật.
 * iPhone: trình duyệt trong ứng dụng không có chữ "Safari/" ở cuối; ứng dụng thêm vào màn hình chính cũng vậy nên phải trừ ra. */
const TRONG_APP = () => {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua);
  if (!/Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|TikTok|musical_ly|; wv\)/i.test(ua) && !(ios && !/Safari\//.test(ua) && !navigator.standalone)) return '';
  const con = /^#[\w\/-]+$/.test(location.hash) ? '?den=' + location.hash.slice(1) : '', l = location.origin + location.pathname + con, khong = l.replace(/^https?:\/\//, ''), ten = ios ? 'Safari' : 'Chrome';
  return `<div class="canh moNgoai"><b>Mở bằng ${ten} để đăng nhập</b><p>Google không cho đăng nhập bên trong Zalo, Facebook.</p>
    <a class="nut to" id="moNgoai" href="${ios ? 'x-safari-https://' + khong : `intent://${khong}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(l)};end`}">Mở bằng ${ten}</a>
    <div id="cachKhac"><p><b>Bấm mà không mở?</b></p><ol><li>Bấm dấu ··· ở góc trên bên phải.</li><li>Chọn mở bằng trình duyệt.</li></ol><button class="nut phu" type="button" data-chep="${e(l)}" data-viec="daChep">Chép link</button></div></div>`;
};
function nutGoogle() {
  if (!document.getElementById('nutGoogle')) return;
  const dung = () => {
    const o = document.getElementById('nutGoogle'), cho = document.getElementById('choGoogle');
    if (!o) return;
    google.accounts.id.initialize({ client_id: CH.clientId, callback: r => { if (!phien) vaoBang(r.credential); }, use_fedcm_for_prompt: true, itp_support: true, context: 'signin' });
    google.accounts.id.renderButton(o, { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'vi', width: 280, click_listener: () => { danhThuc(); cho.hidden = false; } });
    google.accounts.id.prompt();   // máy đã có tài khoản Google: hiện sẵn tên, chạm một lần là vào, khỏi mở cửa sổ riêng
    cho.dataset.xong = ''; ganPhim();   // nút đã sẵn sàng mới tải hoạt cảnh, mạng yếu không phải tranh nhau
  };
  if (window.google?.accounts) return dung();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = dung;
  s.onerror = () => thongBao('Không tải được đăng nhập Google. Kiểm tra mạng rồi tải lại trang.', true);
  document.head.append(s);
}
async function vaoQL(v, n) {
  if (n.disabled) return; n.disabled = true; n.textContent = 'Đang đăng nhập…';
  let tb; try { tb = localStorage.getItem('mayQuen'); } catch {}
  try { khoBan().removeItem(KHOA_BAN); localStorage.setItem('nhoQL', v.nho ? '1' : ''); } catch {}
  try { if (v.nho && window.PasswordCredential && !window.THU) navigator.credentials.store(new PasswordCredential({ id: v.ten, password: v.matKhau })).catch(() => {}); } catch {}   // mật khẩu do trình duyệt cất, trang không giữ
  try { const kq = await goi('dangNhapQL', { ...v, nho: !!v.nho, tb }); try { localStorage.setItem('mayQuen', kq.tb); } catch {} nguoi = taiKhoan = null; ve(); } catch (err) { n.disabled = false; n.textContent = 'Đăng nhập'; thongBao(err.message, true); }
}
async function vaoBang(idToken) {
  app.innerHTML = XUONG();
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
  moHop('Hỏi trợ lý', `<div id="oChat" class="chat" aria-live="polite">${veChat()}</div><label class="o" style="margin:12px 0 0">Câu hỏi của bạn<input name="hoi" maxlength="600" autocomplete="off" required></label><p class="mo" style="margin-top:6px">Trợ lý có thể sai, việc quan trọng hãy hỏi lại quản lý. Không nhập mật khẩu hoặc thông tin riêng.</p>`, 'Gửi câu hỏi', (f, n, form) => { if (dangHoi) return; form.reset(); hoiTroLy(f.hoi); });
  hop.querySelector('[name=hoi]').focus();
}
const veChat = () => noiChuyen.length ? noiChuyen.map(t => `<div class="${t.v}">${t.co ? e(t.t) : kd(t.t)}</div>`).join('') + (dangHoi ? '<div class="tl mo">Đang trả lời…</div>' : '')
  : `<p class="mo">Chọn một câu hoặc tự nhập câu hỏi.</p>${D.noiDung.hoiDap.slice(0, 6).map(h => `<button type="button" class="goiY" data-viec="goiY" data-ma="${e(h.cauHoi)}">${e(h.cauHoi)}</button>`).join('')}`;
async function hoiTroLy(hoi) {
  if (dangHoi) return;
  const san = D.noiDung.hoiDap.find(h => h.cauHoi === hoi), truoc = noiChuyen.slice(-6), ve2 = () => { const o = document.getElementById('oChat'); if (o) { o.innerHTML = veChat(); o.scrollTop = o.scrollHeight; } };
  noiChuyen.push({ v: 'hoi', t: hoi });
  if (san) { noiChuyen.push({ v: 'tl', t: san.traLoi, co: 1 }); return ve2(); }   // câu có sẵn: trả lời ngay, không gọi máy chủ
  dangHoi = true; ve2();
  try { noiChuyen.push({ v: 'tl', t: (await goi('hoiAi', { hoi, truoc })).traLoi }); } catch (err) { noiChuyen.push({ v: 'tl', t: err.message, co: 1 }); }
  dangHoi = false; ve2();
}
const VIEC = {
  hienMk(_, b) { const o = b.previousElementSibling, an = o.type === 'text'; o.type = an ? 'password' : 'text'; b.innerHTML = I(an ? 'matTat' : 'mat'); b.setAttribute('aria-label', (an ? 'Hiện' : 'Ẩn') + ' mật khẩu'); o.focus(); },
  dongHop: () => hop.close(), daChep: () => thongBao('Đã chép link. Mở trình duyệt rồi dán vào.'), taiTrang: () => location.reload(),
  dangXuat, taiLai: (_, n) => lam(n, 'taiLai', {}, 'Đã tải dữ liệu mới.'),
  xemPhieu: () => document.querySelector('.muon').classList.add('mo'), dongPhieu: () => document.querySelector('.muon').classList.remove('mo'),
  locNhom: n => { nhomChon = n; document.getElementById('tim').value = ''; document.getElementById('dsTb').innerHTML = veTb(); },
  boMon: ma => { delete gio[ma]; capNhatMon(ma); },
  ngayXem: d => { ngayXem = Number(d); if (+dauTuan(ngayXem) !== +tuan) { tuan = dauTuan(ngayXem); if (!coLich()) taiLich(); } const x = document.querySelector('.daiNgay').scrollLeft; veLaiLich(); document.querySelector('.daiNgay').scrollLeft = x; },
  oGio: a => {
    a = Number(a); const b = a + GIO, c = chonPhong, trongDoan = (x, y) => !(lich || []).some(s => s.muon < y && s.tra > x), x = document.querySelector('.daiNgay').scrollLeft;
    if (c && a >= c.muon && a < c.tra) { chonPhong = null; datLuc('oMuon', 0); datLuc('oTra', 0); veLaiLich(); }
    else { const noi = c && a >= c.tra && dauNgay(c.muon) === dauNgay(a) && trongDoan(c.muon, b); datLuc('oMuon', noi ? c.muon : a); datLuc('oTra', b); capNhatChon(); }
    document.querySelector('.daiNgay').scrollLeft = x;
  },
  locThieuAnh: () => { locKho = { q: '', n: '', tt: 'anh' }; ve(); },
  toi: () => { moHop(D.toi.hoTen, `<p class="mo">${e(ADMIN ? D.toi.quyen : D.toi.email)}</p><div class="menu">${ADMIN ? `<button type="button" data-viec="doiMk">${I('khoa')}Đổi mật khẩu</button>` : `<button type="button" data-viec="hoSo">${I('nguoi')}Hồ sơ của tôi</button>`}<button type="button" data-viec="dangXuat">${I('giao')}Đăng xuất</button></div>`); },
  mucThem: () => moHop('Mục khác', `<div class="menu">${[...MUC_ADMIN.slice(4), ...(D.toi.quanTri ? MUC_QT : [])].map(([k, t]) => `<a href="#${k}">${I(HINH_MUC[k])}${t}</a>`).join('')}</div>`),
  hoTro: (_, n) => n.setAttribute('aria-expanded', n.parentNode.classList.toggle('mo')),
  them: ma => { gio[ma] = (gio[ma] || 0) + 1; capNhatMon(ma); },
  bot: ma => { if (--gio[ma] < 1) delete gio[ma]; capNhatMon(ma); },
  tuan: n => { tuan = Number(n) ? cong(tuan, Number(n)) : dauTuan(new Date()); veGiuForm(); },
  tabTq: k => { tabTq = k; ve(); }, loaiKy: k => { loaiKy = k; luiKy = 0; ve(); }, doiKy: k => { luiKy = Math.max(0, luiKy + Number(k)); document.getElementById('oKy').innerHTML = veKy(); },
  tabPhieu: k => { tabPhieu = k; ve(); }, tabPhong: k => { tabPhong = k; ve(); },
  hoSo: () => moHop('Hồ sơ của tôi', `<p class="mo" style="margin-bottom:12px">${e(D.toi.email)}</p>` + oHoSo(D.toi), 'Lưu hồ sơ', (f, n) => lam(n, 'luuHoSo', f, 'Đã lưu hồ sơ.')),
  duyet: ma => lamNgay('duyet', { phieu: ma, dongY: true }, doiPhieu(ma, 'Đang mượn'), 'Đã duyệt phiếu ' + ma + '.'),
  tuChoi: ma => moHop('Từ chối phiếu ' + ma, lyDoO('Lý do từ chối', 1), 'Từ chối phiếu', f => lamNgay('duyet', { phieu: ma, dongY: false, lyDo: f.lyDo }, doiPhieu(ma, 'Từ chối'), 'Đã từ chối phiếu ' + ma + '.')),
  huyPhieu: ma => { const cua = layPhieu(ma)?.email === D.toi.email; moHop('Hủy phiếu ' + ma, `<p style="margin-bottom:12px">${tenMon(layPhieu(ma))}</p>` + lyDoO('Lý do hủy', !cua), 'Hủy phiếu', f => lamNgay('huyPhieu', { phieu: ma, lyDo: f.lyDo }, doiPhieu(ma, 'Đã hủy'), 'Đã hủy phiếu ' + ma + '.')); },
  nhanLai: ma => {
    const p = layPhieu(ma);
    moHop('Nhận lại, phiếu ' + ma, `<p>${e(p.hoTen)} (${e(p.maSo)}) · hạn ${luc(p.han)}</p>${p.ghiChuGiao ? `<p class="mo">Khi giao: ${e(p.ghiChuGiao)}</p>` : ''}
      ${p.mon.map(m => `<div class="dong"><label class="tich" style="margin:0 0 6px"><input type="checkbox" name="co_${m.id}" checked><b>${e(m.tenTb)}${m.soLuong > 1 ? ' × ' + m.soLuong : ''}</b></label><div class="o2"><select name="tt_${m.id}" aria-label="Tình trạng">${chon(['Tốt', 'Có lỗi', 'Hỏng', 'Mất'], 'Tốt')}</select><input name="gc_${m.id}" placeholder="Ghi chú" aria-label="Ghi chú" maxlength="300"></div>${m.soLuong > 1 ? `<label class="o" data-sh hidden style="margin-top:8px">Số cái hỏng hoặc mất (trong ${m.soLuong} cái)<input type="number" name="sh_${m.id}" min="1" max="${m.soLuong}" value="1" inputmode="numeric"></label>` : ''}</div>`).join('')}<div class="dong">${oAnh}</div><p class="mo">Bỏ chọn món chưa trả. Món hỏng hoặc mất được ghi vào Sự cố và tạm ngưng cho mượn.</p>`, 'Xác nhận đã nhận', async (f, n, form) => {
      try {
        const mon = p.mon.filter(m => f['co_' + m.id]).map(m => ({ id: m.id, tinhTrang: f['tt_' + m.id], ghiChu: f['gc_' + m.id], soHong: Number(f['sh_' + m.id]) || undefined }));
        if (!mon.length) throw new Error('Chưa chọn thiết bị nhận lại.');   // kiểm ngay tại đây, khỏi đóng hộp rồi mới báo lỗi, phải chụp ảnh lại
        if (mon.some(m => m.tinhTrang !== 'Tốt' && !m.ghiChu.trim())) throw new Error('Ghi rõ lỗi, hỏng hoặc mất gì vào ô Ghi chú.');
        lamNgay('nhanLai', { phieu: ma, mon, anh: await docAnh(form, n) }, doiPhieu(ma, 'Đã trả', mon.map(m => m.id)), 'Đã nhận lại ' + mon.length + ' món, phiếu ' + ma + '.');
      } catch (err) { hop.querySelector('.loiO').textContent = err.message; }
    });
  },
  nhac: (ma, n) => lam(n, 'nhacTra', { phieu: ma }, 'Đã gửi email nhắc trả.'),
  saoLuuNgay: (_, n) => lam(n, 'saoLuuNgay', {}, 'Đã sao lưu xong.'),
  xinGiaHan: ma => { const p = layPhieu(ma); moHop('Xin gia hạn, phiếu ' + ma, `<div class="o">Hạn trả mới${oLuc('den', hanGoiY(p.han), moCua())}</div><p class="mo">Hạn hiện tại ${luc(p.han)}. Hạn cũ vẫn áp dụng cho đến khi quản lý đồng ý.</p>`, 'Gửi yêu cầu', (f, n) => lam(n, 'xinGiaHan', { phieu: ma, den: Number(f.den) }, 'Đã gửi yêu cầu gia hạn.')); },
  giaHanQL: ma => { const p = layPhieu(ma); moHop('Gia hạn phiếu ' + ma, `<p><b>${tenMon(p)}</b><br>${e(p.hoTen)}</p><p style="margin:10px 0 14px">Từ ${luc(p.han)} đến <b>${luc(p.giaHan)}</b></p><label class="o">Quyết định<select name="y"><option value="1">Đồng ý gia hạn</option><option value="">Không đồng ý</option></select></label>`, 'Lưu quyết định', (f, n) => lam(n, 'duyetGiaHan', { phieu: ma, dongY: !!f.y }, f.y ? 'Đã gia hạn.' : 'Đã báo không gia hạn.')); },
  nhanPhong: ma => { const p = layPhong(ma); moHop('Nhận lại phòng, lượt ' + ma, `<p style="margin-bottom:12px"><b>${e(p.hoTen)}</b> · ${doan(p.muon, p.tra)}</p><label class="o">Tình trạng phòng<select name="tinhTrang">${chon(['Tốt', 'Có lỗi', 'Hỏng'], 'Tốt')}</select></label><label class="o">Ghi chú<textarea name="ghiChu" maxlength="300"></textarea></label>${oAnh}`, 'Xác nhận đã nhận phòng', async (f, n, form) => {
    try { if (f.tinhTrang !== 'Tốt' && !f.ghiChu.trim()) throw new Error('Ghi rõ hư hỏng trong phòng vào ô Ghi chú.'); lamNgay('nhanPhong', { ma, tinhTrang: f.tinhTrang, ghiChu: f.ghiChu, anh: await docAnh(form, n) }, doiPhong(ma, 'Đã trả'), 'Đã nhận lại phòng.'); } catch (err) { hop.querySelector('.loiO').textContent = err.message; } }); },
  huyPhong: ma => { const cua = layPhong(ma)?.email === D.toi.email; moHop('Hủy lượt mượn phòng ' + ma, `<p style="margin-bottom:12px">${doan(layPhong(ma).muon, layPhong(ma).tra)}</p>` + lyDoO('Lý do hủy', !cua), 'Hủy lượt mượn', f => lamNgay('huyPhong', { ma, lyDo: f.lyDo }, doiPhong(ma, 'Đã hủy'), 'Đã hủy lượt ' + ma + '.')); },
  baoSuCo: () => moHop('Báo sự cố', `<label class="o">Đối tượng<select name="maTb"><option value="">Phim trường</option>${D.thietBi.map(t => `<option value="${t.ma}">${e(t.ten)}${t.maTaiSan ? ' ' + e(t.maTaiSan) : ''}</option>`).join('')}</select></label><label class="o">Mức độ<select name="mucDo">${chon(['Thấp', 'Vừa', 'Cao'], 'Vừa')}</select></label><label class="o">Mô tả<textarea name="moTa" required minlength="5" maxlength="800"></textarea></label>`, 'Gửi báo cáo', (f, n) => lam(n, 'baoSuCo', f, 'Đã gửi báo sự cố.')),
  xuLySuCo: ma => { const s = D.quanLy.suCo.find(x => x.ma === ma); moHop('Xử lý sự cố ' + ma, `<p style="margin-bottom:12px"><b>${e(s.tenTb)}</b><br>${e(s.moTa)}</p><label class="o">Trạng thái<select name="trangThai">${chon(['Đang xử lý', 'Đã xử lý'], 'Đang xử lý')}</select></label><label class="o">Kết quả xử lý<textarea name="ketQua" maxlength="500">${e(s.ketQua)}</textarea></label><label class="o">Chi phí (đồng)<input type="number" min="0" step="1000" name="chiPhi" value="${s.chiPhi || ''}"></label>${s.soLuong ? `<label class="tich"><input type="checkbox" name="veKho" checked><span>Khi xử lý xong, đưa ${s.soLuong} cái trở lại kho. Bỏ chọn nếu mất hoặc không sửa được, số lượng sẽ bị trừ.</span></label>` : ''}`, 'Lưu', (f, n) => lam(n, 'xuLySuCo', { ...f, ma, veKho: !!f.veKho }, 'Đã lưu sự cố ' + ma + '.')); },
  suaTb: ma => { const t = D.thietBi.find(x => x.ma === ma) || { soLuong: 1, ngung: 0, trangThai: 'Sẵn sàng', viTri: 'F401' }; moHop(ma ? 'Sửa thiết bị ' + ma : 'Thêm thiết bị', `<label class="oAnhTb"><span id="xemAnhTb">${anhTb(t, 320)}</span><span><b>${t.anh ? 'Đổi ảnh' : 'Chụp hoặc chọn ảnh'}</b><small class="mo">Nên chụp trên nền sáng</small></span><input type="file" accept="image/*" id="anhTb"></label><label class="o">Tên thiết bị<input name="ten" value="${e(t.ten)}" required maxlength="150"></label><div class="o2"><label class="o">Nhóm<select name="nhom" required><option value="">Chọn nhóm</option>${chon([...new Set([...D.cauHinh.nhom, ...(t.nhom ? [t.nhom] : [])])], t.nhom)}</select></label><label class="o">Tình trạng<select name="trangThai">${chon(['Sẵn sàng', 'Cố định tại phòng', 'Ngừng dùng'], t.trangThai)}</select></label>
    <label class="o">Số lượng<input type="number" min="0" name="soLuong" value="${t.soLuong}" required></label><label class="o">Tạm ngưng (hỏng, mất)<input type="number" min="0" name="ngung" value="${t.ngung}"></label><label class="o">Mã tài sản / Serial<input name="maTaiSan" value="${e(t.maTaiSan)}"></label><label class="o">Đơn vị sở hữu<input name="donVi" value="${e(t.donVi)}"></label><label class="o">Vị trí<input name="viTri" value="${e(t.viTri)}"></label></div>
    <label class="o">Ghi chú<textarea name="ghiChu" maxlength="300">${e(t.ghiChu)}</textarea></label>`, 'Lưu thiết bị', async (f, n) => { let anh = ''; const tep = document.getElementById('anhTb').files[0]; if (tep) { n.disabled = true; try { anh = await nenAnh(tep, 800); } catch { hop.querySelector('.loiO').textContent = 'Không đọc được ảnh. Hãy chọn ảnh JPG hoặc PNG.'; return; } finally { n.disabled = false; } } lam(n, 'luuThietBi', { anh, tb: { ...f, ma, ngungCu: t.ngung, soLuongCu: t.soLuong } }, 'Đã lưu ' + f.ten + '.'); }); },
  khoaMuon: (email, n) => { const u = nguoi.find(x => x.email === email), xong = k => { nguoi = k.ds; return u.khoa ? 'Đã mở khóa.' : 'Đã khóa mượn.'; };
    if (u.khoa) return lam(n, 'khoaMuon', { email, khoa: false }, xong);
    moHop('Khóa mượn: ' + u.hoTen, lyDoO('Lý do', 1), 'Khóa mượn', (f, b) => lam(b, 'khoaMuon', { email, khoa: true, lyDo: f.lyDo }, xong)); },
  gopNguoi: email => { const u = nguoi.find(x => x.email === email), k = x => [x.maSo && 'm' + x.maSo.toUpperCase(), x.sdt && 's' + x.sdt].filter(Boolean), kia = nguoi.filter(x => x !== u && k(x).some(y => k(u).includes(y)));
    if (!kia.length) return thongBao('Hồ sơ này không còn trùng với ai.');
    moHop('Gộp hồ sơ trùng', `<p style="margin-bottom:12px">Bỏ hồ sơ <b translate="no">${e(u.hoTen)}</b>, ${e(u.email)}. Mọi lượt mượn chuyển sang hồ sơ giữ lại. Hồ sơ cũ được chép vào Nhật ký.</p><label class="o">Hồ sơ giữ lại<select name="giu" required>${kia.map(x => `<option value="${e(x.email)}">${e(x.hoTen)} · ${e(x.maSo)} · ${e(x.email)}</option>`).join('')}</select></label><p class="mo">Chỉ gộp khi chắc chắn là cùng một người.</p>`, 'Gộp hồ sơ', (f, n) => lam(n, 'gopNguoi', { giu: f.giu, bo: email }, k2 => { nguoi = k2.ds; return 'Đã gộp hồ sơ.'; })); },
  xemAnh: async id => { moHop('Ảnh khi trả', '<div id="oAnh">Đang tải ảnh…</div>'); try { const k = await goi('layAnh', { id }); document.getElementById('oAnh').innerHTML = `<img alt="Ảnh khi trả" src="data:image/jpeg;base64,${k.anh}">`; } catch (err) { document.getElementById('oAnh').textContent = err.message; } },
  xuatLs: () => { if (!lsLuu?.ds) return; const ph = lsLuu.loai === 'phong'; csv(ph ? 'lich-su-studio' : 'lich-su-thiet-bi', ph
    ? [['Mã lượt', 'Họ tên', 'Mã SV/NV', 'Email', 'SĐT', 'Đơn vị', 'Nhận phòng', 'Trả phòng', 'Nội dung', 'Trạng thái', 'Tình trạng trả', 'Ghi chú'], ...locLs().map(p => [p.ma, p.hoTen, p.maSo, p.email, p.sdt, p.donVi, tg(p.muon), tg(p.tra), p.lyDo, p.trangThai, p.tinhTrangTra, p.ghiChuTra])]
    : [['Mã phiếu', 'Thiết bị', 'Số lượng', 'Họ tên', 'Mã SV/NV', 'Email', 'SĐT', 'Lớp / Đơn vị', 'Nhận', 'Hạn trả', 'Lúc trả', 'Mục đích', 'Nội dung', 'Trạng thái', 'Tình trạng trả', 'Ghi chú'], ...locLs().map(p => [p.phieu, p.tenTb, p.soLuong, p.hoTen, p.maSo, p.email, p.sdt, p.donVi, tg(p.lucGiao || p.nhan), tg(p.han), tg(p.lucTra), p.mucDich, p.noiDung, p.trangThai, p.tinhTrangTra, p.ghiChuTra])]); },
  xuatBc: () => { if (!bcLuu) return; const t = bcLuu.thietBi, p = bcLuu.phong, k = (h, ds) => [[h, 'Số lượng'], ...ds, []]; csv('bao-cao-' + oNgay(bcTu) + '-' + oNgay(bcDen - 1), [['Phiếu đã giao', t.tong.phieu], ['Thiết bị cho mượn', t.tong.cai], ['Món đã trả', t.tong.daTra], ['Trả đúng hạn', t.tong.dungHan], ['Đang quá hạn', t.tong.quaHan], ['Lượt phim trường', p.luot], ['Giờ dùng phim trường', p.gio], ['Sự cố', bcLuu.suCo.tong], ['Chi phí sửa chữa', bcLuu.suCo.chiPhi], [], ...k('Lượt thiết bị theo tháng', thangDs(t.thang)), ...k('Thiết bị', t.topThietBi), ...k('Người mượn thiết bị', t.topNguoi), ...k('Mục đích', t.mucDich), ...k('Lượt phim trường theo tháng', thangDs(p.thang)), ...k('Đơn vị dùng phim trường', p.donVi)]); },
  troLy: moTroLy,
  gopY: moGopY,
  tabNd: t => { phanNd = t; ve(); },
  xacNhanDoc: (_, n) => lam(n, 'xacNhanDoc', {}, 'Đã xác nhận. Bản nội quy được gửi về email của bạn.'),
  suaNd: ma => { const d = D.noiDungGoc.find(x => x.ma === ma) || { phan: phanNd, hien: 'Có' }; moHop(ma ? 'Sửa mục nội dung' : 'Thêm mục nội dung', `<label class="o">Tiêu đề<input name="tieuDe" value="${e(d.tieuDe)}" required maxlength="120"></label><label class="o">Các ý <small>(mỗi dòng một ý, viết: câu ngắn || nguyên văn)</small><textarea name="cacY" required style="min-height:200px">${e(d.cacY)}</textarea></label>
    <p class="mo" style="margin-bottom:12px">Các cụm như {toiDaMon}, {toiDaNgay}, {gioMo}, {gioDong}, {noiNhanTra}, {lienHe} tự lấy giá trị trong Cấu hình.</p>
    <div class="o2"><label class="o">Phần<select name="phan">${PHAN_ND.map(p => `<option value="${p}"${p === d.phan ? ' selected' : ''}>${NoiDung.tenPhan(p)}</option>`).join('')}</select></label><label class="o">Thứ tự<input name="thuTu" type="number" value="${e(d.thuTu)}"></label><label class="o">Nhãn nhấn mạnh<input name="nhan" value="${e(d.nhan)}" maxlength="30"></label><label class="o">Hiện trên trang<select name="hien">${chon(['Có', 'Không'], d.hien || 'Có')}</select></label></div>`, 'Lưu nội dung', (f, n) => lam(n, 'luuNoiDung', { ...f, ma }, 'Đã lưu nội dung.')); },
  tabGy: t => { locGy = t; ve(); },
  gyCanSua: ma => duyetGy(ma, 'Cần sửa', 'Duyệt sửa góp ý', 'Đưa vào danh sách cần sửa'),
  gyKhong: ma => duyetGy(ma, 'Không sửa', 'Không sửa góp ý', 'Xác nhận không sửa'),
  gyDaSua: ma => duyetGy(ma, 'Đã sửa', 'Hoàn tất góp ý', 'Đánh dấu đã sửa'),
  xuatGopY: (_, n) => lam(n, 'xuatGopY', {}, k => k.so ? 'Đã gom ' + k.so + ' góp ý vào du-lieu/gop-y/can-sua.md.' : 'Chưa có góp ý nào ở mục Cần sửa.'),
  goiY: hoi => hoiTroLy(hoi),
  doiMk: () => moHop('Đổi mật khẩu', oMk, 'Đổi mật khẩu', doiMk),
  suaHoiDap: ma => { const h = D.hoiDap.find(x => x.ma === ma) || { hien: 'Có' }; moHop(ma ? 'Sửa câu hỏi' : 'Thêm câu hỏi', `<label class="o">Câu hỏi<input name="cauHoi" value="${e(h.cauHoi)}" required maxlength="300"></label><label class="o">Trả lời<textarea name="traLoi" required maxlength="2000" style="min-height:150px">${e(h.traLoi)}</textarea></label><label class="o">Hiện trên trang<select name="hien">${chon(['Có', 'Không'], h.hien || 'Có')}</select></label>`, 'Lưu câu hỏi', (f, n) => lam(n, 'luuHoiDap', { ...f, ma }, 'Đã lưu câu hỏi.')); },
  suaTk: ten => { const t = (taiKhoan || []).find(x => x.ten === ten) || {}; moHop(ten ? 'Sửa tài khoản ' + ten : 'Thêm tài khoản', `${ten ? '' : '<label class="o">Tên đăng nhập<input name="ten" required pattern="[a-z0-9._\\-]{3,40}" autocapitalize="none" autocomplete="off"></label>'}<label class="o">Họ và tên<input name="hoTen" value="${e(t.hoTen)}" required></label><label class="o">Quyền<select name="quyen">${chon(['Trực kho', 'Quản trị'], t.quyen)}</select></label>
    <label class="o">${ten ? 'Đặt lại mật khẩu <small>(để trống nếu giữ nguyên)</small>' : 'Mật khẩu ban đầu <small>(ít nhất 8 ký tự, người dùng sẽ đổi khi vào lần đầu)</small>'}<span class="mk"><input name="matKhau" type="password" minlength="8" ${ten ? '' : 'required'} autocomplete="new-password">${MAT}</span></label>${ten ? `<label class="tich"><input type="checkbox" name="khoa" ${t.khoa ? 'checked' : ''}><span>Khóa tài khoản này</span></label>` : ''}`, 'Lưu tài khoản', (f, n) => lam(n, 'luuTaiKhoan', { ...f, ten: ten || f.ten, moi: !ten, khoa: !!f.khoa }, k => { taiKhoan = k.ds; return 'Đã lưu tài khoản.'; })); },
  themNhieu: () => moHop('Thêm nhiều thiết bị', `<p class="mo" style="margin-bottom:10px">Trong Excel hoặc Google Sheet, chép các cột theo thứ tự: Tên, Nhóm, Số lượng, Mã tài sản, Đơn vị sở hữu, Vị trí, Ghi chú. Chỉ cột Tên là bắt buộc. Dán vào ô dưới đây.</p><label class="o">Danh sách thiết bị<textarea name="bang" required style="min-height:170px;white-space:pre;overflow:auto" id="oDan"></textarea></label><div id="xemDan"></div>`, 'Thêm vào kho', (f, n) => lam(n, 'luuNhieuTb', { ds: docDan(f.bang) }, k => 'Đã thêm ' + k.so + ' thiết bị.')),
  lapPhong: async () => {
    if (!await taiNguoi()) return;
    moHop('Đăng ký phòng hộ', `${oNguoi()}<div class="o2"><div class="o">Giờ nhận phòng${oLuc('muon')}</div><div class="o">Giờ trả phòng${oLuc('tra')}</div></div>${oNoiDung()}<label class="tich"><input type="checkbox" name="camKet" required><span>Người mượn đã được phổ biến nội quy phim trường.</span></label>`, 'Đăng ký phòng', (f, n) => lam(n, 'muonPhong', { ...f, muon: Number(f.muon), tra: Number(f.tra), camKet: !!f.camKet }, k => { nguoi = null; return 'Đã giữ phòng, mã ' + k.ma + '.'; }));
  },
  lapPhieu: async () => {
    if (!await taiNguoi()) return;
    const k = khoangMacDinh(), tb = D.thietBi.filter(t => t.trangThai === 'Sẵn sàng');
    const dong = `<div class="hang" style="margin-bottom:8px;flex-wrap:nowrap" data-dong><select aria-label="Thiết bị" style="margin:0"><option value="">Chọn thiết bị</option>${tb.map(t => `<option value="${t.ma}" ${t.ranh ? '' : 'disabled'}>${e(t.ten)}${t.maTaiSan ? ' ' + e(t.maTaiSan) : ''} (còn ${t.ranh})</option>`).join('')}</select><input type="number" min="1" value="1" aria-label="Số lượng" style="margin:0;width:76px;flex:none"></div>`;
    moHop('Lập phiếu tại quầy', `${oNguoi()}
      <b style="font-size:14px">Thiết bị</b><div id="dsDong" style="margin-top:6px">${dong}</div><button class="nut phu nho" type="button" data-viec="themDong" style="margin-bottom:14px">Thêm dòng</button>
      <label class="tich"><input type="checkbox" name="giaoNgay" checked><span>Nhận máy ngay bây giờ</span></label><div class="o2"><div class="o" id="oNhanQuay" hidden>Giờ nhận${oLuc('nhan', k.nhan)}</div><div class="o">Hạn trả${oLuc('han', k.han)}</div></div>
      <label class="o">Mục đích<select name="mucDich" required><option value="">Chọn mục đích</option>${chon(D.cauHinh.mucDich)}</select></label><label class="o">Nội dung sử dụng<input name="noiDung"></label><label class="o">Tình trạng máy <small>(không bắt buộc)</small><input name="ghiChuGiao"></label>`, 'Lập phiếu', (f, n, form) =>
      lam(n, 'taoPhieu', { ...f, giaoNgay: !!f.giaoNgay, nhan: Number(f.nhan), han: Number(f.han), mon: [...form.querySelectorAll('[data-dong]')].map(d => ({ ma: d.children[0].value, soLuong: d.children[1].value })).filter(m => m.ma) }, kq => { nguoi = null; return 'Đã lập phiếu ' + kq.phieu + '.'; }));
  },
  themDong: () => { const o = document.getElementById('dsDong'), d = o.firstElementChild.cloneNode(true); d.children[0].value = ''; d.children[1].value = 1; o.append(d); }
};
/** Vẽ lại nhưng giữ chữ đang gõ trong phiếu đăng ký phòng. */
function veGiuForm() { const f = document.getElementById('formPhong'), v = f && Object.fromEntries(new FormData(f)); ve(); const g = document.getElementById('formPhong'); if (v && g) { g.suKien.value = v.suKien; g.oDau.value = v.oDau; g.camKet.checked = !!v.camKet; datLuc('oMuon', Number(v.muon)); datLuc('oTra', Number(v.tra)); } }

document.addEventListener('click', ev => {
  const ch = ev.target.closest('[data-chep]'); if (ch) navigator.clipboard?.writeText(ch.dataset.chep).catch(() => {});
  if (ev.target.closest('#moNgoai')) return void setTimeout(() => { if (!document.hidden) document.getElementById('cachKhac')?.classList.add('noi1'); }, 1500);   // vẫn còn ở đây: ứng dụng chặn, tô rõ cách làm tay
  const b = ev.target.closest('[data-viec]');
  if (b) { ev.preventDefault(); return VIEC[b.dataset.viec](b.dataset.ma, b); }
  const ng = ev.target.closest('.ngay');
  if (ng && !ev.target.closest('.su') && document.getElementById('formPhong')) {
    const h = H0 + Math.floor((ev.clientY - ng.getBoundingClientRect().top) / CAO), m = Number(ng.dataset.ngay) + h * GIO;
    if (m < Date.now()) return thongBao('Giờ này đã qua.', true);
    const ke = (lich || []).filter(s => s.muon > m).sort(sapTheo('muon'))[0], t = Math.min(m + 2 * GIO, ke ? ke.muon : Infinity, Number(ng.dataset.ngay) + H1 * GIO);
    datLuc('oMuon', m); datLuc('oTra', t); capNhatChon();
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
    lam(n, 'taoPhieu', { ...v, nhan: Number(v.nhan), han: Number(v.han), mon }, k => { Object.keys(gio).forEach(m => delete gio[m]); khoang = null; boNhap.add('formMuon'); history.replaceState(null, '', '#cua-toi'); return k.trangThai === 'Chờ duyệt' ? 'Đã gửi phiếu ' + k.phieu + ', chờ quản lý duyệt.' : 'Phiếu ' + k.phieu + ' đã được duyệt.'; });
  }
  if (f.id === 'formPhong') {
    const a = Number(v.muon), b = Number(v.tra);
    if (b <= a) return thongBao('Giờ trả phòng phải sau giờ nhận phòng.', true);
    if ((lich || []).some(s => s.muon < b && s.tra > a)) return hopBan(a, b);   // đã thấy trùng trên lịch: báo ngay, khỏi chờ máy chủ
    lam(n, 'muonPhong', { muon: a, tra: b, suKien: v.suKien, oDau: v.oDau, camKet: !!v.camKet }, () => { chonPhong = null; boNhap.add('formPhong'); history.replaceState(null, '', '#cua-toi'); return 'Đăng ký phòng thành công.'; }).then(k => { if (k) hopXong(k); });
  }
});
document.addEventListener('input', ev => {
  if (ev.target.dataset.ro !== undefined) kiemRo(ev.target);
  if (ev.target.dataset.qt) kiemQt(ev.target);
  const i = ev.target.id, o = (id, f) => { document.getElementById(id).innerHTML = f(); };
  if (i === 'tim') o('dsTb', veTb);
  if (['timKho', 'nhomKho', 'ttKho'].includes(i)) o('oKho', veKho);
  if (i === 'timNguoi' || i === 'locNguoi') o('oNguoi', veNguoi);
  if (i === 'oDan') { const d = docDan(ev.target.value); document.getElementById('xemDan').innerHTML = d.length ? `<p class="mo">Đọc được ${d.length} thiết bị: ${d.slice(0, 5).map(x => e(x.ten) + ' × ' + (parseInt(x.soLuong) || 1)).join(', ')}${d.length > 5 ? '…' : ''}</p>` : ''; }
  if (i === 'timLs' && lsLuu?.ds) o('oLs', veLs);
});
document.addEventListener('change', ev => {
  const t = ev.target, i = t.id;
  if (t.dataset.ro !== undefined) return kiemRo(t, true);
  if (t.dataset.qt) return kiemQt(t, true);
  if (t.dataset.anh) return doiAnhTb(t);
  if (i === 'anhTb') { const o = document.querySelector('#xemAnhTb .anh'); o.querySelector('img')?.remove(); if (t.files[0]) { const a = new Image(); a.alt = ''; a.src = URL.createObjectURL(t.files[0]); o.append(a); } return; }
  const l = t.closest('.luc');
  if (l && t.matches('select')) { const [ng, gi] = l.querySelectorAll('select'), o = l.firstElementChild; o.value = ng.value && gi.value ? Number(ng.value) + Number(gi.value) * 6e4 : ''; return o.dispatchEvent(new Event('change', { bubbles: true })); }
  if (i === 'oNhan' || i === 'oHan') {
    let a = Number(document.getElementById('oNhan').value), b = Number(document.getElementById('oHan').value);
    if (!a || !b) return;
    if (i === 'oNhan' && b <= a) { const m = moCua(); b = dauNgay(a) + m.den * 6e4; if (b > a) datLuc('oHan', b); }   // đổi ngày nhận thì hạn trả theo cuối ngày đó
    khoang = { nhan: a, han: b }; tinhRanh(khoang); catGio(); capNhatMuon();   // đổi giờ thì số máy còn đổi theo
  }
  if (t.name === 'loai' && document.getElementById('oTheoLoai')) document.getElementById('oTheoLoai').innerHTML = oTheoLoai(t.value, Object.fromEntries(new FormData(t.form)));
  if (i === 'oMuon' || i === 'oTra') capNhatChon();
  if (i === 'kyLs') { kyLs = t.value; lsLuu = { ...lsLuu, tu: tuKy(kyLs), ds: null }; document.getElementById('oLs').innerHTML = veLs(); taiLichSu(); }
  if (i === 'kyBc') { kyBc = t.value; bcTu = null; bcLuu = null; ve(); }
  if (t.name === 'choEmail') document.getElementById('nguoiMoi').hidden = !t.value || nguoi.some(n => n.email.toLowerCase() === t.value.trim().toLowerCase() && n.hoTen && n.maSo && n.sdt);
  if (/^tt_/.test(t.name)) { const o = t.closest('.dong').querySelector('[data-sh]'); if (o) o.hidden = !['Hỏng', 'Mất'].includes(t.value); }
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
  try { const luu = JSON.parse(khoBan().getItem(KHOA_BAN)), cu = luu?.cua === phien.slice(-16) ? luu.d : null; if (cu?.toi && cu.thietBi && cu.lich) { nhanDuLieu(cu); lucD = 0; ve(); return lamMoi(); } } catch {}
  app.innerHTML = XUONG();
  try { await goi('taiLai'); ve(); } catch (err) { if (phien) app.innerHTML = `<p class="cho">${e(err.message)}<br><br><button class="nut" data-viec="taiTrang">Tải lại</button></p>`; else thongBao(err.message, true); }
}
batDau();
})();
