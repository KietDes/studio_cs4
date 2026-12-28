/* Vẽ phần hướng dẫn, nội quy, hỏi đáp. Dùng chung cho trang giới thiệu và trang mượn.
 * Dữ liệu: máy chủ trả về (sửa trong admin › Nội dung); chưa có thì dùng noi-dung-goc.js.
 * Mỗi ý viết "câu ngắn || nguyên văn": trang hiện câu ngắn, bấm vào thẻ mới mở nguyên văn. */
window.NoiDung = (() => {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boDau = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const HD = 'Hỏi đáp', NQ = 'Nội quy Studio';
  let phan = 'Mượn Studio', tim = '', het = false;
  const VE = {
    lich: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7M9.5 15l2 2 3.5-3.7"/>', but: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/><path d="M14 6.5 17.5 10"/>',
    thu: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>', anh: '<path d="M3 8.5h3.5L8.5 5.5h7l2 3H21V19H3z"/><circle cx="12" cy="13.3" r="3.6"/>',
    may: '<rect x="2.5" y="7" width="12.5" height="10.5" rx="2"/><path d="m15 11 6-3.2v9L15 13.6z"/>', duyet: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.2 9.4"/>', the: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.8" cy="11" r="2"/><path d="M5.8 16c.6-1.8 5.400-1.800 6 0M14.500 10H18M14.500 13.500H18"/>',
    phong: '<path d="M4 3.500h16M6 3.500v9.500c0 5 3 7 9 7h5M18 3.500v9"/>', tu: '<rect x="5" y="3" width="14" height="18" rx="1.500"/><path d="M12 3v18M9.500 11v2.500M14.500 11v2.500"/>', cuon: '<path d="M4 4h16M6 4v13h12V4M6 17c0 2.500 12 2.500 12 0"/>',
    ghe: '<path d="M7 3v10h10V3M7 8h10M7 13v8M17 13v8"/>', sach: '<path d="M12 3v7M8 10h8l1.500 10.500h-11zM10.500 15v5.500M13.500 15v5.500"/>', dien: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>', phat: '<path d="M12 3.500 21.500 20h-19zM12 10v4.500M12 17.300v.2"/>',
    gio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.300l3.500 2"/>', tra: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 0 11H8"/>', loa: '<rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="14.500" r="3.200"/><path d="M12 7v.1"/>', nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-5 14.200-5 15 0"/>', hoi: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.500c0-3.600 5.400-3.300 5.400-.2 0 2-2.700 2.200-2.700 4.200M12 16.800v.2"/>'
  };
  const hinh = k => `<svg class="ndI" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VE[k]}</svg>`;
  // Chọn hình theo chữ trong tiêu đề, để mục mới thêm trong admin cũng có hình
  const doan = (s, ds, k) => { s = boDau(s); return (ds.find(x => x[0].test(s)) || [0, k])[1]; };
  const H_MUC = [[/vi pham/, 'phat'], [/chup/, 'anh'], [/vo cuc/, 'phong'], [/tu do/, 'tu'], [/phong nen|treo/, 'cuon'], [/ghe/, 'ghe'], [/ve sinh/, 'sach'], [/dien|chay/, 'dien'], [/thiet bi trong/, 'loa'], [/giu cho|huy/, 'lich'], [/khi tra|cuoi/, 'tra'], [/nhan|su dung/, 'may'], [/thoi gian/, 'gio'], [/buoi/, 'nguoi']];
  const H_BUOC = [[/chup|hinh/, 'anh'], [/gio/, 'lich'], [/ghi|noi dung/, 'but'], [/email/, 'thu'], [/duyet|gui/, 'duyet'], [/the /, 'the'], [/thiet bi|may/, 'may']];
  const H_TAB = [[/noi quy/, 'phat'], [/thiet bi/, 'may'], [/studio/, 'phong'], [/giang vien/, 'nguoi'], [/hoi/, 'hoi']];
  const tach = y => { const i = y.indexOf('||'); return i < 0 ? { n: y, d: y } : { n: y.slice(0, i).trim(), d: y.slice(i + 2).trim() || y.slice(0, i).trim() }; };
  const goc = () => {
    const g = window.NOI_DUNG_GOC, t = s => s.replace(/\{(\w+)\}/g, (m, k) => g.so[k] ?? m);
    return { muc: g.muc.map(r => ({ phan: r[0], tieuDe: r[1], y: r[2].map(t), nhan: r[3] || '' })), hoiDap: g.hoiDap.map(r => ({ cauHoi: r[0], traLoi: t(r[1]) })), so: g.so };
  };
  const nguyenVan = (m, dau) => { const the = m.phan === NQ && m.y.length > 1 || /^Các bước$/.test(m.tieuDe) ? 'ol' : 'ul'; return `<${the}${the === 'ol' && dau > 1 ? ` start="${dau}"` : ''}>${m.y.map(y => `<li>${e(tach(y).d)}</li>`).join('')}</${the}>`; };
  const muc = (m, dau, mo) => {
    const ys = m.y.map(tach);
    if (/^Các bước$/.test(m.tieuDe)) return `<details class="ndB"${mo ? ' open' : ''}><summary aria-label="${e(m.phan)}: các bước, bấm để xem đầy đủ"><ol>${ys.map(y => `<li>${hinh(doan(y.n, H_BUOC, 'duyet'))}<b>${e(y.n)}</b></li>`).join('')}</ol></summary>${nguyenVan(m, 1)}</details>`;
    if (ys.length > 1 && ys.every(y => y.n.includes('|'))) return `<details class="ndS"${mo ? ' open' : ''}><summary aria-label="${e(m.tieuDe)}, bấm để xem đầy đủ"><ul>${ys.map(y => { const [a, b] = y.n.split('|'); return `<li><b>${e(a.trim())}</b><span>${e(b.trim())}</span></li>`; }).join('')}</ul></summary>${nguyenVan(m, 1)}</details>`;
    const phat = /vi phạm/i.test(m.tieuDe);
    return `<details class="ndM${phat ? ' phat' : ''}"${mo ? ' open' : ''}><summary>${hinh(doan(m.tieuDe, H_MUC, 'duyet'))}<div><h3>${e(m.tieuDe)}${m.nhan ? `<span class="ndN">${e(m.nhan)}</span>` : ''}</h3><ul class="ndY">${ys.map(y => `<li${/^không/i.test(y.n) ? ' class="cam"' : /bồi thường|khóa mượn|tính cho/i.test(y.n) ? ' class="luu"' : ''}>${e(y.n)}</li>`).join('')}</ul></div></summary>${nguyenVan(m, dau)}</details>`;
  };
  const hoi = (h, mo) => `<details class="ndH"${mo ? ' open' : ''}><summary>${e(h.cauHoi)}</summary><p>${e(h.traLoi)}</p></details>`;
  function than(d) {
    const q = boDau(tim).trim();
    if (q) {
      const m = d.muc.map(x => boDau(x.tieuDe).includes(q) ? x : { ...x, y: x.y.filter(y => boDau(y).includes(q)) }).filter(x => x.y.length), h = d.hoiDap.filter(x => boDau(x.cauHoi + ' ' + x.traLoi).includes(q));
      return m.length || h.length ? `<div class="ndK">${m.map(x => `<section><h3>${e(x.tieuDe)} <span>${e(x.phan)}</span></h3>${nguyenVan({ ...x, phan: '', tieuDe: '' }, 1)}</section>`).join('')}</div>${h.map(x => hoi(x, true)).join('')}` : `<p class="ndT">Không tìm thấy “${e(tim)}”. Thử từ ngắn hơn, hoặc nhắn Zalo cho quản lý.</p>`;
    }
    if (phan === HD) return d.hoiDap.map(x => hoi(x)).join('');
    let so = 1;
    return `<div class="ndL">${d.muc.filter(x => x.phan === phan).map(x => { const h = muc(x, phan === NQ ? so : 1, het); so += x.y.length; return h; }).join('')}</div>
      <button type="button" class="ndX" aria-pressed="${het}">${het ? 'Thu gọn' : 'Xem nguyên văn'}</button>`;
  }
  return {
    goc,
    chon: p => { phan = p; tim = ''; },
    ve(o, d) {
      d = d && d.muc && d.muc.length ? d : goc();
      const ds = [...new Set(d.muc.map(m => m.phan))].concat(d.hoiDap.length ? HD : []);
      if (!ds.includes(phan)) phan = ds[0];
      const ten = p => p.replace(/^Mượn /, '').replace(/ Studio$/, '').replace(/ phụ trách$/, '').replace(/^./, c => c.toUpperCase());
      o.innerHTML = `<div class="nd"><div class="ndTab" role="tablist">${ds.map(p => `<button type="button" role="tab" data-p="${e(p)}" aria-label="${e(p)}">${hinh(doan(p, H_TAB, 'duyet'))}<span>${e(ten(p))}</span></button>`).join('')}</div>
        <div class="ndO" aria-live="polite"></div>
        <div class="ndC"><input class="ndQ" type="search" placeholder="Tìm nhanh, ví dụ: qua đêm" aria-label="Tìm trong hướng dẫn, nội quy" value="${e(tim)}"><p>Nội quy bản ${e(d.so.phienBan)}, ${e(d.so.ngayBanHanh)}</p></div></div>`;
      const veO = () => { o.querySelector('.ndO').innerHTML = than(d); o.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-selected', !tim.trim() && b.dataset.p === phan)); };
      o.oninput = ev => { if (ev.target.classList.contains('ndQ')) { tim = ev.target.value; veO(); } };
      o.onclick = ev => {
        const b = ev.target.closest('[data-p]'); if (b) { phan = b.dataset.p; tim = o.querySelector('.ndQ').value = ''; veO(); }
        if (ev.target.closest('.ndX')) { het = !het; veO(); }
      };
      veO();
    }
  };
})();
