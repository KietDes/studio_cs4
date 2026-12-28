/* Vẽ phần hướng dẫn, nội quy, hỏi đáp. Dùng chung cho trang giới thiệu và trang mượn.
 * Dữ liệu: máy chủ trả về (sửa trong admin › Nội dung); chưa có thì dùng noi-dung-goc.js.
 * Mỗi ý viết "câu ngắn || nguyên văn". Các bước: câu ngắn là tên bước, nguyên văn là lời giải thích.
 * Nội quy: chỉ hiện câu ngắn, bấm vào từng điều để đọc nguyên văn. Không bao giờ hiện hai bản cùng lúc ở hai nơi. */
window.NoiDung = (() => {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boDau = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  /* Tên phần là khóa trong Sheet nên giữ nguyên, chỉ đổi chữ hiện ra. */
  const TEN = { 'Mượn Studio': 'Mượn phim trường', 'Nội quy Studio': 'Nội quy phim trường' }, tenPhan = p => TEN[p] || p;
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
  const H_TAB = [[/noi quy/, 'phat'], [/thiet bi/, 'may'], [/studio/, 'phong'], [/giang vien/, 'nguoi'], [/hoi/, 'hoi']];
  const tach = y => { const i = y.indexOf('||'); return i < 0 ? { n: y, d: y } : { n: y.slice(0, i).trim(), d: y.slice(i + 2).trim() || y.slice(0, i).trim() }; };
  const goc = () => {
    const g = window.NOI_DUNG_GOC, t = s => s.replace(/\{(\w+)\}/g, (m, k) => g.so[k] ?? m);
    return { muc: g.muc.map(r => ({ phan: r[0], tieuDe: r[1], y: r[2].map(t), nhan: r[3] || '' })), hoiDap: g.hoiDap.map(r => ({ cauHoi: r[0], traLoi: t(r[1]) })), so: g.so };
  };
  const cau = (t, d) => t.replace(/[.\s]+$/, '') === d.replace(/[.\s]+$/, '');
  /** Các bước: một cột dọc, đọc từ trên xuống như chỉ đường. */
  const buoc = ys => `<ol class="ndB">${ys.map(y => `<li><b>${e(y.n)}</b>${cau(y.n, y.d) ? '' : `<p>${e(y.d)}</p>`}</li>`).join('')}</ol>`;
  /** Con số cần nhớ. */
  const so4 = ys => `<ul class="ndS">${ys.map(y => { const [a, b] = y.n.split('|'); return `<li><b>${e(a.trim())}</b><span>${e(b.trim())}</span></li>`; }).join('')}</ul>`;
  /** Một nhóm điều: hình, tên nhóm, từng điều một dòng; bấm dòng nào mở nguyên văn dòng đó. */
  const muc = (m, dau, danhSo) => {
    const ys = m.y.map(tach), dauMuc = `<h3>${hinh(doan(m.tieuDe, H_MUC, 'duyet'))}<span>${e(m.tieuDe)}</span>${m.nhan ? `<em>${e(m.nhan)}</em>` : ''}</h3>`;
    if (/^Các bước$/.test(m.tieuDe)) return `<section class="ndP">${buoc(ys)}</section>`;
    if (ys.length > 1 && ys.every(y => y.n.includes('|'))) return `<section class="ndP">${dauMuc}${so4(ys)}</section>`;
    return `<section class="ndP${/vi phạm/i.test(m.tieuDe) ? ' phat' : ''}">${dauMuc}<ul class="ndD">${ys.map((y, i) => { const lop = /^không/i.test(y.n) ? 'cam' : /bồi thường|khóa mượn|tính cho/i.test(y.n) ? 'luu' : '', dauDong = `<i class="${lop}">${danhSo ? dau + i : ''}</i>`;
      return cau(y.n, y.d) ? `<li><div>${dauDong}<span>${e(y.n)}</span></div></li>` : `<li><details${het ? ' open' : ''}><summary>${dauDong}<span>${e(y.n)}</span></summary><p>${e(y.d)}</p></details></li>`; }).join('')}</ul></section>`;
  };
  const hoi = (h, mo) => `<details class="ndH"${mo ? ' open' : ''}><summary>${e(h.cauHoi)}</summary><p>${e(h.traLoi)}</p></details>`;
  function than(d) {
    const q = boDau(tim).trim(), co = s => boDau(s).includes(q) || !!window.GD?.anh && boDau(window.GD.dich(s)).includes(q);
    if (q) {
      const m = d.muc.map(x => co(x.tieuDe) ? x : { ...x, y: x.y.filter(y => co(y) || co(tach(y).d)) }).filter(x => x.y.length), h = d.hoiDap.filter(x => co(x.cauHoi) || co(x.traLoi));
      return m.length || h.length ? m.map(x => `<section class="ndP"><h3>${hinh(doan(x.tieuDe, H_MUC, 'duyet'))}<span>${e(x.tieuDe)}</span><em>${e(tenPhan(x.phan))}</em></h3><ul class="ndD">${x.y.map(y => `<li><div><i></i><span>${e(tach(y).d)}</span></div></li>`).join('')}</ul></section>`).join('') + h.map(x => hoi(x, true)).join('') : `<p class="ndT">Không tìm thấy “${e(tim)}”. Thử từ ngắn hơn, hoặc nhắn Zalo cho quản lý.</p>`;
    }
    if (phan === HD) return d.hoiDap.map(x => hoi(x)).join('');
    const ds = d.muc.filter(x => x.phan === phan), nq = phan === NQ; let so = 1;
    const the = ds.map(x => { const h = muc(x, so, nq && !/vi phạm/i.test(x.tieuDe)); so += x.y.length; return [/vi phạm/i.test(x.tieuDe) ? 0 : 1, h]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);   // mức xử lý đứng đầu trang
    return `${phim(phan)}<div class="ndL${nq ? ' ndNq' : ''}">${the.join('')}</div>${/<details/.test(the.join('')) ? `<button type="button" class="ndX" aria-pressed="${het}">${het ? 'Thu gọn' : 'Mở nguyên văn tất cả'}</button>` : ''}`;
  }
  /* Video hướng dẫn: một file, mỗi phần bắt đầu ở một giây khác nhau. Chưa có video thì để trống. */
  const GOC_WEB = document.currentScript?.src ? new URL('../', document.currentScript.src).href : 'https://kietdes.github.io/studio_cs4/';
  const VIDEO = { nguon: GOC_WEB + 'assets/huong-dan-muon.mp4', anh: GOC_WEB + 'assets/huong-dan-muon.webp', chu: 'Video hướng dẫn 1 phút 22 giây, có tiếng Việt và phụ đề tiếng Anh.', moc: { 'Mượn Studio': 14.6, 'Mượn thiết bị': 32.5, 'Nội quy Studio': 62.9 } };
  const phim = p => VIDEO && p in VIDEO.moc ? `<figure class="ndV"><video controls playsinline preload="none" poster="${VIDEO.anh}" src="${VIDEO.nguon}#t=${VIDEO.moc[p]}"></video><figcaption>${VIDEO.chu}</figcaption></figure>` : '';
  return {
    goc, tenPhan,
    chon: p => { phan = p; tim = ''; },
    ve(o, d) {
      d = d && d.muc && d.muc.length ? d : goc();
      const ds = [...new Set(d.muc.map(m => m.phan))].concat(d.hoiDap.length ? HD : []);
      if (!ds.includes(phan)) phan = ds[0];
      const ten = p => tenPhan(p).replace(/^Mượn /, '').replace(/^(Nội quy) .*/, '$1').replace(/ phụ trách$/, '').replace(/^./, c => c.toUpperCase());
      o.innerHTML = `<div class="nd"><div class="ndBen"><input class="ndQ" type="search" placeholder="Tìm nhanh, ví dụ: qua đêm" aria-label="Tìm trong hướng dẫn, nội quy" value="${e(tim)}"><div class="ndTab" role="tablist">${ds.map(p => `<button type="button" role="tab" data-p="${e(p)}" aria-label="${e(tenPhan(p))}">${hinh(doan(p, H_TAB, 'duyet'))}<span>${e(ten(p))}</span></button>`).join('')}</div></div>
        <div class="ndO" aria-live="polite"></div><p class="ndC">Nội quy bản ${e(d.so.phienBan)}, ${e(d.so.ngayBanHanh)}</p></div>`;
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
