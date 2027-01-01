/* Giả lập dịch vụ Google để chạy thử apps-script/*.gs ngay trong trình duyệt (chỉ localhost, dữ liệu nằm trong bộ nhớ, không gửi email thật). */
(() => {
  const moi = ten => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => ten : moi(ten), apply: () => moi(ten) });
  const pro = o => new Proxy(o, { get: (t, k, r) => k in t ? t[k] : typeof k === 'string' ? () => r : undefined });   // hàm định dạng không quan trọng → trả chính nó
  class Trang {
    constructor(ten) { this.ten = ten; this.o = []; this.max = 1000; }
    getName() { return this.ten; } getSheetId() { return 1; } getMaxRows() { return this.max; } getMaxColumns() { return 26; }
    getLastRow() { let n = this.o.length; while (n && !(this.o[n - 1] || []).some(v => v !== '' && v != null)) n--; return n; }
    deleteRow(r) { this.o.splice(r - 1, 1); return this; }
    insertRowsAfter(_, n) { this.max += n; return this; }
    appendRow(r) { this.o[this.getLastRow()] = r.slice(); return this; }
    getRange(r, c, h = 1, w = 1) {
      const s = this;
      if (typeof r === 'string') return pro({ getA1Notation: () => r });
      if (r + h - 1 > this.max) throw new Error('Ngoài phạm vi trang ' + this.ten);
      return pro({
        getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (s.o[r - 1 + i] || [])[c - 1 + j] ?? '')),
        getDisplayValues() { return this.getValues().map(x => x.map(String)); },
        setValues(v) { if (v.length !== h || v.some(x => x.length !== w)) throw new Error('Sai kích thước vùng ghi ' + s.ten); v.forEach((x, i) => { const d = s.o[r - 1 + i] = s.o[r - 1 + i] || []; x.forEach((y, j) => { if (typeof y === 'string' && y[0] === '=') throw new Error('Công thức lọt vào ô: ' + y); d[c - 1 + j] = y ?? ''; }); }); return this; },
        setValue(v) { return this.setValues([[v]]); }
      });
    }
    getConditionalFormatRules() { return []; }
  }
  const trang = {}, ss = pro({ getSheetByName: t => trang[t] || null, getSheets: () => Object.values(trang), insertSheet: t => trang[t] = pro(new Trang(t)), getId: () => 'SHEET', getUrl: () => 'https://sheet.gia-lap', getSpreadsheetLocale: () => 'vi_VN' });
  const props = {}, bo = {}, chiaSe = [], tepChu = {}, tep = {}, mail = [], suKien = []; let trig = [], khoa = false, dem = 0;
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_');
  const f2 = n => String(n).padStart(2, '0');
  const blob = d => ({ getDataAsString: () => typeof d === 'string' ? d : decodeURIComponent(escape(String.fromCharCode(...d))), getBytes: () => d });
  Object.assign(window, {
    SpreadsheetApp: { ProtectionType: {}, getActive: () => ss, flush() {}, newDataValidation: () => moi('v'), newConditionalFormatRule: () => moi('r') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { if (new Blob([v]).size > 9000) throw new Error('Property quá 9KB: ' + k); props[k] = v; }, setProperties: o => { Object.values(o).forEach(v => { if (new Blob([v]).size > 9000) throw new Error('Property quá 9KB'); }); Object.assign(props, o); }, getProperties: () => ({ ...props }), deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => bo[k] ?? null, put: (k, v) => { if (new Blob([v]).size > 1e5) throw new Error('Ô nhớ quá 100KB: ' + k); bo[k] = v; }, remove: k => { delete bo[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => k in bo).map(k => [k, bo[k]])), putAll: o => Object.assign(bo, o), removeAll: ks => ks.forEach(k => delete bo[k]) }) },
    LockService: { getScriptLock: () => ({ waitLock() { if (khoa) throw new Error('Khóa lồng nhau'); khoa = true; }, tryLock() { if (khoa) return false; return khoa = true; }, releaseLock() { khoa = false; } }) },
    ScriptApp: { WeekDay: {}, getProjectTriggers: () => trig.slice(), deleteTrigger: t => { trig = trig.filter(x => x !== t); }, newTrigger: f => ({ forSpreadsheet: () => ({ onChange: () => ({ create: () => trig.push({ getHandlerFunction: () => f }) }) }), timeBased: () => ({ onWeekDay: () => ({ atHour: () => ({ create: () => trig.push({ getHandlerFunction: () => f }) }) }), at: luc => ({ create: () => trig.push({ getHandlerFunction: () => f, luc }) }) }) }) },
    MailApp: { getRemainingDailyQuota: () => 1500, sendEmail: (toi, tieuDe, chu) => mail.push({ toi, tieuDe, chu }) },
    CalendarApp: { getCalendarById: () => window.CalendarApp._c, Color: {}, _c: { getEvents: () => suKien.slice(), createEvent: (t, a, b) => { const tag = {}, ev = { getTag: k => tag[k], setTag: (k, v) => { tag[k] = v; }, deleteEvent: () => suKien.splice(suKien.indexOf(ev), 1), getStartTime: () => a, getEndTime: () => b, setTime: (x, y) => { a = x; b = y; }, getTitle: () => t, setTitle: x => { t = x; }, getDescription: () => '', setDescription() {} }; suKien.push(ev); return ev; } } },
    DriveApp: (() => { const tm = ten => ({ ten, con: {}, getFoldersByName(n) { return { hasNext: () => !!this.con[n], next: () => this.con[n] }; }, createFolder(n) { return this.con[n] = tm(n); }, files: {}, getFilesByName(n) { const f = this.files[n]; return { hasNext: () => !!f, next: () => f }; }, createFile(b, nd) { if (typeof b === 'string') { const f = { nd, setContent: x => { f.nd = x; }, getBlob: () => ({ getDataAsString: () => f.nd }) }; tepChu[b] = f; return this.files[b] = f; } const id = 'ANH' + ++dem; tep[id] = b.getBytes(); return { getId: () => id, setSharing() { chiaSe.push(id); } }; } }), goc = tm('studio_cs4');
      return { Access: {}, Permission: {}, getFolderById: () => goc, getFileById: id => ({ getParents: () => ({ hasNext: () => true, next: () => goc }), getBlob: () => blob(tep[id]) }) }; })(),
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    MimeType: { PDF: 1 }, Logger: { log: console.log },
    UrlFetchApp: { fetch: u => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ aud: 'THU', email: decodeURIComponent(u.split('id_token=')[1]), email_verified: 'true', exp: Date.now() / 1000 + 3600, name: 'Người dùng thử' }) }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(), base64EncodeWebSafe: b64, base64DecodeWebSafe: s => [...atob(s.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)),
      base64Encode: s => s, base64Decode: s => s, newBlob: d => blob(d),
      computeHmacSha256Signature: (s, k) => { let h = 7; for (const c of k + s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'k' + h; },
      formatDate: (d, _, m) => m === 'u' ? String(d.getDay() || 7) : m === 'H' ? String(d.getHours()) : m === 'm' ? String(d.getMinutes()) : m.replace('yyyy', d.getFullYear()).replace('MM', f2(d.getMonth() + 1)).replace('dd', f2(d.getDate())).replace('HH', f2(d.getHours())).replace('mm', f2(d.getMinutes()))
    }
  });
  // Giữ dữ liệu trong tab để chuyển qua lại /muon và /admin; đóng tab là mất. Xóa: THU.xoa()
  const luu = () => { try { sessionStorage.thu = JSON.stringify({ t: Object.fromEntries(Object.entries(trang).map(([k, v]) => [k, v.o.map(r => (r || []).map(x => x instanceof Date ? { d: +x } : x))])), props, tep, dem }); } catch { } };
  const nap = () => { const d = sessionStorage.thu && JSON.parse(sessionStorage.thu); if (!d) return false; Object.entries(d.t).forEach(([k, o]) => { ss.insertSheet(k).o.push(...o.map(r => r.map(x => x && x.d ? new Date(x.d) : x ?? ''))); }); Object.assign(props, d.props); Object.assign(tep, d.tep); dem = d.dem; return true; };
  // Mỗi yêu cầu Apps Script là một lần chạy mới → xóa biến nhớ toàn cục
  const goi = async s => { window._ch = null; window._nho = {}; window._ban = {}; const k = JSON.parse(window.doPost({ postData: { contents: s } }).s); luu(); await new Promise(r => setTimeout(r, 60)); return k; };
  window.THU = {
    goi, chiaSe, props, tepChu, xoa: () => { delete sessionStorage.thu; }, bo, mail, trang, suKien, trig: () => trig,
    sanSang: (async () => {
      for (const t of ['Code', 'NoiDung', 'HeThong', 'DuLieuDau', 'ChuyenDMS', 'BaoTri']) await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = '../apps-script/' + t + '.gs?' + Date.now(); s.onload = ok; s.onerror = loi; document.head.append(s); });
      if (nap()) return;
      const ch = ss.insertSheet('Cấu hình'); ch.appendRow(['Mục', 'Giá trị']);
      [['Email quản lý 1', 'quanly1@thu.test'], ['Email quản lý 2', 'quanly2@thu.test'], ['ID lịch Google (tự động)', 'L'], ['Link biểu mẫu khảo sát', 'https://ks.test']].forEach(r => ch.appendRow(r));
      window.taoTrangMuonPhong_(ss); window.caiDatHeThong();
      window.ghiCauHinh_('Google Client ID (đăng nhập trang quản lý)', 'THU');
      window.ghiCauHinh_('Email nhận thông báo mượn thiết bị (cách nhau bằng dấu phẩy)', 'quantri@thu.test');
      window.themDong_('nguoiDung', [
        { email: 'sv1@thu.test', hoTen: 'Sinh Viên Một', maSo: '122000001', sdt: '0900000003', lop: '22TT01', donVi: 'Khoa Công nghệ Thông tin', loai: 'Sinh viên', tao: new Date() }]);
      window._ch = null; luu();
    })(),
    veNut() {
      const o = document.createElement('div');
      o.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:8;background:#fff;border:1px solid #999;border-radius:8px;padding:6px 10px;font-size:13px';
      o.innerHTML = 'Chạy thử, vai: ' + ['sv1', 'nguoimoi'].map(v => `<button type="button" data-vai="${v}">${v}</button>`).join(' ');
      o.addEventListener('click', ev => { const v = ev.target.dataset.vai; if (v) window.THU.vao(v + '@thu.test'); });
      document.body.append(o);
    }
  };
})();
