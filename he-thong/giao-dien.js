/* Sáng/tối và Việt/Anh, dùng chung mọi trang. Đặt trong <head> để màu đúng ngay từ đầu.
 * Tiếng Việt là bản gốc trong mã. Bật tiếng Anh thì tải thêm tieng-anh.js và thay chữ khi trang vẽ ra;
 * câu nào chưa có trong từ điển thì giữ tiếng Việt. Tên người, mục đích mượn, dữ liệu người dùng nhập không dịch. */
(() => {
  const R = document.documentElement, minh = document.currentScript.src;
  const doc = k => { try { return localStorage.getItem(k); } catch { return null; } }, ghi = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const anh = doc('ngonNgu') === 'en';
  const toi = () => R.dataset.nen === 'toi';
  R.lang = anh ? 'en' : 'vi';
  if (doc('nen') === 'toi') R.dataset.nen = 'toi';
  const HINH = { mat: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.400 1.400M5.6 18.400 7 17M17 7l1.400-1.400"/>', trang: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>' };
  const nhanNen = () => anh ? (toi() ? 'Switch to light mode' : 'Switch to dark mode') : (toi() ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối');
  const hinhNen = () => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${toi() ? HINH.mat : HINH.trang}</svg>`;
  const nut = () => `<span class="gdNut" data-gd="nhom"><button type="button" data-gd="chu" lang="${anh ? 'vi' : 'en'}" aria-label="${anh ? 'Chuyển sang tiếng Việt' : 'Switch to English'}">${anh ? 'VI' : 'EN'}</button><button type="button" data-gd="nen" aria-label="${nhanNen()}">${hinhNen()}</button></span>`;
  const GD = window.GD = { anh, nut, dich: s => s, thieu: new Set() };
  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('button[data-gd]'); if (!b) return;
    if (b.dataset.gd === 'chu') { ghi('ngonNgu', anh ? 'vi' : 'en'); location.reload(); return; }
    if (toi()) delete R.dataset.nen; else R.dataset.nen = 'toi';
    ghi('nen', toi() ? 'toi' : 'sang');
    document.querySelectorAll('button[data-gd=nen]').forEach(x => { x.innerHTML = hinhNen(); x.setAttribute('aria-label', nhanNen()); });
  });
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-gd-cho]').forEach(o => { o.outerHTML = nut(); }));

  /* Điện thoại hay giữ trang cũ trong thẻ đang mở. Lúc mở và lúc quay lại thì so số ?v= với trang trên mạng, khác thì tự tải lại.
   * Đang điền, đang chọn máy, đang gửi thì để lần sau. Mỗi bản mới chỉ tự tải lại một lần. */
  const soBan = s => (s.match(/giao-dien\.js\?v=(\w+)/) || [])[1], banNay = soBan(minh); let lucXem = 0;
  const dangBan = () => document.querySelector('dialog[open]') || document.activeElement?.matches('input,select,textarea') || window.DANG_BAN?.() ||
    [...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=hidden]),textarea')].some(o => o.value !== o.defaultValue);
  const xemBanMoi = async () => {
    if (!banNay || document.hidden || Date.now() - lucXem < 60000) return; lucXem = Date.now();
    try {
      const moi = soBan(await (await fetch(location.pathname, { cache: 'no-store' })).text());
      if (!moi || moi === banNay || sessionStorage.getItem('daTaiBan') === moi || dangBan()) return;
      await fetch(location.pathname, { cache: 'reload' }); sessionStorage.setItem('daTaiBan', moi); location.reload();
    } catch {}   // mất mạng hoặc bị chặn lưu: dùng tiếp bản đang có
  };
  addEventListener('load', () => setTimeout(xemBanMoi, 800));
  document.addEventListener('visibilitychange', xemBanMoi); addEventListener('pageshow', ev => ev.persisted && xemBanMoi());
  if (!anh) return;

  /* ---------- tiếng Anh ---------- */
  const THU = { CN: 'Sun', T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat' };
  const SO = /(?:(?:T[2-7]|CN) )?\d{1,2}\/\d{1,2}(?:\/\d{4})?|\d{1,2}:\d{2}|\d+h\d\d|\d+(?:[.,]\d+)*/g, CHU = /\p{L}/u, VIET = /[à-ỹđ]/i;
  const chuan = s => s.normalize('NFC').replace(/\s+/g, ' ').trim(), so = t => t.replace(/^(T[2-7]|CN)(?= )/, x => THU[x]).replace(/^(\d+)h(\d\d)$/, '$1:$2');
  const nho = new Map(); let tu = null, mau = [];
  function dich1(s) {
    if (THU[s]) return THU[s];
    if (tu.has(s)) return tu.get(s);
    const ds = [], khung = s.replace(SO, x => { ds.push(so(x)); return '#'; }), dien = k => { let i = 0; return k.replace(/#/g, () => ds[i++] ?? ''); };
    if (ds.length && tu.has(khung)) return dien(tu.get(khung));
    if (ds.length && !CHU.test(khung)) return dien(khung);
    for (const [r, v] of mau) if (r.test(s)) return s.replace(r, (...a) => v.replace(/\$(\d)/g, (_, i) => dich1(a[i]) ?? a[i]));
    for (const c of ['; ', ' · ', ' → ', ', ']) if (s.includes(c)) { const p = s.split(c), q = p.map(x => dich1(x)); if (q.some(x => x != null) && (c === ' · ' || q.every((x, i) => x != null || !VIET.test(p[i])))) return q.map((x, i) => x ?? p[i]).join(c); }
    return null;
  }
  GD.dich = s0 => {
    const s = chuan(String(s0)); if (!s || !tu || !CHU.test(s)) return s0;
    if (!nho.has(s)) { if (nho.size > 4000) nho.clear(); nho.set(s, dich1(s)); if (nho.get(s) == null && VIET.test(s)) GD.thieu.add(s); }
    const k = nho.get(s); return k == null ? s0 : s0.match(/^\s*/)[0] + k + s0.match(/\s*$/)[0];
  };
  const NHAN = ['placeholder', 'aria-label', 'title', 'alt', 'data-n'], BO = 'script,style,textarea,[data-gd],[translate=no]';
  const chu = n => { const c = n.parentElement; if (!c || c.closest(BO)) return; const k = GD.dich(n.data); if (k === n.data) return; if (c.tagName === 'OPTION' && !c.hasAttribute('value')) c.setAttribute('value', c.text); n.data = k; };
  const nhan = o => { if (!o.closest(BO.replace('textarea,', ''))) for (const a of NHAN) if (o.hasAttribute(a)) { const v = o.getAttribute(a), k = GD.dich(v); if (k !== v) o.setAttribute(a, k); } };
  const cay = g => {
    if (g.nodeType === 3) return chu(g);
    if (g.nodeType !== 1) return;
    nhan(g); const w = document.createTreeWalker(g, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? chu(n) : nhan(n);
  };
  R.classList.add('choDich'); const mo = () => R.classList.remove('choDich'); setTimeout(mo, 2500);   // mạng chậm thì hiện tiếng Việt trước, dịch sau
  const s = document.createElement('script'); s.src = minh.replace('giao-dien.js', 'tieng-anh.js'); s.onerror = mo;
  s.onload = () => {
    tu = new Map(window.TIENG_ANH.chu.trim().split('\n').map(l => { const [, k, v] = l.match(/^((?:[^(]|\([^)]*\))*?) = (.*)$/); return [chuan(k), v.trim()];   /* dấu = trong ngoặc là chữ, không phải chỗ ngăn */ })); mau = window.TIENG_ANH.mau;
    const chay = () => {
      document.title = GD.dich(document.title); cay(document.body); mo();
      new MutationObserver(ds => { for (const m of ds) if (m.type === 'childList') m.addedNodes.forEach(cay); else if (m.type === 'characterData') chu(m.target); else nhan(m.target); })
        .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: NHAN });
    };
    document.body && document.readyState !== 'loading' ? chay() : document.addEventListener('DOMContentLoaded', chay);
  };
  document.head.append(s);
})();
