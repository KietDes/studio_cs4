/* Đo giao diện khi chạy thử: boTrang(ds) dò câu chưa dịch, doTrang(ds, hop) đo tương phản, tràn khung, nút nhỏ. Gọi trong bảng điều khiển sau khi đăng nhập. */
window.boTrang = async (ds) => { const n=t=>new Promise(r=>setTimeout(r,t)); const hop=document.getElementById('hop');
 for (const h of ds) { location.hash='#'+h; await n(350);
  document.querySelectorAll('.tab button').forEach(()=>0);
  for (let i=0;i<document.querySelectorAll('.tab button').length;i++){ document.querySelectorAll('.tab button')[i].click(); await n(150);} 
  for (const v of ['suaTb','themNhieu','suaTk','suaNd','suaHoiDap','duyetGH','tuChoi','giao','nhanLai','giaoPhong','nhanPhong','huyPhieu','huyPhong','lapPhieu','lapPhong','baoSuCo','xinGiaHan','xuLySuCo','moGopY','hoiTroLy','toi','doiMk','khoaMuon','mucThem','gopY','troLy','nhac'].filter(x=>x!=='nhac')) { const b=document.querySelector(`#app [data-viec="${v}"]`); if(b){ b.click(); await n(200); if(hop.open) hop.close(); await n(30);} } }
 return [...GD.thieu]; };
window.doTrang = async (ds, hopViec=[]) => { const n=t=>new Promise(r=>setTimeout(r,t)), kq=new Set();
 const mau=c=>{const m=c.match(/[\d.]+/g).map(Number);return m.length<4?[...m.slice(0,3),1]:m}, tron=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1), L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const nen=o=>{const x=[];let p=o;while(p){const s=getComputedStyle(p);if(s.backgroundImage!=='none')return null;const c=mau(s.backgroundColor);if(c[3]>0)x.push(c);if(c[3]===1)break;p=p.parentElement}let b=[255,255,255,1];for(const c of x.reverse())b=tron(c,b);return b};
 const quet=t=>{ const g=document.getElementById('hop')?.open?document.getElementById('hop'):document.body;
  if(document.documentElement.scrollWidth>innerWidth+1){ const w=[...document.querySelectorAll('body *')].filter(o=>o.getBoundingClientRect().right>innerWidth+1&&!o.closest('.bangCuon,.tab,[style*=overflow]')).slice(0,2).map(o=>o.tagName+'.'+o.className); kq.add(t+' TRAN '+document.documentElement.scrollWidth+' '+w); }
  for(const o of g.querySelectorAll('*')){ if(!o.checkVisibility?.({opacityProperty:true,visibilityProperty:true}))continue; const r=o.getBoundingClientRect(); if(!r.width||o.closest('[style*="fixed"]'))continue;
   if([...o.childNodes].some(c=>c.nodeType===3&&c.data.trim())){const b=nen(o);if(b){const s=getComputedStyle(o);const f=tron(mau(s.color),b),a=L(f),c=L(b),k=(Math.max(a,c)+.05)/(Math.min(a,c)+.05),to=parseFloat(s.fontSize)>=24||parseFloat(s.fontSize)>=18.6&&s.fontWeight>=700;if(k<(to?3:4.5)&&!o.closest(':disabled,[aria-disabled=true]'))kq.add(t+' MO '+k.toFixed(1)+' '+o.tagName+'.'+o.className+' "'+o.textContent.trim().slice(0,24)+'"')}}
   if(innerWidth<600&&o.matches('button,a.nut,select,input:not([type=checkbox]):not([type=radio]):not([type=hidden])')&&r.height<36)kq.add(t+' NHO '+Math.round(r.height)+' '+o.tagName+'.'+o.className+' "'+o.textContent.trim().slice(0,20)+'"');
  }};
 for(const h of ds){location.hash='#'+h;await n(300);quet(h);for(const v of hopViec){const b=document.querySelector(`#app [data-viec="${v}"]`);if(b){b.click();await n(200);quet(h+'>'+v);if(hop.open)hop.close();await n(30)}}}
 return [...kq];};
