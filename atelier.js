/* moodbook — Atelier : éditeur de pages (essai)
   Modèle : un bloc (contenant) porte sa géométrie, son fond, son contour, ses coins, son opacité ;
   son contenu (photo ou texte) a ses propres réglages (cadrage, zoom). Les blocs vivent sur des calques.
   Unité interne : le point (1/72 de pouce). Coordonnées dans la planche : x depuis le bord gauche de la page de gauche. */
(function(){
'use strict';
const PT=25.4/72;const mm=v=>(v*PT);const pt=v=>v/PT;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const uid=()=>'i'+Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const r1=v=>Math.round(v*10)/10;
const fr=v=>String(r1(v)).replace('.',',');
const num=s=>{const v=parseFloat(String(s).replace(',','.'));return isFinite(v)?v:null};
const LAYERS=[['folio','Numéros de page'],['textes','Textes'],['photos','Photos'],['fond','Fond']];   // du dessus vers le dessous
const LZ={fond:0,photos:1000,textes:2000,folio:3000};
const ic=(d,w)=>`<svg viewBox="0 0 16 16" width="${w||16}" height="${w||16}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const I={notes:ic('M4.5 2.5h6.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4.5zM4.5 2.5v11M6.8 5.5h2.6M6.8 8h2.6'),sel:ic('M3.5 2.5v10l2.8-2.6 1.9 4 1.7-.8-1.9-3.9h3.8z'),txt:ic('M3 4V3h10v1M8 3v10M6 13h4'),hand:ic('M5.5 8V3.6a1 1 0 0 1 2 0V7m0-3.9a1 1 0 0 1 2 0V7m0-3a1 1 0 0 1 2 0v5.2c0 2.6-1.5 4.3-3.8 4.3-1.8 0-2.7-.8-3.6-2.3L3.4 8.9c-.5-.9.7-1.7 1.4-.9l.7.9'),
  back:ic('M9.5 3.5 5 8l4.5 4.5'),undo:ic('M5.5 3.5 3 6l2.5 2.5M3 6h6a3.5 3.5 0 0 1 0 7H6'),redo:ic('M10.5 3.5 13 6l-2.5 2.5M13 6H7a3.5 3.5 0 0 0 0 7h3'),
  pages:ic('M2.5 3.5h5v9h-5zM8.5 3.5h5v9h-5z'),photos:ic('M2.5 3.5h11v9h-11zM2.5 10.5l3-3 2.5 2.5 2-2 3.5 3.5M10.5 6.2h.01'),layers:ic('M8 2.5 13.5 5.5 8 8.5 2.5 5.5zM2.5 8 8 11 13.5 8M2.5 10.5 8 13.5 13.5 10.5'),type:ic('M3 13 6.5 3h1L11 13M4.4 9.5h5.2M12 7.5v5.5M12 9.2c1.6-1.6 3-.4 1.5 1.2'),
  eye:ic('M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8zM8 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z'),eyeoff:ic('M2 2.5l12 11M6.3 4.1A6 6 0 0 1 8 3.8c4.1 0 6.5 4.2 6.5 4.2a11 11 0 0 1-2 2.4M10 11.7a6 6 0 0 1-2 .5C3.9 12.2 1.5 8 1.5 8a11 11 0 0 1 2.6-2.8'),
  lock:ic('M4.5 7.5h7v5.5h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2'),unlock:ic('M4.5 7.5h7v5.5h-7zM6 7.5V5.5a2 2 0 0 1 3.8-.9'),link:ic('M6.8 9.2a2.4 2.4 0 0 0 3.4 0l2-2a2.4 2.4 0 0 0-3.4-3.4l-.8.8M9.2 6.8a2.4 2.4 0 0 0-3.4 0l-2 2a2.4 2.4 0 0 0 3.4 3.4l.8-.8'),
  rotL:ic('M4 3v3.5h3.5M4.2 6.5A5 5 0 1 1 3 9.5'),rotR:ic('M12 3v3.5H8.5M11.8 6.5A5 5 0 1 0 13 9.5'),fill:ic('M2.5 2.5h11v11h-11zM5 5h6v6H5z'),fit:ic('M2.5 2.5h11v11h-11zM4.5 6h7v4h-7z'),
  flipH:ic('M8 2v12M6 4.5 2.5 8 6 11.5zM10 4.5 13.5 8 10 11.5z'),flipV:ic('M2 8h12M4.5 6 8 2.5 11.5 6zM4.5 10 8 13.5 11.5 10z'),
  extras:ic('M8 2l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.5l.8-4.2L2 6.4l4.2-.5z'),
  swap:ic('M3 5.5h9M9.5 3 12 5.5 9.5 8M13 10.5H4M6.5 8 4 10.5 6.5 13',14),plus:ic('M8 3v10M3 8h10'),front:ic('M8 13V3M4.5 6.5 8 3l3.5 3.5'),backw:ic('M8 3v10M4.5 9.5 8 13l3.5-3.5'),
  alL:ic('M2 3h12M2 6.3h8M2 9.6h12M2 13h7'),alC:ic('M2 3h12M4 6.3h8M2 9.6h12M4.5 13h7'),alR:ic('M2 3h12M6 6.3h8M2 9.6h12M7 13h7'),alJ:ic('M2 3h12M2 6.3h12M2 9.6h12M2 13h12'),trash:ic('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9')};

let S=null;   // état de la séance ouverte

/* ---------- document ---------- */
function newDoc(o){return {v:1,pw:o.pageW,ph:o.pageH,layers:{},spreads:{}}}
// Deux modèles de livre : classique (page 1 seule à droite, puis 2-3, 4-5…) ou planches doubles (couverture 4e · 1re, puis 1-2, 3-4…)
function spreadKeys(n,dbl){const k=[0];for(let L=dbl?1:2;L<=n;L+=2)k.push(L);return k}
const pagesOf=k=>S.dbl?(k===0?['4e','1re']:[k,k+1]):(k===0?[null,1]:[k,k+1<=S.o.pageCount?k+1:null]);
const isNum=p=>typeof p==='number';
const keyOfPage=p=>S.dbl?(p%2?p:p-1):(p<2?0:p-(p%2));const rightPage=p=>S.dbl?p%2===0:(p===1||p%2===1);
const touched=k=>!!S.doc.spreads[k];
function itemsOfSeed(k){if(!S.seedCache.has(k))S.seedCache.set(k,(S.o.seed(k)||[]).map((it,i)=>Object.assign({id:'s'+k+'_'+i},it)));return S.seedCache.get(k)}
function itemsOf(k){const s=S.doc.spreads[k];return s?s.items:itemsOfSeed(k)}
function own(k){if(!S.doc.spreads[k])S.doc.spreads[k]={items:clone(itemsOf(k))};return S.doc.spreads[k].items}   // la planche devient autonome dès qu'on la modifie
const find=(k,id)=>itemsOf(k).find(i=>i.id===id);
const layerOf=it=>it.l||(it.k==='txt'?'textes':it.k==='img'?'photos':'fond');
const lay=id=>S.doc.layers[id]||{};
const editable=it=>!lay(layerOf(it)).locked&&!lay(layerOf(it)).hidden;

/* ---------- historique ---------- */
function begin(k){S.pend={k,before:touched(k)?clone(S.doc.spreads[k]):null};return own(k)}
function cancel(){const p=S.pend;if(!p)return;S.pend=null;if(p.before)S.doc.spreads[p.k]=p.before;else delete S.doc.spreads[p.k]}
function stamp(k,was){const sp=S.doc.spreads[k];if(!sp)return;const now=Date.now();const B=new Map(was.map(i=>[i.id,JSON.stringify(i)]));const ids=new Set();
  for(const it of sp.items){ids.add(it.id);if(B.get(it.id)!==JSON.stringify(it))it.m=now}
  for(const i of was)if(!ids.has(i.id)){sp.del=sp.del||{};sp.del[i.id]=now}}
function mergeDocs(mine,theirs){if(!mine)return theirs;if(!theirs)return mine;if((mine.sv||0)!==(theirs.sv||0))return (mine.sv||0)>=(theirs.sv||0)?mine:theirs;   // structure changed on one side: no block merge
  const out=clone(mine);const keys=new Set([...Object.keys(mine.spreads||{}),...Object.keys(theirs.spreads||{})]);
  for(const k of keys){const A=mine.spreads[k],B=theirs.spreads[k];if(!A){out.spreads[k]=clone(B);continue}if(!B)continue;const da=A.del||{},db=B.del||{};const ia=new Map(A.items.map(i=>[i.id,i])),ib=new Map(B.items.map(i=>[i.id,i]));const items=[];
    for(const it of A.items){const o=ib.get(it.id);if(o)items.push((o.m||0)>(it.m||0)?clone(o):it);else if(!(db[it.id]&&db[it.id]>=(it.m||0)))items.push(it)}
    for(const it of B.items){if(ia.has(it.id))continue;if(!(da[it.id]&&da[it.id]>=(it.m||0)))items.push(clone(it))}
    out.spreads[k]={items:clone(items)};const del=Object.assign({},db,da);if(Object.keys(del).length)out.spreads[k].del=del}
  return out}
function commit(label){const p=S.pend;if(!p)return;stamp(p.k,p.before?p.before.items:itemsOfSeed(p.k));const after=clone(S.doc.spreads[p.k]);
  if(p.before?JSON.stringify(p.before)===JSON.stringify(after):JSON.stringify(after.items)===JSON.stringify(itemsOfSeed(p.k)))return cancel();S.pend=null;
  sendDiff(p.k,p.before?p.before.items:itemsOfSeed(p.k),after.items);S.undo.push({k:p.k,before:p.before,after,label});if(S.undo.length>200)S.undo.shift();S.redo.length=0;changed();touch(p.k)}
function head(k){return `<span class="at-spn">${esc(spLabel(k))}</span>${touched(k)?'':'<span class="at-seed" title="Cette planche suit encore la conception. Elle devient autonome dès la première modification.">suit la conception</span>'}`}
function touch(k){const el=spEl(k);if(el)el.querySelector('.at-sph').innerHTML=head(k);const m=S.root.querySelector(`.k-pp[data-k="${k}"] .k-pp-m`);if(m)m.innerHTML=mini(k)}
function applyHist(h,dir){const st=dir<0?h.before:h.after;const was=clone(itemsOf(h.k));const wdel=(S.doc.spreads[h.k]&&S.doc.spreads[h.k].del)||null;if(st){S.doc.spreads[h.k]=clone(st);if(wdel)S.doc.spreads[h.k].del=Object.assign({},wdel,S.doc.spreads[h.k].del||{});stamp(h.k,was)}else delete S.doc.spreads[h.k];sendDiff(h.k,was,itemsOf(h.k));S.sel=new Set();S.content=null;S.edit=null;drawSpread(h.k);goTo(h.k,true);changed();chrome()}
function undo(){const h=S.undo.pop();if(!h)return flash('Rien à annuler');S.redo.push(h);applyHist(h,-1);flash('Annulé : '+h.label)}
function redo(){const h=S.redo.pop();if(!h)return flash('Rien à rétablir');S.undo.push(h);applyHist(h,1);flash('Rétabli : '+h.label)}
function changed(){S.dirty=true;setState('Enregistrement…');clearTimeout(S.saveT);S.saveT=setTimeout(flush,700)}
function flush(){clearTimeout(S.saveT);if(!S||!S.dirty)return;S.dirty=false;try{S.o.onChange(clone(S.doc));setState('Enregistré')}catch(e){setState('Non enregistré');console.error(e)}}
function setState(t){const e=S.root.querySelector('.at-state');if(e)e.textContent=t}
function flash(t){const e=S.root.querySelector('.at-flash');e.textContent=t;e.classList.add('on');clearTimeout(flash.t);flash.t=setTimeout(()=>e.classList.remove('on'),1800)}

/* ---------- rendu ---------- */
function shell(){const o=S.o;
  S.root.innerHTML=`<div class="at-top"><button class="at-b" data-a="close" title="Revenir au livre">${I.back}<span>Livre</span></button><b class="at-title">${esc(o.title)}</b>${S.simple?'':'<span class="at-tag">Atelier</span>'}
      <span class="at-grow"></span><span class="at-peers"></span><span class="at-state"></span>${o.canSwitchMode?`<button class="at-b" data-a="mode" title="${S.simple?'Tous les réglages : calques, mesures, outils':'L\'essentiel : photos, textes, composition'}">${S.simple?'Vue complète':'Vue simple'}</button>`:''}${o.exportBook?`<button class="at-b" data-a="export" title="Fichier pour la finalisation dans le logiciel de mise en page">Exporter</button>`:''}
      <button class="at-b ico" data-a="undo" title="Annuler (⌘Z)">${I.undo}</button><button class="at-b ico" data-a="redo" title="Rétablir (⇧⌘Z)">${I.redo}</button>
      <span class="at-zoom"><button class="at-b ico" data-a="zout" title="Réduire">−</button><button class="at-b" data-a="zfit" title="Ajuster la planche à la fenêtre"><span class="at-zv"></span></button><button class="at-b ico" data-a="zin" title="Agrandir">+</button></span></div>
    <div class="at-ctl"></div>
    <div class="at-body"><div class="at-tools" role="toolbar" aria-label="Outils">${[['sel','Sélection (V)'],['txt','Texte (T)'],['hand','Main (H, ou Espace maintenu)']].map(([t,l])=>`<button class="at-tool" data-a="tool" data-t="${t}" title="${l}" aria-label="${l}">${I[t]}</button>`).join('')}</div>
      <div class="at-stage" tabindex="0"><div class="at-flow"></div></div>
      <aside class="at-side"><div class="at-tabs" role="tablist">${[['pages','Pages'],['photos','Photos'],['layers','Calques'],['type','Texte'],['extras','Extras'],['notes','Journal']].filter(([t])=>!(S.simple&&t==='layers')&&!(t==='notes'&&!S.o.journal)).map(([t,l])=>`<button class="at-tab" role="tab" data-a="panel" data-p="${t}" title="${l}">${I[t]}<span>${l}</span></button>`).join('')}</div><div class="at-panel"></div></aside></div>
    <div class="at-flash" role="status"></div>`;
  S.stage=S.root.querySelector('.at-stage');S.flow=S.root.querySelector('.at-flow');
  S.flow.innerHTML=S.keys.map(k=>`<section class="at-sp" data-k="${k}"><header class="at-sph"></header><div class="at-sheet"><div class="at-in"></div></div>${S.o.canStructure?`<button class="at-add" data-a="addsp" data-k="${k}" title="Ajouter une double page ici" aria-label="Ajouter une double page après cette planche">${I.plus}</button>`:''}</section>`).join('');
  S.io=new IntersectionObserver(es=>{for(const e of es){const k=+e.target.dataset.k;if(e.isIntersecting){S.vis.add(k);drawSpread(k)}else{S.vis.delete(k);if(!hasSel(k)&&S.edit==null){unmountMods(k);e.target.querySelector('.at-in').innerHTML=''}e.target.dataset.drawn=''}}},{root:S.stage,rootMargin:'120% 0px'});
  S.flow.querySelectorAll('.at-sp').forEach(e=>S.io.observe(e));
  bindStage();measure();setZoom(S.z,true);chrome();measure();
  if(window.ResizeObserver){if(S.ro)S.ro.disconnect();S.ro=new ResizeObserver(()=>measure());for(const s of ['.at-top','.at-ctl','.at-side'])S.ro.observe(S.root.querySelector(s))}
}
const hasSel=k=>S.selK===k&&S.sel.size>0;
const spEl=k=>S.flow.querySelector(`.at-sp[data-k="${k}"]`);
function spLabel(k){const [l,r]=pagesOf(k);const n=S.o.spreadName?S.o.spreadName(k):'';return (S.dbl&&k===0?'Couverture · 4e et 1re':k===0?'Page 1':r?`Pages ${l}–${r}`:`Page ${l}`)+(n?' · '+n:'')}
function insets(){const r=S.root;if(!r.classList.contains('glass'))return {t:0,l:0,r:0};const q=s=>r.querySelector(s);const top=q('.at-top'),ctl=q('.at-ctl'),tl=q('.at-tools'),sd=q('.at-side');return {t:(top?top.offsetHeight:0)+(ctl?ctl.offsetHeight:0),l:tl?tl.offsetWidth:0,r:sd?sd.offsetWidth:0}}
function measure(){if(!S)return;const wide=window.matchMedia('(min-width:901px)').matches;S.root.classList.toggle('glass',wide);const i=insets();S.root.style.setProperty('--at-th',i.t+'px');S.root.style.setProperty('--at-il',i.l+'px');S.root.style.setProperty('--at-ir',i.r+'px')}
function setZoom(z,quiet,anchor){z=clamp(z,.08,6);const st=S.stage;const ii=insets();const a=anchor||{x:ii.l+(st.clientWidth-ii.l-ii.r)/2,y:ii.t+(st.clientHeight-ii.t)/2};const fx=(st.scrollLeft+a.x)/S.z,fy=(st.scrollTop+a.y)/S.z;
  S.z=z;const d=S.doc;S.root.style.setProperty('--z',z);S.root.style.setProperty('--iz',1/z);S.root.style.setProperty('--sw',2*d.pw*z+'px');S.root.style.setProperty('--sh',d.ph*z+'px');S.root.style.setProperty('--pb',Math.round(d.pw*.45*z)+'px');S.root.style.setProperty('--gap',Math.round(d.ph*.3*z)+'px');S.root.classList.toggle('tiny',d.ph*.3*z<44);
  if(!quiet){st.scrollLeft=fx*z-a.x;st.scrollTop=fy*z-a.y}
  const zv=S.root.querySelector('.at-zv');if(zv)zv.textContent=Math.round(z*100)+' %'}
function fitZoom(){const st=S.stage;const ii=insets();const z=Math.min((st.clientWidth-ii.l-ii.r-80)/(2*S.doc.pw*1.12),(st.clientHeight-ii.t-90)/S.doc.ph);return clamp(z,.1,3)}
function photoOf(p){const u=p&&S.o.photo?S.o.photo(p):null;return u||null}
function itemCss(it){const z=LZ[layerOf(it)]+(it.z||0);return `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;z-index:${z};${it.r?`transform:rotate(${it.r}deg);`:''}${it.op!=null&&it.op<100?`opacity:${it.op/100};`:''}`}
function boxCss(it){let s='';if(it.fx||it.fy)s+=`transform:scale(${it.fx?-1:1},${it.fy?-1:1});`;if(it.fill)s+=`background:${it.fill};`;const rd=it.sh==='ov'?'50%':it.rad?it.rad+'px':'';if(rd)s+=`border-radius:${rd};`;return s}
function skCss(it){const k=it.sk;if(!k||!k.w)return '';const rd=it.sh==='ov'?'50%':it.rad?it.rad+'px':'';return `border:${k.w}px ${k.st==='dash'?'dashed':k.st==='dot'?'dotted':'solid'} ${k.c||'#000'};${rd?`border-radius:${rd};`:''}`}
const hasImg=i=>!!(i&&i.img&&(i.img.p||i.img.rf));
function imgHtml(it){const c=it.img;if(!hasImg(it))return `<span class="it-empty">${I.photos}</span>`;const ph=c.p?photoOf(c.p):null;
  if(!ph||!ph.url){   // photo not on this device: the same area of the original page preview stands in for it
    const u=c.rf&&S.o.crop?S.o.crop(c.rf[0]):'';const w=c.p?` data-wait="1"`:'';
    if(u)return `<img draggable="false" alt="" class="rfi"${w} src="${esc(u)}" style="position:absolute;max-width:none;left:${-c.rf[1]/c.rf[3]*100}%;top:${-c.rf[2]/c.rf[4]*100}%;width:${100/c.rf[3]}%;height:${100/c.rf[4]}%">`;
    return `<span class="it-miss" data-wait="1">${esc((c.p||'').split('/').pop())}</span>`}
  const px=c.ox==null?50:c.ox,py=c.oy==null?50:c.oy;
  return `<img draggable="false" alt="" src="${esc(ph.url)}" style="object-fit:${c.fit==='fit'?'contain':'cover'};object-position:${px}% ${py}%;transform-origin:${px}% ${py}%;${c.z&&c.z!==1||c.r?`transform:scale(${c.z||1}) rotate(${c.r||0}deg);`:''}">`}
function paraCss(p){return `font-size:calc(${p.sz||10}px*var(--tf,1));line-height:calc(${p.ld||Math.round((p.sz||10)*1.25)}px*var(--tf,1));text-align:${{l:'left',c:'center',r:'right',j:'justify'}[p.al||'l']};${p.ff?`font-family:'${String(p.ff).replace(/["'\\<>]/g,'')}',var(--at-font);`:''}${p.wt?`font-weight:${p.wt};`:''}${p.it?'font-style:italic;':''}${p.col?`color:${p.col};`:''}${p.caps?'text-transform:uppercase;':''}${p.sb?`margin-top:calc(${p.sb}px*var(--tf,1));`:''}`}
function txtParas(it){const t=it.tx||{};if(t.tk&&S.o.text){const ps=S.o.text(t.tk);if(ps&&ps.length)return ps.map((x,i)=>Object.assign({},(t.paras||[])[Math.min(i,(t.paras||[]).length-1)]||{},{t:x}))}return t.paras||[]}
function txtHtml(it){const t=it.tx||{};const ins=t.ins||[0,0,0,0];const ps=txtParas(it);
  return `<div class="k-tx" style="padding:${ins[0]}px ${ins[3]}px ${ins[2]}px ${ins[1]}px;justify-content:${{c:'center',b:'flex-end'}[t.vj]||'flex-start'}">${ps.length&&ps.some(p=>p.t)?ps.map(p=>`<p style="${paraCss(p)}">${esc(p.t)||'<br>'}</p>`).join(''):`<p class="tph" style="${paraCss(ps[0]||{})}">Texte</p>`}</div>`}
/* Texte ajusté au bloc : un titre trop long rétrécit pour tenir en entier, au lieu d'être coupé. Par défaut pour les titres, sous-titres et citations. */
const FIT=new Set(['title','cover-title','subtitle','cover-sub','quote']);
const fits=it=>!!(it&&it.k==='txt'&&it.tx&&(it.tx.fit!=null?it.tx.fit:FIT.has(it.tx.role)));
function txOver(tx){const c=tx.children;if(!c.length)return false;const cs=getComputedStyle(tx);const ih=tx.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);const a=c[0],z=c[c.length-1];return z.offsetTop+z.offsetHeight-a.offsetTop>ih+1||tx.scrollWidth>tx.clientWidth+1}
function fitEl(tx){tx.style.setProperty('--tf','1');let f=1,n=0;while(f>.3&&n++<48&&txOver(tx)){f*=.96;tx.style.setProperty('--tf',f.toFixed(3))}return f}
function fitOne(k,it){if(!fits(it)||(S.edit&&S.edit.k===k&&S.edit.id===it.id))return;const el=spEl(k);const tx=el&&el.querySelector(`.it[data-id="${it.id}"] .k-tx`);if(tx)fitEl(tx)}
function fitTexts(k){for(const it of itemsOf(k))fitOne(k,it)}
function refitAll(){if(!S)return;for(const k of S.vis){const el=spEl(k);if(el&&el.dataset.drawn)fitTexts(k)}}
function fitFactor(it){if(!fits(it))return 1;let h=S.root.querySelector('.at-meas');if(!h){h=document.createElement('div');h.className='at-meas';S.root.appendChild(h)}h.innerHTML=`<div class="it txt" style="position:relative;width:${it.w}px;height:${it.h}px"><div class="it-b">${txtHtml(it)}</div></div>`;const f=fitEl(h.querySelector('.k-tx'));h.innerHTML='';return f}
/* Modules (tampons, billet, cartes, sommaire…) : dessinés par l'application à 3 px par mm, puis ramenés à l'échelle de la page */
const MS=3*PT;
function modHtml(it){const h=it.mod&&S.o.moduleHtml?S.o.moduleHtml(it):'';return h?`<div class="modw" style="width:${it.w*MS}px;height:${it.h*MS}px;transform:scale(${1/MS});${S.o.moduleVars||''}">${h}</div>`:''}
function unmountMods(k){const a=S.mounts.get(k);if(a){a.forEach(fn=>{try{fn()}catch(e){}});S.mounts.delete(k)}}
function mountMods(k){if(!S.o.mountModule)return;const el=spEl(k);const a=[];for(const it of itemsOf(k)){if(!it.mod)continue;const n=el.querySelector(`.it[data-id="${it.id}"] .modw`);if(!n)continue;try{const un=S.o.mountModule(it,n,S.z);if(un)a.push(un)}catch(e){}}if(a.length)S.mounts.set(k,a)}
// Définition d'une photo dans son bloc, en points par pouce à la taille imprimée
function ppiOf(it){const c=it.img;if(!c||!c.p||!S.o.photoSize)return null;const z=S.o.photoSize(c.p);if(!z||!z.w||!z.h)return null;const q=c.r===90||c.r===270;const pw=q?z.h:z.w,ph=q?z.w:z.h;
  const sc=(c.fit==='fit'?Math.min(it.w/pw,it.h/ph):Math.max(it.w/pw,it.h/ph))*(c.z||1);return 72/sc}
const LOW=200,BAD=140;
const hasMaps=()=>S.keys.some(k=>itemsOf(k).some(i=>i.mod&&i.mod.type==='map'));
const hasMapCredit=()=>S.keys.some(k=>itemsOf(k).some(i=>i.k==='txt'&&txtParas(i).some(q=>/openstreetmap/i.test(q.t||''))));
function lowRes(){const out=[];for(const k of S.keys)for(const it of itemsOf(k)){if(it.k!=='img')continue;const q=ppiOf(it);if(q&&q<LOW)out.push({k,id:it.id,q})}return out}
function itemHtml(it){const L=lay(layerOf(it));if(L.hidden)return '';const mh=it.k==='box'&&it.mod?modHtml(it):'';const q=it.k==='img'?ppiOf(it):null;
  return `<div class="it ${it.k} ${mh?'mod':''} ${L.locked?'lk':''}" data-id="${it.id}" style="${itemCss(it)}"><div class="it-b" style="${mh?(it.fx||it.fy?`transform:scale(${it.fx?-1:1},${it.fy?-1:1})`:''):boxCss(it)}">${it.k==='img'?imgHtml(it):it.k==='txt'?txtHtml(it):mh||(it.lb?`<span class="it-lb">${esc(it.lb)}</span>`:'')}</div>${!mh&&it.sk&&it.sk.w?`<div class="it-sk" style="${skCss(it)}"></div>`:''}${q&&q<LOW?`<span class="ppi ${q<BAD?'bad':''}" title="À cette taille, la photo sera imprimée à ${Math.round(q)} points par pouce. Visez 250 à 300.">${Math.round(q)} ppp</span>`:''}</div>`}
function folioHtml(k){if(lay('folio').hidden)return '';const d=S.doc;const [l,r]=pagesOf(k);const y=d.ph-34;const ok=p=>isNum(p)&&(S.dbl||p>1);return (ok(l)?`<span class="k-folio" style="left:28px;top:${y}px">${l}</span>`:'')+(ok(r)?`<span class="k-folio r" style="left:${2*d.pw-28}px;top:${y}px">${r}</span>`:'')}
function drawSpread(k){const el=spEl(k);if(!el)return;unmountMods(k);const d=S.doc;const [l,r]=pagesOf(k);
  el.querySelector('.at-sph').innerHTML=head(k);
  const ref=p=>{const u=isNum(p)&&!lay('ref').hidden&&!touched(k)&&S.o.ref?S.o.ref(p):'';return u?`<img class="k-pg-ref" src="${esc(u)}" alt="" draggable="false">`:''};
  const inn=el.querySelector('.at-in');
  inn.innerHTML=(l?`<div class="k-pg l" style="left:0;width:${d.pw}px;height:${d.ph}px" data-p="${l}">${ref(l)}</div>`:'')+(r?`<div class="k-pg r" style="left:${d.pw}px;width:${d.pw}px;height:${d.ph}px" data-p="${r}">${ref(r)}</div>`:'')+
    itemsOf(k).map(itemHtml).join('')+folioHtml(k)+`<div class="at-over"></div>`;
  el.dataset.drawn='1';if(S.selK===k)drawSel();for(const [sid,p] of S.peers)if(p.k===k)drawCursor(sid);if(inn.querySelector('[data-wait]'))waitPhotos();mountMods(k);fitTexts(k);
}
function waitPhotos(){clearTimeout(S.waitT);S.waitT=setTimeout(()=>{if(!S)return;S.tries=S.tries||new Map();for(const k of S.vis){const el=spEl(k);if(!el||!el.querySelector('[data-wait]'))continue;const n=(S.tries.get(k)||0)+1;if(n>12)continue;S.tries.set(k,n);if(!S.drag&&S.edit==null&&!hasSel(k))drawSpread(k);else waitPhotos()}},1800)}
function redrawItem(k,it){if(it.mod)return drawSpread(k);const el=spEl(k);const n=el&&el.querySelector(`.it[data-id="${it.id}"]`);if(!n)return drawSpread(k);const t=document.createElement('div');t.innerHTML=itemHtml(it);if(t.firstChild)n.replaceWith(t.firstChild);else n.remove();fitOne(k,it)}
function moveNode(k,it){const n=spEl(k).querySelector(`.it[data-id="${it.id}"]`);if(n){n.style.cssText=itemCss(it);fitOne(k,it)}}

/* ---------- sélection ---------- */
function selItems(){return S.selK==null?[]:[...S.sel].map(id=>find(S.selK,id)).filter(Boolean)}
function select(k,ids,add){if(S.edit!=null)endEdit();if(S.selK!==k&&S.selK!=null){const old=S.selK;S.sel=new Set();S.selK=null;clearOver(old)}
  S.selK=k;if(!add)S.sel=new Set();(ids||[]).forEach(id=>{if(add&&S.sel.has(id))S.sel.delete(id);else S.sel.add(id)});if(S.content&&!(S.sel.size===1&&S.sel.has(S.content)))S.content=null;
  S.cur=k;drawSel();chrome()}
function clearOver(k){const el=spEl(k);const ov=el&&el.querySelector('.at-over');if(ov)ov.innerHTML=''}
function drawSel(){const k=S.selK;if(k==null)return;const el=spEl(k);const ov=el&&el.querySelector('.at-over');if(!ov)return;const its=selItems();
  el.querySelectorAll('.it.on').forEach(n=>n.classList.remove('on'));
  const one=its.length===1?its[0]:null;
  ov.innerHTML=its.map(it=>{const ct=S.content===it.id;const hs=one&&!ct&&editable(it)?[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].map(([x,y])=>`<i class="h" data-h="${x},${y}" style="left:${(x+1)*50}%;top:${(y+1)*50}%"></i>`).join('')+'<i class="rot" title="Faire pivoter"></i>':'';
    const sw=one&&it.k==='img'&&hasImg(it)&&!ct&&editable(it)?`<i class="swp" title="Glissez sur un autre bloc pour échanger les deux photos">${I.swap}</i>`:'';
    return `<div class="sb ${ct?'ct':''}" data-id="${it.id}" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;${it.r?`transform:rotate(${it.r}deg);`:''}">${hs}${sw}${ct?'<span class="ctl">Contenu · glissez pour cadrer, molette pour zoomer, Échap pour sortir</span>':''}</div>`}).join('');
  its.forEach(it=>{const n=el.querySelector(`.it[data-id="${it.id}"]`);if(n)n.classList.add('on')})}

/* ---------- barre de contrôle (les réglages gardés) ---------- */
function fld(l,a,v,u,w,t){return `<label class="cf" title="${t||l}"><span>${l}</span><input data-f="${a}" value="${v}" inputmode="decimal" style="width:${w||66}px" autocomplete="off">${u?`<em>${u}</em>`:''}</label>`}
function big(a,label,icon,extra){return `<button class="at-big" data-a="${a}" ${extra||''}>${icon||''}<span>${label}</span></button>`}
function simpleCtl(it,n){
  if(n>1)return `<span class="at-hint">${n} blocs sélectionnés</span>${big('del','Supprimer',I.trash)}`;
  if(!it)return `${S.o.canAdd?`<label class="at-big">${I.photos}<span>Ajouter des photos</span><input type="file" data-f="addhere" accept="image/*" multiple hidden></label>`:''}${big('addtxt','Ajouter un texte',I.txt)}${big('shuffle','Autre composition',I.swap)}${S.o.canStructure?big('addsp','Ajouter une double page',I.plus):''}${S.busyPh?`<span class="at-hint" role="status">${esc(S.busyPh)}</span>`:'<span class="at-hint">Touchez une photo ou un texte pour le modifier.</span>'}`;
  const q=it.k==='img'?ppiOf(it):null;
  if(it.k==='img')return `${it.img&&it.img.p?big('crop','Recadrer',I.fit):''}${big('pickph',hasImg(it)?'Changer la photo':'Choisir une photo',I.photos)}${big('rot','Pivoter',I.rotR,'data-d="90"')}${big('del','Supprimer',I.trash)}${q&&q<LOW?`<span class="at-hint warn">Photo ${q<BAD?'trop petite':'un peu juste'} pour cette taille. Réduisez le bloc ou choisissez-en une autre.</span>`:''}`;
  if(it.k==='txt')return `${big('edit','Écrire',I.txt)}${big('t-size','Plus petit','<b>A−</b>','data-d="-1"')}${big('t-size','Plus grand','<b>A+</b>','data-d="1"')}${[['l',I.alL,'À gauche'],['c',I.alC,'Centré'],['r',I.alR,'À droite']].map(([a,i,l])=>`<button class="at-big" data-a="t-al" data-v="${a}" title="${l}" aria-label="${l}">${i}</button>`).join('')}${big('del','Supprimer',I.trash)}`;
  return `${it.mod?big('panelx','Modifier',I.extras):''}${big('del','Supprimer',I.trash)}`}
function ctl(){const its=selItems();const c=S.root.querySelector('.at-ctl');const it=its.length===1?its[0]:null;
  if(S.simple){c.innerHTML=simpleCtl(it,its.length);return}
  if(!it){c.innerHTML=`<span class="at-hint">${its.length>1?`${its.length} blocs sélectionnés · glissez pour les déplacer ensemble`:S.tool==='txt'?'Texte : tracez un bloc sur la page, puis écrivez':S.tool==='hand'?'Main : glissez pour vous déplacer':'Sélection : cliquez un bloc · double-clic sur une photo pour la cadrer dans son bloc · ⌘ + molette pour zoomer'}</span>`;return}
  const px=it.k==='img'?(it.x):it.x;const pg=it.x+it.w/2>=S.doc.pw&&pagesOf(S.selK)[0]?1:0;const sk=it.sk||{w:0,c:'#1a1e29',st:'solid'};const im=it.k==='img'&&it.img&&it.img.p?it.img:null;
  c.innerHTML=`<div class="cg">${fld('X','x',fr(mm(px)),'mm')}${fld('Y','y',fr(mm(it.y)),'mm')}</div>
    <div class="cg">${fld('L','w',fr(mm(it.w)),'mm')}<button class="at-b ico sm ${S.lock?'on':''}" data-a="lockwh" title="Conserver les proportions" aria-pressed="${!!S.lock}">${I.link}</button>${fld('H','h',fr(mm(it.h)),'mm')}</div>
    <div class="cg">${fld('∠','r',fr(it.r||0),'°',54,'Angle de rotation')}<button class="at-b ico sm" data-a="rot" data-d="-90" title="Quart de tour à gauche">${I.rotL}</button><button class="at-b ico sm" data-a="rot" data-d="90" title="Quart de tour à droite">${I.rotR}</button><button class="at-b ico sm ${it.fx?'on':''}" data-a="flip" data-d="x" title="Miroir horizontal">${I.flipH}</button><button class="at-b ico sm ${it.fy?'on':''}" data-a="flip" data-d="y" title="Miroir vertical">${I.flipV}</button></div>
    <div class="cg"><label class="cc" title="Couleur de fond"><span>Fond</span><input type="color" data-f="fill" value="${it.fill||'#ffffff'}"><button class="at-b ico sm ${it.fill?'':'on'}" data-a="nofill" title="Sans fond">∅</button></label>
      <label class="cc" title="Couleur du contour"><span>Contour</span><input type="color" data-f="skc" value="${sk.c||'#1a1e29'}"></label>${fld('','skw',fr(sk.w||0),'pt',50,'Épaisseur du contour')}
      <select data-f="skst" title="Type de contour"><option value="solid" ${sk.st==='solid'||!sk.st?'selected':''}>Continu</option><option value="dash" ${sk.st==='dash'?'selected':''}>Tirets</option><option value="dot" ${sk.st==='dot'?'selected':''}>Pointillés</option></select></div>
    ${(()=>{const q=it.k==='img'?ppiOf(it):null;return q?`<div class="cg"><span class="at-hint ${q<LOW?'warn':''}" title="Définition de la photo à cette taille d'impression. Visez 250 à 300 points par pouce.">${Math.round(q)} ppp${q<BAD?' · trop petite':q<LOW?' · un peu juste':''}</span></div>`:''})()}
    <div class="cg">${fld('Coins','rad',fr(mm(it.rad||0)),'mm',58,'Rayon des coins')}${fld('Opacité','op',it.op==null?100:it.op,'%',56)}</div>
    ${im?`<div class="cg"><button class="at-b sm ${im.fit!=='fit'?'on':''}" data-a="fit" data-m="fill" title="Remplir le bloc proportionnellement">${I.fill}<span>Remplir</span></button><button class="at-b sm ${im.fit==='fit'?'on':''}" data-a="fit" data-m="fit" title="Ajuster le contenu proportionnellement">${I.fit}<span>Ajuster</span></button>${fld('Échelle','iz',Math.round((im.z||1)*100),'%',58,'Échelle de la photo dans son bloc')}<button class="at-b ico sm" data-a="irot" title="Quart de tour de la photo dans son bloc">${I.rotR}</button></div>`:''}
    <div class="cg"><button class="at-b ico sm" data-a="front" title="Mettre au premier plan">${I.front}</button><button class="at-b ico sm" data-a="backw" title="Mettre à l'arrière-plan">${I.backw}</button><button class="at-b ico sm" data-a="del" title="Supprimer (Suppr)">${I.trash}</button></div>`}
function setField(f,raw){const its=selItems();const it=its[0];if(!it||its.length!==1)return;const k=S.selK;const items=begin(k);const t=items.find(i=>i.id===it.id);const v=num(raw);
  const need=()=>v!=null;
  if(f==='x'&&need())t.x=pt(v);else if(f==='y'&&need())t.y=pt(v);
  else if(f==='w'&&need()&&v>0){const nw=pt(v);if(S.lock)t.h=t.h*nw/t.w;t.w=nw}
  else if(f==='h'&&need()&&v>0){const nh=pt(v);if(S.lock)t.w=t.w*nh/t.h;t.h=nh}
  else if(f==='r'&&need())t.r=((v%360)+360)%360;
  else if(f==='fill')t.fill=raw;
  else if(f==='skc'){t.sk=Object.assign({w:1,st:'solid'},t.sk,{c:raw});if(!t.sk.w)t.sk.w=1}
  else if(f==='skw'&&need())t.sk=Object.assign({c:'#1a1e29',st:'solid'},t.sk,{w:Math.max(0,v)});
  else if(f==='skst')t.sk=Object.assign({c:'#1a1e29',w:1},t.sk,{st:raw});
  else if(f==='rad'&&need())t.rad=Math.max(0,pt(v));
  else if(f==='op'&&need())t.op=clamp(Math.round(v),0,100);
  else if(f==='iz'&&need()&&t.img)t.img.z=clamp(v/100,.2,8);
  commit('Réglage du bloc');drawSpread(k);ctl()}

/* ---------- panneau de droite : une seule section à la fois, fixe ---------- */
function panel(){const p=S.root.querySelector('.at-panel');const k=S.cur;
  S.root.querySelectorAll('.at-tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.p===S.panel));
  if(S.panel==='notes'&&!S.o.journal)S.panel='pages';
  if(S.panel==='notes'){const all=S.o.journal.list();const pv=[...new Set(pagesOf(k).map(q=>isNum(q)?q:0))];const here=all.filter(n=>n.pages.some(q=>pv.includes(q)));const rest=all.filter(n=>!here.includes(n));
    const card=(n,on)=>`<div class="k-note"><b>${esc(n.title||'Sans titre')}</b>${n.text?`<p>${esc(n.text.slice(0,240))}</p>`:''}<span class="at-note">${esc(n.meta)}</span><div class="k-pf">${n.text||n.title?`<button class="at-b sm on" data-a="jn-put" data-id="${esc(n.id)}" title="Pose le texte de la note dans un bloc, sur la planche affichée">Poser le texte</button>`:''}<button class="at-b sm" data-a="jn-link" data-id="${esc(n.id)}">${on?'Délier de la planche':'Lier à cette planche'}</button><button class="at-b sm" data-a="jn-open" data-id="${esc(n.id)}" title="Ouvre la note dans le journal">Ouvrir</button></div></div>`;
    p.innerHTML=`<h3>Journal</h3><p class="at-note">Vos notes liées à ce livre. Vous êtes seul à les voir.</p><h3>Sur cette planche</h3>${here.length?here.map(n=>card(n,true)).join(''):'<p class="at-note">Aucune note liée à cette planche.</p>'}${rest.length?`<h3>Ailleurs dans le livre</h3>${rest.map(n=>card(n,false)).join('')}`:''}${all.length?'':'<p class="at-note">Pour lier une note : dans le journal, ouvrez-la puis touchez l\'étiquette en haut à droite.</p>'}`;return}
  if(S.panel==='pages'){const pv=pagesOf(k).filter(isNum);const lays=S.o.layouts?S.o.layouts():[];const lib=S.o.lib||null;const sel=laySel(pv);const libL=lib?lib.layouts().filter(e=>((e.data&&e.data.scope)==='spread')===(sel==='sp')):[];const libC=lib?lib.covers():[];
    p.innerHTML=`<h3>Pages</h3><div class="k-pp-list">${S.keys.map(q=>`<button class="k-pp ${q===k?'on':''}" data-a="goto" data-k="${q}"><span class="k-pp-m">${mini(q)}</span><span class="k-pp-l">${esc(spLabel(q))}</span></button>`).join('')}</div>
      <div class="k-pf"><button class="at-b on" data-a="shuffle" title="Redispose les photos et les textes de la planche affichée">${I.swap}<span>Autre composition</span></button>${S.o.canStructure?`<button class="at-b on" data-a="addsp" title="Ajoute une double page après la planche affichée">${I.plus}<span>Double page</span></button>${k!==0&&S.keys.length>2?`<button class="at-b on" data-a="delsp">${S.armed==='delsp'?'Confirmer la suppression':'Supprimer la planche'}</button>`:''}`:''}</div>
      ${S.o.canStructure&&hasMaps()&&!hasMapCredit()?`<div class="at-warn">Les cartes sont dessinées à partir d'OpenStreetMap. Sa licence demande une mention quelque part dans le livre.<button class="at-b sm" data-a="mapcredit">Ajouter la mention en dernière page</button></div>`:''}
      ${(()=>{const low=lowRes();return low.length?`<button class="at-b warnb" data-a="nextlow">${low.length} photo${low.length>1?'s':''} trop petite${low.length>1?'s':''} pour sa taille · voir</button>`:''})()}
      ${pv.length&&(S.o.saveLayout||lays.length||lib)?`<h3>Mise en page</h3><div class="k-seg">${pv.map(n=>`<button data-a="lpage" data-n="${n}" aria-pressed="${sel===n}">p. ${n}</button>`).join('')}${lib&&pv.length===2?`<button class="k-seg-w" data-a="lpage" data-n="sp" aria-pressed="${sel==='sp'}" title="Les deux pages ensemble : un bloc peut passer d'une page à l'autre">Double page</button>`:''}</div>
        <div class="k-pf col">${S.o.saveLayout&&sel!=='sp'?`<button class="at-b" data-a="savelay" title="Garde les blocs de cette page comme modèle, à poser sur d'autres pages de ce livre">${I.plus}<span>Enregistrer comme mise en page</span></button>`:''}${lib?`<button class="at-b" data-a="lib-savelay" title="Garde ces blocs dans la bibliothèque, pour tous les livres">${I.plus}<span>Ajouter à la bibliothèque</span></button>`:''}</div>`:''}
      ${lays.length&&pv.length&&sel!=='sp'?`<h3>Changer la mise en page</h3><div class="k-lay-list">${lays.map(l=>`<button class="k-lay" data-a="relay" data-l="${esc(l.id)}" title="${esc(l.name)}"><span class="k-lay-m" style="aspect-ratio:${S.doc.pw}/${S.doc.ph}">${l.frames.map(f=>`<i class="f-${f.k}" style="left:${f.x*100}%;top:${f.y*100}%;width:${f.w*100}%;height:${f.h*100}%"></i>`).join('')}</span><span>${esc(l.name)}</span></button>`).join('')}</div>`:''}
      ${lib&&pv.length?`<h3>Bibliothèque de mises en page</h3>${libL.length?`<div class="k-lay-list${sel==='sp'?' wide':''}">${libL.map(e=>`<button class="k-lay" data-a="relay" data-l="lib:${esc(e.id)}" title="${esc(e.name)}">${lib.thumb(e)}<span>${esc(e.name||'Sans nom')}</span></button>`).join('')}</div>`:`<p class="at-note">Aucune mise en page de ${sel==='sp'?'double page':'page'} dans la bibliothèque pour l'instant.</p>`}`:''}
      ${lib&&S.dbl&&k===0?`<h3>Couverture</h3><div class="k-pf col"><button class="at-b" data-a="lib-savecover" title="Garde cette couverture, sans ses photos, comme modèle pour d'autres livres">${I.plus}<span>Ajouter cette couverture à la bibliothèque</span></button></div>
        <h3>Bibliothèque de couvertures</h3>${libC.length?`<p class="at-note">Le livre garde son titre et ses photos. Cmd+Z pour revenir.</p><div class="k-lay-list wide">${libC.map(e=>`<button class="k-lay" data-a="lib-cover" data-l="${esc(e.id)}" title="${esc(e.name)}">${lib.thumb(e)}<span>${esc(e.name||'Sans nom')}</span></button>`).join('')}</div>`:'<p class="at-note">Aucune couverture dans la bibliothèque pour l\'instant.</p>'}`:''}`;
    const on=p.querySelector('.k-pp.on');if(on)on.scrollIntoView({block:'nearest'})}
  else if(S.panel==='photos'){const all=S.o.photos?S.o.photos():[];const used=new Set();for(const q of S.keys)for(const it of itemsOf(q))if(it.k==='img'&&it.img&&it.img.p)used.add(it.img.p);
    const list=all.filter(x=>!S.onlyFree||!used.has(x.p));
    const tools=S.o.canAdd?`<div class="k-pf"><label class="at-b on" title="Envoie une version de travail en ligne : la photo est disponible sur tous vos appareils">${I.plus}<span>Ajouter des photos</span><input type="file" data-f="addph" accept="image/*" multiple hidden></label><button class="at-b on" data-a="invite" title="Crée un lien : la personne dépose ses photos depuis son téléphone, sans compte">Inviter à déposer</button></div>${S.busyPh?`<p class="at-note" role="status">${esc(S.busyPh)}</p>`:''}${S.inviteUrl?`<div class="at-inv"><p class="at-note">Lien de dépôt, valable 48 heures. Envoyez-le par message :</p><input readonly value="${esc(S.inviteUrl)}" onfocus="this.select()"><button class="at-b on" data-a="copyinv">Copier le lien</button>${S.o.qr?`<div class="at-qr">${S.o.qr(S.inviteUrl)}</div><p class="at-note">Ou faites scanner ce code.</p>`:''}</div>`:''}`:'';
    p.innerHTML=`<h3>Photos</h3>${tools}${all.length?`<label class="chk"><input type="checkbox" data-f="onlyfree" ${S.onlyFree?'checked':''}> Seulement les photos pas encore placées</label><p class="at-note">${selItems().length===1&&selItems()[0].k==='img'?'Cliquez une photo pour la mettre dans le bloc sélectionné.':'Cliquez une photo pour l\'ajouter à la planche, ou glissez-la sur un bloc.'}</p><div class="k-ph-grid">${list.slice(0,400).map(x=>`<div class="k-ph ${used.has(x.p)?'used':''}" draggable="true" data-a="useph" data-p="${esc(x.p)}" title="${esc(x.name)}">${x.by?`<b class="by">${esc(x.by)}</b>`:''}${x.url?`<img src="${esc(x.url)}" alt="" loading="lazy" draggable="false">`:`<span>${esc(x.name)}</span>`}</div>`).join('')}</div>${list.length>400?`<p class="at-note">${list.length-400} autres photos non affichées.</p>`:''}`:`<p class="at-note">Aucune photo pour l'instant. Ajoutez-en, ou invitez quelqu'un à déposer les siennes.</p>`}`;
    clearTimeout(S.phT);const miss=list.slice(0,400).filter(x=>!x.url);if(miss.length){if(S.o.want)miss.forEach(x=>S.o.want(x.p));S.phT=setTimeout(()=>{if(S&&S.panel==='photos'&&!S.drag){const g=S.root.querySelector('.at-panel');const sc=g.scrollTop;panel();g.scrollTop=sc}},1600)}}
  else if(S.panel==='layers'){const n={};for(const it of itemsOf(k))n[layerOf(it)]=(n[layerOf(it)]||0)+1;
    p.innerHTML=`<h3>Calques</h3><p class="at-note">Du dessus vers le dessous. Un calque verrouillé ne peut plus être sélectionné.</p><div class="ly-list">${LAYERS.map(([id,nm])=>{const L=lay(id);return `<div class="ly ${L.hidden?'off':''}"><button class="at-b ico sm" data-a="lyeye" data-l="${id}" title="${L.hidden?'Afficher':'Masquer'}">${L.hidden?I.eyeoff:I.eye}</button><button class="at-b ico sm ${L.locked?'on':''}" data-a="lylock" data-l="${id}" title="${L.locked?'Déverrouiller':'Verrouiller'}" ${id==='folio'?'disabled':''}>${L.locked?I.lock:I.unlock}</button><span class="ly-n">${nm}</span><span class="ly-c">${id==='folio'?'auto':(n[id]||0)}</span></div>`}).join('')}
      ${S.o.ref?`<div class="ly ${lay('ref').hidden?'off':''}"><button class="at-b ico sm" data-a="lyeye" data-l="ref" title="Afficher ou masquer">${lay('ref').hidden?I.eyeoff:I.eye}</button><span class="at-b ico sm" style="visibility:hidden"></span><span class="ly-n">Aperçu d'origine</span><span class="ly-c">repère</span></div>`:''}</div>
      ${selItems().length?`<h3>Bloc sélectionné</h3><div class="k-seg col">${LAYERS.filter(l=>l[0]!=='folio').map(([id,nm])=>`<button data-a="tolayer" data-l="${id}" aria-pressed="${selItems().every(i=>layerOf(i)===id)}">${nm}</button>`).join('')}</div>`:''}`}
  else if(S.panel==='extras'){const one=selItems().length===1&&selItems()[0].mod?selItems()[0]:null;const ex=S.o.extras?S.o.extras():[];const form=one&&S.o.moduleForm?S.o.moduleForm(one):null;
    const get=(key)=>{let o=one.mod.data||{};for(const q of key.split('.'))o=o==null?o:o[q];return o==null?'':o};
    p.innerHTML=`<h3>Extras</h3>${one?`<p class="at-note">${esc(one.lb||'Élément sélectionné')}</p>${form&&form.length?form.map(([key,label,kind,opts])=>kind==='select'?`<label class="mf"><span>${esc(label)}</span><select data-f="mod" data-key="${esc(key)}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(get(key))===String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`:kind==='textarea'?`<label class="mf"><span>${esc(label)}</span><textarea data-f="mod" data-key="${esc(key)}" rows="4">${esc(get(key))}</textarea></label>`:`<label class="mf"><span>${esc(label)}</span><input type="${kind==='color'?'color':kind==='date'?'date':'text'}" data-f="mod" data-key="${esc(key)}" value="${esc(get(key))}"></label>`).join(''):'<p class="at-note">Cet élément se remplit tout seul à partir du livre.</p>'}`:'<p class="at-note">Choisissez un élément : il se pose sur la planche affichée, puis se déplace et se tourne comme une photo.</p>'}
      ${ex.length?`<h3>Ajouter</h3><div class="ex-list">${ex.map((x,i)=>`<button class="ex" data-a="addmod" data-i="${i}"><b>${esc(x.name)}</b><small>${esc(x.desc||'')}</small></button>`).join('')}</div>`:''}`}
  else{const it=selItems().length===1&&selItems()[0].k==='txt'?selItems()[0]:null;
    if(!it){p.innerHTML=`<h3>Texte</h3><p class="at-note">Sélectionnez un bloc de texte, ou prenez l'outil Texte (T) et tracez un bloc sur la page.</p>`;return}
    const t=it.tx||{};const p0=(t.paras&&t.paras[S.para||0])||(t.paras&&t.paras[0])||{};const linked=!!t.tk;
    p.innerHTML=`<h3>Texte</h3><p class="at-note">Double-clic sur le bloc pour écrire.${linked?' Ce texte est aussi dans la Rédaction, où il se relit.':''}</p>${linked?`<button class="at-b" data-a="redac" data-tk="${esc(t.tk)}">Ouvrir dans la Rédaction</button>`:''}
      <div class="k-pf">${fld('Corps','t-sz',fr(p0.sz||10),'pt',46)}${fld('Interligne','t-ld',fr(p0.ld||Math.round((p0.sz||10)*1.25)),'pt',46)}</div>
      <div class="k-seg">${[['l',I.alL,'À gauche'],['c',I.alC,'Centré'],['r',I.alR,'À droite'],['j',I.alJ,'Justifié']].map(([a,i,l])=>`<button data-a="t-al" data-v="${a}" title="${l}" aria-pressed="${(p0.al||'l')===a}">${i}</button>`).join('')}</div>
      <div class="k-pf"><label class="cc"><span>Couleur</span><input type="color" data-f="t-col" value="${/^#/.test(p0.col||'')?p0.col:'#1a1e29'}"></label><button class="at-b sm ${p0.wt>=600?'on':''}" data-a="t-b" title="Gras"><b>G</b></button><button class="at-b sm ${p0.it?'on':''}" data-a="t-i" title="Italique"><i>I</i></button></div>
      <h3>Dans le bloc</h3><div class="k-seg">${[['t','Haut'],['c','Centre'],['b','Bas']].map(([a,l])=>`<button data-a="t-vj" data-v="${a}" aria-pressed="${(t.vj||'t')===a}">${l}</button>`).join('')}</div>
      <div class="k-pf">${fld('Marge intérieure','t-ins',fr(mm((t.ins||[0])[0]||0)),'mm',46)}</div>
      <label class="k-chk" title="Si le texte dépasse, il rétrécit pour tenir en entier dans le bloc"><input type="checkbox" data-f="t-fit" ${fits(it)?'checked':''}> Ajuster le texte au bloc</label>`}
}
function mini(k){const d=S.doc;const [l,r]=pagesOf(k);const W=2*d.pw;return `<span class="mn" style="aspect-ratio:${W}/${d.ph}">${l?'<i class="k-pg" style="left:0;width:50%"></i>':''}${r?'<i class="k-pg" style="left:50%;width:50%"></i>':''}${itemsOf(k).slice(0,40).map(it=>`<i class="${it.k}" style="left:${it.x/W*100}%;top:${it.y/d.ph*100}%;width:${it.w/W*100}%;height:${it.h/d.ph*100}%"></i>`).join('')}</span>`}
function chrome(){ctl();panel();S.root.querySelectorAll('.at-tool').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===S.tool));S.stage.dataset.tool=S.space?'hand':S.tool}
const centerX=()=>{const st=S.stage;const ii=insets();const sh=S.flow.querySelector('.at-sheet');if(!sh){st.scrollLeft=(st.scrollWidth-st.clientWidth)/2;return}const a=sh.getBoundingClientRect(),sr=st.getBoundingClientRect();st.scrollLeft+=a.left+a.width/2-(sr.left+ii.l+(st.clientWidth-ii.l-ii.r)/2)};
function goTo(k,soft){const el=spEl(k);if(!el)return;S.cur=k;const st=S.stage;const ii=insets();const r=el.getBoundingClientRect(),sr=st.getBoundingClientRect();if(soft&&r.top>=sr.top+ii.t&&r.bottom<=sr.bottom)return;st.scrollTo({top:st.scrollTop+r.top-sr.top-ii.t-(st.clientHeight-ii.t-r.height)/2,behavior:soft?'auto':'smooth'})}

/* ---------- gestes ---------- */
function at(e,k){const r=spEl(k).querySelector('.at-in').getBoundingClientRect();return {x:(e.clientX-r.left)/S.z,y:(e.clientY-r.top)/S.z}}
function spreadAt(e){const n=document.elementFromPoint(e.clientX,e.clientY);const s=n&&n.closest('.at-sp');if(s)return +s.dataset.k;let best=null,bd=1e9;S.flow.querySelectorAll('.at-sp').forEach(x=>{const r=x.getBoundingClientRect();const d=e.clientY<r.top?r.top-e.clientY:e.clientY>r.bottom?e.clientY-r.bottom:0;if(d<bd){bd=d;best=+x.dataset.k}});return best}
function snapTargets(k,skip){const d=S.doc;const [l,r]=pagesOf(k);const xs=[],ys=[0,d.ph/2,d.ph];if(l)xs.push(0,d.pw/2,d.pw);if(r)xs.push(d.pw,d.pw*1.5,2*d.pw);
  for(const it of itemsOf(k)){if(skip.has(it.id)||it.r)continue;xs.push(it.x,it.x+it.w/2,it.x+it.w);ys.push(it.y,it.y+it.h/2,it.y+it.h)}return {xs,ys}}
function snap1(vals,tg,tol){let best=null;for(const v of vals)for(const t of tg){const d=t-v;if(Math.abs(d)<=tol&&(best==null||Math.abs(d)<Math.abs(best.d)))best={d,t}}return best}
function guides(k,gx,gy){const ov=spEl(k).querySelector('.at-over');ov.querySelectorAll('.gd').forEach(n=>n.remove());const d=S.doc;if(gx!=null)ov.insertAdjacentHTML('beforeend',`<i class="gd v" style="left:${gx}px;top:${-d.ph*.2}px;height:${d.ph*1.4}px"></i>`);if(gy!=null)ov.insertAdjacentHTML('beforeend',`<i class="gd hz" style="top:${gy}px;left:${-d.pw*.3}px;width:${d.pw*2.6}px"></i>`)}
function down(e){if(e.button===2)return;const tgt=e.target;if(tgt.closest&&tgt.closest('.at-add'))return;
  if(e.pointerType==='touch'){S.tp.set(e.pointerId,{x:e.clientX,y:e.clientY});if(S.tp.size===2){if(S.drag&&S.drag.m!=='pan'){if(S.pend)cancel();S.drag=null}const [a,b]=[...S.tp.values()];S.pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:S.z};return}
    const n0=tgt.closest('.it'),h0=tgt.closest('.h,.rot,.swp');const k0=n0&&+n0.closest('.at-sp').dataset.k;const onSel=n0&&S.selK===k0&&S.sel.has(n0.dataset.id);
    if(S.tool==='sel'&&!h0&&!onSel&&!(S.content&&n0&&n0.dataset.id===S.content)){S.drag={m:'pan',sx:e.clientX,sy:e.clientY,l:S.stage.scrollLeft,t:S.stage.scrollTop,tap:n0?{k:k0,id:n0.dataset.id}:{k:spreadAt(e)},t0:Date.now()};cap(e);return}}if(S.edit!=null&&tgt.closest('.k-tx[contenteditable]'))return;
  const pan=S.tool==='hand'||S.space||e.button===1;
  if(pan){e.preventDefault();S.drag={m:'pan',sx:e.clientX,sy:e.clientY,l:S.stage.scrollLeft,t:S.stage.scrollTop};S.stage.classList.add('grab');cap(e);return}
  const k=spreadAt(e);if(k==null)return;const p=at(e,k);
  if(S.edit!=null)endEdit();
  const h=tgt.closest('.h'),rot=tgt.closest('.rot'),swp=tgt.closest('.swp');const sbn=tgt.closest('.sb');
  if(S.tool==='txt'){const n=tgt.closest('.it.txt');if(n&&editable(find(k,n.dataset.id))){select(k,[n.dataset.id]);startEdit(k,n.dataset.id);return}
    e.preventDefault();S.drag={m:'newtxt',k,p0:p};cap(e);return}
  if((h||rot||swp)&&sbn){e.preventDefault();const it=find(k,sbn.dataset.id);
    if(swp){S.drag={m:'swap',k,id:it.id};ghost(e,it.img.p?photoOf(it.img.p):null);cap(e);return}
    begin(k);const t=find(k,it.id);S.drag={m:h?'size':'rot',k,id:t.id,p0:p,o:clone(t),h:h?h.dataset.h.split(',').map(Number):null};cap(e);return}
  const n=tgt.closest('.it');const it=n&&find(k,n.dataset.id);
  if(S.content&&it&&it.id===S.content){e.preventDefault();begin(k);const t=find(k,it.id);S.drag={m:'pos',k,id:t.id,sx:e.clientX,sy:e.clientY,o:clone(t.img)};cap(e);return}
  if(it&&editable(it)){e.preventDefault();if(e.shiftKey)select(k,[it.id],true);else if(!(S.selK===k&&S.sel.has(it.id)))select(k,[it.id]);
    if(!S.sel.has(it.id))return;begin(k);const ids=new Set(S.sel);S.drag={m:'move',k,p0:p,ids,o:new Map(itemsOf(k).filter(i=>ids.has(i.id)).map(i=>[i.id,{x:i.x,y:i.y}])),moved:false};cap(e);return}
  e.preventDefault();if(!e.shiftKey)select(k,[]);S.drag={m:'marq',k,p0:p};cap(e)}
function cap(e){try{S.stage.setPointerCapture(e.pointerId)}catch(_){}}
function ghost(e,ph){const g=document.createElement('div');g.className='at-ghost';g.innerHTML=ph&&ph.url?`<img src="${esc(ph.url)}" alt="">`:'';S.root.appendChild(g);S.ghost=g;moveGhost(e)}
function moveGhost(e){if(S.ghost){S.ghost.style.left=e.clientX+'px';S.ghost.style.top=e.clientY+'px'}}
function dropTarget(e,except){S.flow.querySelectorAll('.it.drop').forEach(n=>n.classList.remove('drop'));const els=document.elementsFromPoint(e.clientX,e.clientY);const n=els.map(x=>x.closest&&x.closest('.it.img')).find(x=>x&&x.dataset.id!==except);if(n)n.classList.add('drop');return n}
function move(e){if(e.pointerType==='touch'&&S.tp.has(e.pointerId)){S.tp.set(e.pointerId,{x:e.clientX,y:e.clientY});if(S.pinch&&S.tp.size===2){const [a,b]=[...S.tp.values()];const r=S.stage.getBoundingClientRect();setZoom(S.pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/S.pinch.d,false,{x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top});return}}
  sendCursor(e);const d=S.drag;if(!d)return;const k=d.k;
  if(d.m==='pan'){S.stage.scrollLeft=d.l-(e.clientX-d.sx);S.stage.scrollTop=d.t-(e.clientY-d.sy);return}
  if(d.m==='swap'){moveGhost(e);dropTarget(e,d.id);return}
  if(d.m==='pos'){const t=find(k,d.id);const n=spEl(k).querySelector(`.it[data-id="${t.id}"]`);const r=n.getBoundingClientRect();const zz=t.img.z||1;
    t.img.ox=clamp((d.o.ox==null?50:d.o.ox)-(e.clientX-d.sx)/r.width*100/zz*1.2,0,100);t.img.oy=clamp((d.o.oy==null?50:d.o.oy)-(e.clientY-d.sy)/r.height*100/zz*1.2,0,100);
    const im=n.querySelector('img');if(im){im.style.objectPosition=`${t.img.ox}% ${t.img.oy}%`;im.style.transformOrigin=`${t.img.ox}% ${t.img.oy}%`}return}
  const p=at(e,k);const dx=p.x-d.p0.x,dy=p.y-d.p0.y;
  if(d.m==='move'){if(!d.moved&&Math.hypot(dx,dy)*S.z<3)return;d.moved=true;let ax=dx,ay=dy;
    if(e.shiftKey){if(Math.abs(dx)>Math.abs(dy))ay=0;else ax=0}
    if(!e.altKey){const tg=snapTargets(k,d.ids);const tol=5/S.z;let bx=null,by=null;for(const [id,o] of d.o){const it=find(k,id);if(it.r)continue;const sx=snap1([o.x+ax,o.x+ax+it.w/2,o.x+ax+it.w],tg.xs,tol),sy=snap1([o.y+ay,o.y+ay+it.h/2,o.y+ay+it.h],tg.ys,tol);if(sx&&(!bx||Math.abs(sx.d)<Math.abs(bx.d)))bx=sx;if(sy&&(!by||Math.abs(sy.d)<Math.abs(by.d)))by=sy}
      if(bx)ax+=bx.d;if(by)ay+=by.d;guides(k,bx?bx.t:null,by?by.t:null)}
    for(const [id,o] of d.o){const it=find(k,id);it.x=o.x+ax;it.y=o.y+ay;moveNode(k,it)}drawSel();return}
  if(d.m==='size'){const t=find(k,d.id),o=d.o;const a=-(o.r||0)*Math.PI/180;const lx=dx*Math.cos(a)-dy*Math.sin(a),ly=dx*Math.sin(a)+dy*Math.cos(a);const [hx,hy]=d.h;
    let w=Math.max(6,o.w+hx*lx),h=Math.max(6,o.h+hy*ly);
    if((S.lock||e.shiftKey)&&hx&&hy){const s=Math.max(w/o.w,h/o.h);w=o.w*s;h=o.h*s}else if((S.lock||e.shiftKey)&&hx)h=o.h*w/o.w;else if((S.lock||e.shiftKey)&&hy)w=o.w*h/o.h;
    if(!o.r&&!e.altKey&&!(S.lock||e.shiftKey)){const tg=snapTargets(k,new Set([t.id]));const tol=5/S.z;let gx=null,gy=null;
      if(hx){const edge=hx>0?o.x+w:o.x+o.w-w;const s=snap1([edge],tg.xs,tol);if(s){w+=hx>0?s.d:-s.d;gx=s.t}}
      if(hy){const edge=hy>0?o.y+h:o.y+o.h-h;const s=snap1([edge],tg.ys,tol);if(s){h+=hy>0?s.d:-s.d;gy=s.t}}guides(k,gx,gy)}
    const sx=hx*(w-o.w)/2,sy=hy*(h-o.h)/2;const b=(o.r||0)*Math.PI/180;const cx=o.x+o.w/2+sx*Math.cos(b)-sy*Math.sin(b),cy=o.y+o.h/2+sx*Math.sin(b)+sy*Math.cos(b);
    t.w=w;t.h=h;t.x=cx-w/2;t.y=cy-h/2;moveNode(k,t);drawSel();return}
  if(d.m==='rot'){const t=find(k,d.id);const cx=t.x+t.w/2,cy=t.y+t.h/2;let a=Math.atan2(p.y-cy,p.x-cx)*180/Math.PI+90;a=((a%360)+360)%360;if(e.shiftKey)a=Math.round(a/15)*15;else for(const q of [0,90,180,270,360])if(Math.abs(a-q)<2.5)a=q%360;t.r=r1(a);moveNode(k,t);drawSel();return}
  if(d.m==='marq'||d.m==='newtxt'){const ov=spEl(k).querySelector('.at-over');let m=ov.querySelector('.mq');if(!m){ov.insertAdjacentHTML('beforeend',`<i class="mq ${d.m}"></i>`);m=ov.querySelector('.mq')}
    d.r={x:Math.min(p.x,d.p0.x),y:Math.min(p.y,d.p0.y),w:Math.abs(dx),h:Math.abs(dy)};m.style.cssText=`left:${d.r.x}px;top:${d.r.y}px;width:${d.r.w}px;height:${d.r.h}px`}}
function up(e){if(e.pointerType==='touch'){S.tp.delete(e.pointerId);if(S.pinch){if(S.tp.size<2)S.pinch=null;S.drag=null;return}}
  const d=S.drag;if(!d)return;S.drag=null;if(d.m==='pan'&&d.tap&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<8&&Date.now()-d.t0<450){S.stage.classList.remove('grab');if(d.tap.id){const it=find(d.tap.k,d.tap.id);if(it&&editable(it)){if(S.lastTap&&S.lastTap.id===it.id&&Date.now()-S.lastTap.t<420){select(d.tap.k,[it.id]);dbl(e)}else select(d.tap.k,[it.id]);S.lastTap={id:it.id,t:Date.now()}}}else if(d.tap.k!=null)select(d.tap.k,[]);return}S.stage.classList.remove('grab');const k=d.k;
  if(d.m==='pan')return;
  if(d.m==='swap'){const n=dropTarget(e,d.id);if(S.ghost){S.ghost.remove();S.ghost=null}S.flow.querySelectorAll('.it.drop').forEach(x=>x.classList.remove('drop'));if(!n)return;
    const k2=+n.closest('.at-sp').dataset.k;if(k2!==k){flash('Échange possible entre deux blocs de la même planche');return}
    const items=begin(k);const a=items.find(i=>i.id===d.id),b=items.find(i=>i.id===n.dataset.id);const A=spEl(k).querySelector(`.it[data-id="${a.id}"] img`),B=n.querySelector('img');const ra=A&&A.getBoundingClientRect(),rb=B&&B.getBoundingClientRect();
    const t=a.img;a.img=b.img?Object.assign(clone(b.img),{z:1,ox:50,oy:50}):null;b.img=Object.assign(clone(t),{z:1,ox:50,oy:50});commit('Échange de deux photos');drawSpread(k);
    fly(k,a.id,rb);fly(k,b.id,ra);return}
  if(d.m==='pos'){commit('Cadrage de la photo');ctl();return}
  if(d.m==='move'){guides(k,null,null);if(!d.moved){cancel();return}commit(d.ids.size>1?'Déplacement de blocs':'Déplacement du bloc');ctl();return}
  if(d.m==='size'){guides(k,null,null);commit('Taille du bloc');drawSpread(k);ctl();return}
  if(d.m==='rot'){commit('Rotation du bloc');ctl();return}
  if(d.m==='marq'){clearMq(k);if(d.r&&d.r.w>3&&d.r.h>3){const ids=itemsOf(k).filter(it=>editable(it)&&it.x<d.r.x+d.r.w&&it.x+it.w>d.r.x&&it.y<d.r.y+d.r.h&&it.y+it.h>d.r.y).map(i=>i.id);select(k,ids,e.shiftKey)}return}
  if(d.m==='newtxt'){clearMq(k);const r=d.r&&d.r.w>12&&d.r.h>8?d.r:{x:d.p0.x,y:d.p0.y,w:S.doc.pw*.5,h:60};const items=begin(k);const it={id:uid(),k:'txt',l:'textes',x:r.x,y:r.y,w:r.w,h:r.h,tx:{paras:[{t:'',sz:11,ld:15,al:'l'}]}};items.push(it);commit('Nouveau bloc de texte');drawSpread(k);select(k,[it.id]);S.tool='sel';chrome();startEdit(k,it.id)}}
function clearMq(k){spEl(k).querySelectorAll('.mq').forEach(n=>n.remove())}
function fly(k,id,from){const im=spEl(k).querySelector(`.it[data-id="${id}"] img`);if(!im||!from||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const to=im.getBoundingClientRect();const n=im.closest('.it');n.style.zIndex=9000;n.querySelector('.it-b').style.overflow='visible';
  const a=im.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});a.onfinish=()=>{if(S)drawSpread(k)}}
function dbl(e){const n=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest&&x.closest('.it')).find(Boolean);if(!n)return;const k=+n.closest('.at-sp').dataset.k;const it=find(k,n.dataset.id);if(!it||!editable(it))return;
  if(it.k==='img'&&it.img&&it.img.p){select(k,[it.id]);S.content=it.id;drawSel();flash('Contenu : la photo se cadre dans son bloc')}
  else if(it.k==='txt'){select(k,[it.id]);startEdit(k,it.id)}}
function startEdit(k,id){const el=spEl(k).querySelector(`.it[data-id="${id}"] .k-tx`);if(!el)return;S.edit={k,id};const it=find(k,id);const ps=txtParas(it);
  el.innerHTML=(ps.length?ps:[{t:''}]).map(p=>`<p style="${paraCss(p)}">${esc(p.t)||'<br>'}</p>`).join('');el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';
  el.closest('.it').classList.add('editing');clearOver(k);el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);S.panel='type';panel()}
function endEdit(){const ed=S.edit;if(!ed)return;S.edit=null;const el=spEl(ed.k).querySelector(`.it[data-id="${ed.id}"] .k-tx`);if(!el)return;
  const lines=[...el.querySelectorAll('p')].map(p=>p.innerText.replace(/\n+$/,''));const txt=(lines.length?lines:el.innerText.split('\n'));
  {const cur=find(ed.k,ed.id);if(cur&&cur.tx&&cur.tx.tk&&S.o.setText){const was=txtParas(cur).map(p=>p.t||'');if(was.join('\n')!==txt.join('\n')){S.o.setText(cur.tx.tk,txt);flash('Texte enregistré, visible aussi dans la Rédaction')}drawSpread(ed.k);chrome();return}}
  const items=begin(ed.k);const it=items.find(i=>i.id===ed.id);const old=(it.tx.paras||[]);it.tx.paras=txt.map((t,i)=>Object.assign({},old[Math.min(i,old.length-1)]||{sz:11,ld:15,al:'l'},{t}));
  if(!it.tx.paras.some(p=>p.t.trim())&&!old.some(p=>(p.t||'').trim())){items.splice(items.indexOf(it),1);S.sel.delete(ed.id)}
  commit('Texte');drawSpread(ed.k);chrome()}
function wheel(e){if(e.ctrlKey||e.metaKey){e.preventDefault();const r=S.stage.getBoundingClientRect();
    if(S.content){const it=find(S.selK,S.content);if(it&&e.target.closest(`.it[data-id="${it.id}"]`)){begin(S.selK);const t=find(S.selK,it.id);t.img.z=clamp((t.img.z||1)*Math.exp(-e.deltaY*.004),1,8);commit('Zoom de la photo');redrawItem(S.selK,t);drawSel();ctl();return}}
    setZoom(S.z*Math.exp(-e.deltaY*.0035),false,{x:e.clientX-r.left,y:e.clientY-r.top})}
  else if(S.content){const it=find(S.selK,S.content);if(it&&e.target.closest(`.it[data-id="${it.id}"]`)){e.preventDefault();begin(S.selK);const t=find(S.selK,it.id);t.img.z=clamp((t.img.z||1)*Math.exp(-e.deltaY*.003),1,8);commit('Zoom de la photo');redrawItem(S.selK,t);drawSel();ctl()}}}
function mutate(label,fn){const k=S.selK;if(k==null||!S.sel.size)return;const items=begin(k);const ids=new Set(S.sel);fn(items.filter(i=>ids.has(i.id)),items);commit(label);drawSpread(k);chrome()}
function key(e){if(!S)return;const t=e.target;const typing=t.closest&&t.closest('input,select,textarea,[contenteditable]');const mod=e.metaKey||e.ctrlKey;const kk=(e.key||'').toLowerCase();
  if(e.key==='Escape'){if(S.edit!=null){endEdit();e.preventDefault();return}if(typing){t.blur();return}if(S.content){S.content=null;drawSel();chrome();return}if(S.sel.size){select(S.selK,[]);return}return}
  if(typing)return;
  if(mod&&kk==='z'){e.preventDefault();e.shiftKey?redo():undo();return}
  if(mod&&kk==='y'){e.preventDefault();redo();return}
  if(mod&&(kk==='0')){e.preventDefault();setZoom(fitZoom(),true);centerX();goTo(S.cur);return}
  if(mod&&(kk==='='||kk==='+')){e.preventDefault();setZoom(S.z*1.25);return}
  if(mod&&kk==='-'){e.preventDefault();setZoom(S.z/1.25);return}
  if(mod&&kk==='d'){e.preventDefault();const k=S.selK;if(k==null||!S.sel.size)return;const items=begin(k);const ids=[];for(const it of items.filter(i=>S.sel.has(i.id))){const c=clone(it);c.id=uid();c.x+=12;c.y+=12;items.push(c);ids.push(c.id)}commit('Duplication');drawSpread(k);select(k,ids);return}
  if(mod&&kk==='a'){e.preventDefault();select(S.cur,itemsOf(S.cur).filter(editable).map(i=>i.id));return}
  if(mod)return;
  if(e.key===' '){e.preventDefault();if(!S.space){S.space=true;chrome()}return}
  if(kk==='v'){S.tool='sel';chrome();return}if(kk==='t'){S.tool='txt';if(S.sel.size)select(S.selK,[]);chrome();return}if(kk==='h'){S.tool='hand';chrome();return}
  if(e.key==='Delete'||e.key==='Backspace'){if(!S.sel.size)return;e.preventDefault();const k=S.selK;const items=begin(k);for(const id of S.sel){const i=items.findIndex(x=>x.id===id);if(i>=0)items.splice(i,1)}commit(S.sel.size>1?'Suppression de blocs':'Suppression du bloc');S.sel=new Set();S.content=null;drawSpread(k);chrome();return}
  if(e.key.startsWith('Arrow')&&S.sel.size){e.preventDefault();const s=(e.shiftKey?10:1)*pt(1)/ (e.altKey?10:1);const dx=e.key==='ArrowLeft'?-s:e.key==='ArrowRight'?s:0,dy=e.key==='ArrowUp'?-s:e.key==='ArrowDown'?s:0;const k=S.selK;const items=begin(k);items.filter(i=>S.sel.has(i.id)).forEach(i=>{i.x+=dx;i.y+=dy;moveNode(k,i)});commit('Déplacement');drawSel();ctl();return}
  if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();const i=S.keys.indexOf(S.cur)+(e.key==='PageDown'?1:-1);if(S.keys[i]!=null){goTo(S.keys[i]);panel()}}}
function keyup(e){if(S&&e.key===' '&&S.space){S.space=false;chrome()}}
function scrolled(){clearTimeout(S.scT);S.scT=setTimeout(()=>{if(!S)return;const sr=S.stage.getBoundingClientRect();const it0=insets().t;const mid=sr.top+it0+(sr.height-it0)/2;let best=S.cur,bd=1e9;for(const k of S.vis){const r=spEl(k).getBoundingClientRect();const d=Math.abs((r.top+r.bottom)/2-mid);if(d<bd){bd=d;best=k}}
  if(best!==S.cur&&!S.sel.size){S.cur=best;if(S.panel==='pages'||S.panel==='layers'||S.panel==='notes')panel()}},120)}

/* ---------- photos déposées, mises en page ---------- */
function placePhoto(e,path){const k=spreadAt(e);if(k==null)return;const n=dropTarget(e,null);S.flow.querySelectorAll('.it.drop').forEach(x=>x.classList.remove('drop'));const items=begin(k);
  if(n&&+n.closest('.at-sp').dataset.k===k){const it=items.find(i=>i.id===n.dataset.id);it.img={p:path,fit:(it.img&&it.img.fit)||'fill'};commit('Photo placée');drawSpread(k);select(k,[it.id]);panel();return}
  const p=at(e,k);const w=S.doc.pw*.5,h=w*.667;const it={id:uid(),k:'img',l:'photos',x:p.x-w/2,y:p.y-h/2,w,h,img:{p:path,fit:'fill'}};items.push(it);commit('Photo placée dans un nouveau bloc');drawSpread(k);select(k,[it.id]);panel()}
// Ce que vise le panneau « Mise en page » : une page, ou la double page entière ('sp', réservé à la bibliothèque)
const laySel=pv=>S.lpage==='sp'&&S.o.lib&&pv.length===2?'sp':(pv.includes(S.lpage)?S.lpage:pv[0]);
function framesOfSel(sel){const d=S.doc;const sp=sel==='sp';const right=!sp&&rightPage(sel);const ox=sp?0:(right?d.pw:0);
  return itemsOf(S.cur).filter(i=>(sp||(i.x+i.w/2>=d.pw)===right)&&(i.k==='img'||i.k==='txt')).map(i=>{const f={k:i.k==='img'?'ph':'tx',x:(i.x-ox)/d.pw,y:i.y/d.ph,w:i.w/d.pw,h:i.h/d.ph,sh:i.sh};if(i.r)f.r=i.r;
    if(i.k==='txt'){f.paras=(i.tx.paras||[]).map(p=>({sz:p.sz||10,ld:p.ld||12,al:p.al||'l',ff:p.ff||'',fs:(p.wt>=600?'Bold':'Regular')+(p.it?' Italic':'')}));if(i.tx.role)f.role=i.tx.role}return f})}
const libLayout=id=>{const e=S.o.lib?S.o.lib.layouts().find(x=>x.id===id):null;return e&&e.data?{id:'lib:'+e.id,name:e.name,scope:e.data.scope==='spread'?'spread':'page',frames:e.data.frames||[]}:null};
function libAdd(kind,name,data){if(!S.o.lib)return;flash('Ajout à la bibliothèque…');S.o.lib.add(kind,name,data).then(()=>{if(!S)return;flash(kind==='cover'?'Couverture ajoutée à la bibliothèque · à renommer dans Bibliothèques':'Mise en page ajoutée à la bibliothèque · à renommer dans Bibliothèques');panel()}).catch(e=>{if(S)flash('Ajout impossible : '+((e&&e.message)||e))})}
/* Couverture : le modèle remplace les blocs de la planche de couverture. Le livre garde son titre, ses textes de même rôle et ses photos
   (la plus grande photo dans le plus grand cadre) ; une photo sans cadre reste où elle était. */
function coverData(){const d=S.doc;return {pw:d.pw,ph:d.ph,items:itemsOf(0).map(i=>{const c=clone(i);delete c.id;delete c.m;if(c.k==='img')c.img=null;if(c.mod)c.mod={type:c.mod.type,data:clone(c.mod.data||{})};if(c.tx)delete c.tx.tk;return c})}}
function applyCover(e){const t=e&&e.data;if(!S.dbl||!t||!Array.isArray(t.items)||!t.items.length)return;if(S.edit!=null)endEdit();const d=S.doc;const sx=d.pw/(t.pw||d.pw),sy=d.ph/(t.ph||d.ph),sm=Math.min(sx,sy);const r1=v=>Math.round(v*10)/10;
  const items=begin(0);const area=i=>i.w*i.h;const oldImgs=items.filter(i=>i.k==='img'&&hasImg(i)).sort((a,z)=>area(z)-area(a));const oldTx=items.filter(i=>i.k==='txt');const used=new Set();
  const fresh=t.items.map(src=>{const it=clone(src);it.id=uid();it.x=src.x*sx;it.y=src.y*sy;it.w=src.w*sx;it.h=src.h*sy;if(it.rad)it.rad=r1(it.rad*sm);if(!LZ.hasOwnProperty(it.l))it.l=it.k==='txt'?'textes':'photos';
    if(it.k==='txt'&&it.tx){it.tx.paras=(it.tx.paras||[]).map(p=>Object.assign({},p,Math.abs(sm-1)>.01?{sz:r1((p.sz||10)*sm)}:{},p.ld&&Math.abs(sm-1)>.01?{ld:r1(p.ld*sm)}:{}));
      const o=oldTx.find(x=>!used.has(x.id)&&it.tx.role&&x.tx&&x.tx.role===it.tx.role);const st=it.tx.paras;
      if(o){used.add(o.id);const lines=(o.tx.paras||[]).map(p=>p.t||'');it.tx.paras=lines.map((s,j)=>Object.assign({},st[j]||st[st.length-1]||{sz:11,ld:15,al:'l'},{t:s}));if(o.tx.tk)it.tx.tk=o.tx.tk}
      else if(it.tx.role==='cover-title'&&S.o.title)it.tx.paras=[Object.assign({},st[0]||{sz:40,ld:42,al:'l'},{t:S.o.title})]}
    return it});
  const frames=fresh.filter(i=>i.k==='img').sort((a,z)=>area(z)-area(a));frames.forEach((f,j)=>{const o=oldImgs[j];f.img=o?clone(o.img):null});
  const left=oldImgs.slice(frames.length);items.length=0;fresh.concat(left).forEach(i=>items.push(i));commit('Couverture de la bibliothèque');S.sel=new Set();drawSpread(0);chrome();
  flash(left.length?`Couverture posée · ${left.length} photo${left.length>1?'s':''} sans cadre, restée${left.length>1?'s':''} en place`:'Couverture posée')}
function relayout(sel,l){if(!l)return;const sp=sel==='sp';if(sp!==(l.scope==='spread'))return;const page=sel;const k=sp?S.cur:keyOfPage(page);const d=S.doc;const right=!sp&&rightPage(page);const ox=sp?0:(right?d.pw:0);
  const el=spEl(k);const before=new Map();el.querySelectorAll('.it').forEach(n=>before.set(n.dataset.id,n.getBoundingClientRect()));
  const items=begin(k);const mine=i=>sp||(i.x+i.w/2>=d.pw)===right;const olds=items.filter(mine);const imgs=olds.filter(i=>i.k==='img'&&hasImg(i)).sort((a,z)=>Math.abs(a.y-z.y)>d.ph*.02?a.y-z.y:a.x-z.x);const txs=olds.filter(i=>i.k==='txt').sort((a,z)=>a.y-z.y||a.x-z.x);
  const keep=items.filter(i=>!mine(i)||i.k==='box');const fresh=[];const fs=l.frames.slice().sort((a,z)=>Math.abs(a.y-z.y)>.02?a.y-z.y:a.x-z.x);let pi=0,ti=0;const map=[];
  for(const f of fs){const g={x:ox+f.x*d.pw,y:f.y*d.ph,w:f.w*d.pw,h:f.h*d.ph};
    if(f.r)g.r=f.r;
    if(f.k==='ph'){const o=imgs[pi++];const it=Object.assign({id:uid(),k:'img',l:'photos',img:o?clone(o.img):null},g);if(f.sh==='ov')it.sh='ov';if(o){['rad','sk','op','fill'].forEach(q=>{if(o[q]!=null)it[q]=clone(o[q])});map.push([o.id,it.id])}fresh.push(it)}
    else{const o=txs[ti++];const q=(f.paras&&f.paras[0])||null;const it=Object.assign({id:uid(),k:'txt',l:'textes',tx:o?clone(o.tx):Object.assign({paras:[Object.assign({t:''},q?Object.assign({sz:q.sz||11,ld:q.ld||15,al:q.al||'l'},q.ff?{ff:q.ff}:{},/Bold/.test(q.fs||'')?{wt:700}:{},/Italic/.test(q.fs||'')?{it:1}:{}):{sz:11,ld:15,al:'l'})]},f.role?{role:f.role}:{})},g);if(o)map.push([o.id,it.id]);fresh.push(it)}}
  const lost=imgs.length-Math.min(imgs.length,pi);items.length=0;keep.concat(fresh).forEach(i=>items.push(i));commit('Changement de mise en page ('+(sp?'double page':'p. '+page)+')');S.sel=new Set();drawSpread(k);chrome();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const [a,b] of map){const from=before.get(a);const n=el.querySelector(`.it[data-id="${b}"]`);if(!from||!n)continue;const to=n.getBoundingClientRect();n.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})}
  flash(lost>0?`Mise en page changée · ${lost} photo${lost>1?'s':''} sans bloc, à replacer depuis le panneau Photos`:'Mise en page changée')}

/* ---------- composition automatique : découpe de la page guidée par le format des photos ; chaque graine donne une variante ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function splitBox(items,box,R,G){if(items.length===1)return [box];const wide=box.w/box.h;const vertical=R()<(wide>1.15?.8:wide<.85?.2:.5);
  const k=Math.max(1,Math.min(items.length-1,Math.round(items.length/2+(R()-.5)*(items.length-1))));const A=items.slice(0,k),B=items.slice(k);
  const pref=g=>vertical?g.reduce((q,i)=>q+i.ar,0):g.reduce((q,i)=>q+1/i.ar,0);let f=pref(A)/(pref(A)+pref(B));f=Math.max(.25,Math.min(.75,f+(R()-.5)*.16));
  if(vertical){const w1=(box.w-G)*f;return [...splitBox(A,{x:box.x,y:box.y,w:w1,h:box.h},R,G),...splitBox(B,{x:box.x+w1+G,y:box.y,w:box.w-w1-G,h:box.h},R,G)]}
  const h1=(box.h-G)*f;return [...splitBox(A,{x:box.x,y:box.y,w:box.w,h:h1},R,G),...splitBox(B,{x:box.x,y:box.y+h1+G,w:box.w,h:box.h-h1-G},R,G)]}
// photos : [{ar}] ; texts : [{role}] ; sides : [page de gauche ?, page de droite ?]. Renvoie {photos:[bloc], texts:[bloc]} dans l'ordre reçu, en points.
function composeSpread(photos,texts,seed,PW,PH,sides){const R=rng(seed),G=pt(4),P=new Array(photos.length),T=new Array(texts.length);
  const m=pt(14+Math.round(R()*8));const n=photos.length;const ph=photos.map((p,i)=>({ar:p.ar||1.5,i}));
  const page=side=>({x:side*PW+m,y:m,w:PW-2*m,h:PH-2*m});
  const textBox=box=>{if(!texts.length)return box;const top=R()<.5,th=Math.min(box.h*.32,pt(16+texts.length*12));const tb={x:box.x,y:top?box.y:box.y+box.h-th,w:box.w,h:th};
    let y=tb.y;const hs=texts.map(t=>t.role==='title'?2.2:t.role==='body'?2.4:1),tot=hs.reduce((a,b)=>a+b,0);
    texts.forEach((t,i)=>{const h=(tb.h-G*(texts.length-1))*hs[i]/tot;T[i]={x:tb.x,y,w:tb.w,h};y+=h+G});
    return {x:box.x,y:top?box.y+th+G*2:box.y,w:box.w,h:box.h-th-G*2}};
  const place=(items,box)=>{if(items.length)splitBox(items,box,R,G).forEach((r,j)=>{P[items[j].i]=r})};
  if(!(sides[0]&&sides[1])){place(ph,textBox(page(sides[1]?1:0)));return {photos:P,texts:T}}
  let mode='split';const landscape=ph.findIndex(p=>p.ar>1.3);
  if(n===1||(n>=3&&landscape>=0&&R()<.18))mode='pano';else if(n>=2&&R()<.22)mode='hero';
  const textSide=R()<.5?0:1;
  if(mode==='pano'){const pi=Math.max(0,landscape),rest=ph.filter((_,i)=>i!==pi);const hh=rest.length||texts.length?PH*(.5+R()*.15):PH;
    P[ph[pi].i]={x:0,y:0,w:PW*2,h:hh};
    if(rest.length||texts.length){let box={x:m,y:hh+G*2,w:PW*2-2*m,h:PH-hh-G*2-m};
      if(texts.length){const tw=box.w*.32,tb={x:textSide?box.x+box.w-tw:box.x,y:box.y,w:tw,h:box.h};let y=tb.y;texts.forEach((t,i)=>{const h=(tb.h-G*(texts.length-1))/texts.length;T[i]={x:tb.x,y,w:tb.w,h};y+=h+G});
        box={x:textSide?box.x:box.x+tw+G*2,y:box.y,w:box.w-tw-G*2,h:box.h}}
      if(rest.length)place(rest.map(p=>({ar:Math.max(p.ar,.9),i:p.i})),box)}
    return {photos:P,texts:T}}
  if(mode==='hero'){const heroSide=R()<.5?0:1,hi=Math.floor(R()*n);const rest=ph.filter((_,i)=>i!==hi);P[ph[hi].i]={x:heroSide*PW,y:0,w:PW,h:PH};place(rest,textBox(page(1-heroSide)));return {photos:P,texts:T}}
  const k=n<=1?n:Math.max(1,Math.min(n-1,Math.round(n/2+(R()-.5)*(n>3?2:1))));const left=ph.slice(0,k),right=ph.slice(k);
  if(!right.length){place(left,textBox(page(0)));return {photos:P,texts:T}}
  const lb=textSide===0?textBox(page(0)):page(0),rb=textSide===1?textBox(page(1)):page(1);place(left,lb);place(right,rb);return {photos:P,texts:T}}
function roleOf(it){const t=it.tx||{};if(t.role)return /title/.test(t.role)?'title':t.role==='body'?'body':'other';const mx=Math.max(0,...(t.paras||[]).map(p=>p.sz||10));return mx>=18?'title':'body'}
function flipFrom(k){const m=new Map();const el=spEl(k);if(el)el.querySelectorAll('.it').forEach(n=>m.set(n.dataset.id,n.getBoundingClientRect()));return m}
function flipTo(k,before){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const el=spEl(k);if(!el)return;for(const [id,from] of before){const n=el.querySelector(`.it[data-id="${id}"]`);if(!n||!from.width)continue;const to=n.getBoundingClientRect();if(!to.width)continue;
    if(Math.abs(from.left-to.left)+Math.abs(from.top-to.top)+Math.abs(from.width-to.width)+Math.abs(from.height-to.height)<1)continue;
    n.animate([{transform:`translate(${(from.left-to.left)/S.z}px,${(from.top-to.top)/S.z}px) scale(${from.width/to.width},${from.height/to.height})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})}}
function recompose(k){const d=S.doc;const [l,r]=pagesOf(k);const before=flipFrom(k);const items=begin(k);const imgs=items.filter(i=>i.k==='img'&&editable(i)),txs=items.filter(i=>i.k==='txt'&&editable(i));
  if(!imgs.length){cancel();flash('Ajoutez d\'abord des photos sur cette planche');return}
  const ar=i=>{const z=i.img&&i.img.p&&S.o.photoSize?S.o.photoSize(i.img.p):null;return z&&z.w&&z.h?z.w/z.h:i.w/i.h};
  S.seeds[k]=(S.seeds[k]||(k*7919+imgs.length*31))+1+Math.floor(Math.random()*997);
  const res=composeSpread(imgs.map(i=>({ar:ar(i)})),txs.map(t=>({role:roleOf(t)})),S.seeds[k],d.pw,d.ph,[!!l,!!r]);
  imgs.forEach((it,i)=>{const b=res.photos[i];if(!b)return;it.x=b.x;it.y=b.y;it.w=b.w;it.h=b.h;delete it.r;if(it.img){it.img.z=1;it.img.ox=50;it.img.oy=50}});
  txs.forEach((it,i)=>{const b=res.texts[i];if(!b)return;it.x=b.x;it.y=b.y;it.w=b.w;it.h=b.h;delete it.r});
  commit('Autre composition');S.sel=new Set();S.content=null;drawSpread(k);chrome();flipTo(k,before)}
/* ---------- structure : ajouter ou retirer une double page (livres en planches doubles) ---------- */
function shiftSpreads(from,by){const ks=Object.keys(S.doc.spreads).map(Number).filter(q=>q>from).sort((a,b)=>by>0?b-a:a-b);for(const q of ks){S.doc.spreads[q+by]=S.doc.spreads[q];delete S.doc.spreads[q]}}
function sendAll(){if(!S.live)return;const me=S.o.live.me.sid;S.live.send({t:'struct',sid:me,pageCount:S.o.pageCount});let part={},size=0;const fl=()=>{if(Object.keys(part).length)S.live.send({t:'doc',sid:me,to:null,spreads:part,layers:S.doc.layers});part={};size=0};
  for(const k of Object.keys(S.doc.spreads)){const js=JSON.stringify(S.doc.spreads[k]);if(size+js.length>90000)fl();part[k]=S.doc.spreads[k];size+=js.length}fl()}
function restructured(msg,info){S.doc.sv=(S.doc.sv||0)+1;S.undo=[];S.redo=[];S.sel=new Set();S.selK=null;S.content=null;S.armed=null;if(S.o.onStructure)S.o.onStructure(info);changed();rebuild();sendAll();flash(msg)}
function addSpread(at){if(!S.o.canStructure)return;if(S.edit!=null)endEdit();const k=at!=null&&S.keys.includes(at)?at:S.cur;const nk=k===0?(S.dbl?1:2):k+2;shiftSpreads(k,2);S.doc.spreads[nk]={items:[]};S.o.pageCount+=2;S.cur=nk;restructured('Double page ajoutée',{pageCount:S.o.pageCount,from:k,by:2})}
function delSpread(){const k=S.cur;if(!S.o.canStructure||k===0||S.keys.length<=2)return;if(S.edit!=null)endEdit();const i=S.keys.indexOf(k);delete S.doc.spreads[k];shiftSpreads(k,-2);S.o.pageCount-=2;S.cur=S.keys[Math.max(0,i-1)];restructured('Planche supprimée',{pageCount:S.o.pageCount,from:k,by:-2})}

/* ---------- à plusieurs : présence, curseurs, modifications bloc par bloc ---------- */
function sendDiff(k,before,after){if(!S.live)return;const B=new Map(before.map(i=>[i.id,JSON.stringify(i)]));const A=new Set(after.map(i=>i.id));const up=after.filter(i=>B.get(i.id)!==JSON.stringify(i));const del=before.filter(i=>!A.has(i.id)).map(i=>i.id);
  if(up.length||del.length)S.live.send({t:'i',sid:S.o.live.me.sid,k,up,del,order:after.map(i=>i.id)})}
function liveMsg(m){if(!S||!m||m.sid===S.o.live.me.sid)return;
  if(m.t==='hello'){const me=S.o.live.me.sid;const first=[...S.peers.keys()].filter(x=>x!==m.sid).concat(me).sort()[0];if(first!==me)return;   // one person answers: the first by id
    const keys=Object.keys(S.doc.spreads);let part={},size=0;const flushPart=()=>{if(Object.keys(part).length)S.live.send({t:'doc',sid:me,to:m.sid,spreads:part,layers:S.doc.layers});part={};size=0};
    for(const k of keys){const js=JSON.stringify(S.doc.spreads[k]);if(size+js.length>90000)flushPart();part[k]=S.doc.spreads[k];size+=js.length}flushPart();return}
  if(m.t==='struct'){S.o.pageCount=m.pageCount;S.doc.spreads={};S.undo=[];S.redo=[];S.sel=new Set();S.selK=null;S.content=null;S.edit=null;S.drag=null;if(S.o.onStructure)S.o.onStructure({pageCount:m.pageCount,remote:true});rebuild();flash('La structure du livre a changé');return}
  if(m.t==='doc'){if(m.to&&m.to!==S.o.live.me.sid)return;let n=0;for(const [k,sp] of Object.entries(m.spreads||{})){if((S.drag&&S.drag.k===+k)||(S.edit&&S.edit.k===+k))continue;if(JSON.stringify(S.doc.spreads[k])!==JSON.stringify(sp)){S.doc.spreads[k]=sp;n++;const el=spEl(+k);if(el&&el.dataset.drawn)drawSpread(+k);touch(+k)}}if(m.layers)S.doc.layers=Object.assign({},m.layers,{ref:S.doc.layers.ref});if(n)flash(`${n} planche${n>1?'s':''} mise${n>1?'s':''} à jour depuis l'autre appareil`);return}
  if(m.t==='c'){const p=S.peers.get(m.sid)||{};Object.assign(p,{k:m.k,x:m.x,y:m.y,at:Date.now()});S.peers.set(m.sid,p);drawCursor(m.sid);return}
  if(m.t==='l'){S.doc.layers=m.layers||{};for(const k of S.vis)drawSpread(k);panel();return}
  if(m.t==='i'){const items=own(m.k);for(const id of m.del||[]){const i=items.findIndex(x=>x.id===id);if(i>=0)items.splice(i,1);S.sel.delete(id);const sp=S.doc.spreads[m.k];sp.del=sp.del||{};sp.del[id]=Date.now()}
    for(const it of m.up||[]){if(S.drag&&S.drag.k===m.k&&(S.drag.id===it.id||(S.drag.ids&&S.drag.ids.has(it.id))))continue;if(S.edit&&S.edit.k===m.k&&S.edit.id===it.id)continue;const i=items.findIndex(x=>x.id===it.id);if(i>=0)items[i]=it;else items.push(it)}
    if(m.order){const pos=new Map(m.order.map((id,i)=>[id,i]));items.sort((a,z)=>(pos.has(a.id)?pos.get(a.id):1e6)-(pos.has(z.id)?pos.get(z.id):1e6))}
    const el=spEl(m.k);if(el&&el.dataset.drawn){if(S.edit&&S.edit.k===m.k){for(const id of m.del||[]){const n=el.querySelector(`.it[data-id="${id}"]`);if(n)n.remove()}for(const it of m.up||[]){if(it.id===S.edit.id)continue;const n=el.querySelector(`.it[data-id="${it.id}"]`);const t=document.createElement('div');t.innerHTML=itemHtml(it);if(n&&t.firstChild)n.replaceWith(t.firstChild);else if(t.firstChild)el.querySelector('.at-over').before(t.firstChild)}}else drawSpread(m.k)}
    touch(m.k);const p=S.peers.get(m.sid);if(p){p.act=Date.now();drawPeers()}if(S.selK===m.k)ctl()}}
function livePeers(list){if(!S)return;if(!S.helloed&&(list||[]).some(p=>p&&p.sid&&p.sid!==S.o.live.me.sid)){S.helloed=true;setTimeout(()=>{if(S&&S.live)S.live.send({t:'hello',sid:S.o.live.me.sid})},400)}const seen=new Set();for(const p of list||[]){if(!p||!p.sid||p.sid===S.o.live.me.sid)continue;seen.add(p.sid);S.peers.set(p.sid,Object.assign(S.peers.get(p.sid)||{},{name:p.name,hue:p.hue}))}
  for(const sid of [...S.peers.keys()])if(!seen.has(sid)){S.peers.delete(sid);S.root.querySelectorAll(`.pc[data-sid="${sid}"]`).forEach(n=>n.remove())}drawPeers()}
function drawPeers(){const el=S.root.querySelector('.at-peers');if(!el)return;const ps=[...S.peers.values()];el.innerHTML=ps.map(p=>`<span class="at-peer" style="--h:${+p.hue||200}" title="${esc(p.name||'Quelqu\'un')} est dans ce livre">${esc(String(p.name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</span>`).join('')+(ps.length?`<span class="at-peern">${ps.length===1?esc(ps[0].name||'Quelqu\'un')+' est là':ps.length+' personnes sont là'}</span>`:'')}
function drawCursor(sid){const p=S.peers.get(sid);S.root.querySelectorAll(`.pc[data-sid="${sid}"]`).forEach(n=>{if(+n.dataset.k!==p.k)n.remove()});if(!p||p.k==null)return;const el=spEl(p.k);const inn=el&&el.dataset.drawn&&el.querySelector('.at-in');if(!inn)return;
  let n=inn.querySelector(`.pc[data-sid="${sid}"]`);if(!n){n=document.createElement('div');n.className='pc';n.dataset.sid=sid;n.dataset.k=p.k;n.style.setProperty('--h',+p.hue||200);n.innerHTML=`<svg viewBox="0 0 16 16" width="16" height="16"><path d="M2 1.5v12l3.3-3 2.2 4.6 2-.9-2.2-4.6h4.4z" fill="hsl(var(--h) 80% 55%)" stroke="#fff" stroke-width="1"/></svg><span>${esc(p.name||'')}</span>`;inn.appendChild(n)}
  n.style.transform=`translate(${p.x}px,${p.y}px) scale(var(--iz))`}
function sendCursor(e){if(!S.live)return;const now=Date.now();if(now-(S.curT||0)<70)return;S.curT=now;const k=spreadAt(e);if(k==null)return;const p=at(e,k);S.live.send({t:'c',sid:S.o.live.me.sid,k,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10})}

/* ---------- actions ---------- */
function click(e){const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  switch(a){
    case 'close':close();break;case 'undo':undo();break;case 'redo':redo();break;
    case 'zin':setZoom(S.z*1.25);break;case 'zout':setZoom(S.z/1.25);break;case 'zfit':setZoom(fitZoom(),true);centerX();goTo(S.cur);break;
    case 'tool':S.tool=b.dataset.t;if(S.tool!=='sel'&&S.sel.size)select(S.selK,[]);chrome();break;
    case 'panel':S.panel=b.dataset.p;panel();break;
    case 'mode':S.simple=!S.simple;if(S.o.onMode)S.o.onMode(S.simple);rebuild();break;
    case 'export':flush();if(S.o.exportBook){flash('Préparation du fichier…');Promise.resolve(S.o.exportBook({pw:S.doc.pw,ph:S.doc.ph,dbl:S.dbl,spreads:S.keys.map(k=>({k,pages:pagesOf(k),items:clone(itemsOf(k)).filter(it=>!lay(layerOf(it)).hidden).map(it=>{if(it.k==='txt'){it.paras=txtParas(it);const f=fitFactor(it);if(f<1){const r1=v=>Math.round(v*f*10)/10;it.paras=it.paras.map(q=>Object.assign({},q,{sz:r1(q.sz||10),ld:r1(q.ld||Math.round((q.sz||10)*1.25))},q.sb?{sb:r1(q.sb)}:{}))}}if(it.mod&&S.o.moduleHtml)it.html=S.o.moduleHtml(it);return it})}))},t=>{if(S)flash(t)})).then(m=>{if(S&&m)flash(m)}).catch(e=>{if(S)flash('Export impossible : '+(e.message||e))})}break;
    case 'shuffle':recompose(S.cur);break;
    case 'addsp':addSpread(b.dataset.k!=null?+b.dataset.k:null);break;
    case 'delsp':if(S.armed==='delsp')delSpread();else{S.armed='delsp';panel();setTimeout(()=>{if(S&&S.armed==='delsp'){S.armed=null;if(S.panel==='pages')panel()}},3500)}break;
    case 'nextlow':{const low=lowRes();if(!low.length)break;S.lowI=((S.lowI||0)+1)%low.length;const t=low[S.lowI];goTo(t.k);setTimeout(()=>{if(S){select(t.k,[t.id])}},350);break}
    case 'addtxt':{const k=S.cur;const d=S.doc;const [l]=pagesOf(k);const ox=l?0:d.pw;const items=begin(k);const it={id:uid(),k:'txt',l:'textes',x:ox+d.pw*.12,y:d.ph*.42,w:d.pw*.76,h:d.ph*.14,tx:{paras:[{t:'',sz:14,ld:19,al:'l'}]}};items.push(it);commit('Nouveau bloc de texte');drawSpread(k);select(k,[it.id]);startEdit(k,it.id);break}
    case 'crop':{const it=selItems()[0];if(it&&it.img&&it.img.p){S.content=it.id;drawSel();flash('Glissez la photo pour la cadrer, pincez ou utilisez la molette pour zoomer')}break}
    case 'pickph':S.panel='photos';S.onlyFree=false;panel();flash('Choisissez une photo dans la liste');break;
    case 'edit':{const it=selItems()[0];if(it&&it.k==='txt')startEdit(S.selK,it.id);break}
    case 'panelx':S.panel='extras';panel();break;
    case 't-size':{const dlt=+b.dataset.d;tstyle(p=>{const sz=Math.max(6,(p.sz||10)+dlt*((p.sz||10)>=20?2:1));return {sz,ld:Math.round(sz*((p.ld||(p.sz||10)*1.25)/(p.sz||10))*10)/10}});break}
    case 'useph':{const p=b.dataset.p;const one=selItems().length===1&&selItems()[0].k==='img'?selItems()[0]:null;const k=one?S.selK:S.cur;const items=begin(k);
      if(one){const t=items.find(i=>i.id===one.id);t.img={p,fit:(t.img&&t.img.fit)||'fill'};commit('Photo placée');drawSpread(k);chrome()}
      else{const d=S.doc;const [,r]=pagesOf(k);const z=S.o.photoSize?S.o.photoSize(p):null;const ar=z&&z.w&&z.h?z.w/z.h:1.5;const w=d.pw*.5,h=w/ar;const cx=r?d.pw*1.5:d.pw*.5;const empty=items.find(i=>i.k==='img'&&!hasImg(i)&&editable(i));
        if(empty){empty.img={p,fit:'fill'};commit('Photo placée');drawSpread(k);select(k,[empty.id])}
        else{const it={id:uid(),k:'img',l:'photos',x:cx-w/2,y:(d.ph-h)/2,w,h,img:{p,fit:'fill'}};items.push(it);commit('Photo ajoutée');if(S.simple)recompose(k);else{drawSpread(k);select(k,[it.id])}}panel()}
      break}
    case 'mapcredit':{const k=S.keys[S.keys.length-1];const d=S.doc;const [l,r]=pagesOf(k);const x0=(r?d.pw:0)+44;const items=begin(k);const zt=Math.max(0,...items.map(i=>i.z||0))+1;items.push({id:uid(),k:'txt',l:'textes',x:x0,y:d.ph-62,w:d.pw-88,h:12,z:zt,tx:{role:'credit',paras:[{t:'Cartes : © les contributeurs d\u2019OpenStreetMap',sz:6.5,ld:9,al:'l',col:'#7a8191'}]}});commit('Mention des cartes ajoutée');drawSpread(k);goTo(k);chrome();break}
    case 'addmod':{const x=(S.o.extras?S.o.extras():[])[+b.dataset.i];if(!x)break;const k=S.cur;const d=S.doc;const [,r]=pagesOf(k);const w=pt(x.w),h=pt(x.h);const cx=r?d.pw*1.5:d.pw*.5;const items=begin(k);const zt=Math.max(0,...items.map(i=>i.z||0))+1;
      const it={id:uid(),k:'box',l:'photos',x:cx-w/2,y:(d.ph-h)/2,w,h,z:zt,lb:x.name,mod:{type:x.type,data:clone(x.data||{})}};items.push(it);commit('Ajout : '+x.name);drawSpread(k);select(k,[it.id]);panel();break}
    case 'goto':if(S.sel.size)select(S.selK,[]);goTo(+b.dataset.k);panel();break;
    case 'lpage':S.lpage=b.dataset.n==='sp'?'sp':+b.dataset.n;panel();break;
    case 'relay':{const pv=pagesOf(S.cur).filter(isNum);if(!pv.length)break;const lid=b.dataset.l||'';const l=lid.startsWith('lib:')?libLayout(lid.slice(4)):(()=>{const x=(S.o.layouts?S.o.layouts():[]).find(y=>y.id===lid);return x?Object.assign({scope:'page'},x):null})();relayout(laySel(pv),l);break}
    case 'jn-open':if(S.o.journal)S.o.journal.open(b.dataset.id);break;
    case 'jn-link':{if(!S.o.journal)break;const pv=[...new Set(pagesOf(S.cur).map(q=>isNum(q)?q:0))];Promise.resolve(S.o.journal.toggle(b.dataset.id,pv)).then(()=>{if(S)panel()});break}
    case 'jn-put':{if(!S.o.journal)break;const n=S.o.journal.list().find(x=>x.id===b.dataset.id);if(!n)break;const k=S.cur;const d=S.doc;const [l]=pagesOf(k);const ox=l?0:d.pw;const lines=String(n.text||n.title||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);if(!lines.length)break;
      const items=begin(k);const zt=Math.max(0,...items.map(i=>i.z||0))+1;const w=d.pw*.76;const est=lines.reduce((q,s)=>q+Math.max(1,Math.ceil(s.length*5.2/w)),0)*15+8;const it={id:uid(),k:'txt',l:'textes',x:ox+d.pw*.12,y:d.ph*.3,w,h:Math.min(d.ph*.6,Math.max(40,est)),z:zt,tx:{role:'body',paras:lines.map(t=>({t,sz:10.5,ld:15,al:'l'}))}};
      items.push(it);commit('Texte du journal posé');drawSpread(k);select(k,[it.id]);chrome();flash('Texte posé : déplacez-le et mettez-le en forme');break}
    case 'lib-savelay':{const pv=pagesOf(S.cur).filter(isNum);if(!pv.length||!S.o.lib)break;const sel=laySel(pv);const fs=framesOfSel(sel);if(!fs.length){flash('Rien à garder : aucun bloc photo ou texte ici');break}const np=fs.filter(f=>f.k==='ph').length,nt=fs.length-np;
      libAdd('layout',`${np} photo${np>1?'s':''}${nt?' + texte':''}${sel==='sp'?' · double page':''}`,{scope:sel==='sp'?'spread':'page',pw:S.doc.pw,ph:S.doc.ph,frames:fs});break}
    case 'lib-savecover':{if(!S.o.lib||!S.dbl)break;const c=coverData();if(!c.items.length){flash('La couverture est vide');break}libAdd('cover',S.o.title||'Couverture',c);break}
    case 'lib-cover':{if(!S.o.lib)break;const e=S.o.lib.covers().find(x=>x.id===b.dataset.l);if(e)applyCover(e);break}
    case 'savelay':{const pv=pagesOf(S.cur).filter(isNum);if(!pv.length)break;const page=pv.includes(S.lpage)?S.lpage:pv[0];const fs=framesOfSel(page);
      if(!fs.length){flash('Cette page n\'a aucun bloc à enregistrer');break}const nphot=fs.filter(f=>f.k==='ph').length,ntx=fs.length-nphot;S.o.saveLayout(`${nphot} photo${nphot>1?'s':''}${ntx?' + texte':''} (p. ${page})`,fs);panel();flash('Mise en page enregistrée : elle est dans la liste ci-dessous et dans l\'onglet Mises en page');break}
    case 'invite':S.o.invite(48).then(u=>{if(!S)return;S.inviteUrl=u;panel()}).catch(e=>flash('Lien non créé : '+(e.message||e)));break;
    case 'copyinv':navigator.clipboard.writeText(S.inviteUrl).then(()=>flash('Lien copié'),()=>flash('Sélectionnez le lien et copiez-le'));break;
    case 'lockwh':S.lock=!S.lock;ctl();break;
    case 'rot':mutate('Rotation du bloc',its=>its.forEach(i=>i.r=(((i.r||0)+ +b.dataset.d)%360+360)%360));break;
    case 'flip':mutate('Miroir',its=>its.forEach(i=>{const q=b.dataset.d==='x'?'fx':'fy';if(i[q])delete i[q];else i[q]=1}));break;
    case 'nofill':mutate('Sans fond',its=>its.forEach(i=>delete i.fill));break;
    case 'fit':mutate('Ajustement de la photo',its=>its.forEach(i=>{if(i.img){i.img.fit=b.dataset.m;i.img.z=1;i.img.ox=50;i.img.oy=50}}));break;
    case 'irot':mutate('Rotation de la photo',its=>its.forEach(i=>{if(i.img)i.img.r=((i.img.r||0)+90)%360}));break;
    case 'front':mutate('Premier plan',(its,all)=>{let m=Math.max(0,...all.map(i=>i.z||0));its.forEach(i=>i.z=++m)});break;
    case 'backw':mutate('Arrière-plan',(its,all)=>{let m=Math.min(0,...all.map(i=>i.z||0));its.forEach(i=>i.z=--m)});break;
    case 'del':key({key:'Delete',target:document.body,preventDefault(){}});break;
    case 'lyeye':case 'lylock':{const L=S.doc.layers[b.dataset.l]=S.doc.layers[b.dataset.l]||{};if(a==='lyeye')L.hidden=!L.hidden;else L.locked=!L.locked;if(S.live)S.live.send({t:'l',sid:S.o.live.me.sid,layers:S.doc.layers});S.sel=new Set();S.content=null;for(const k of S.vis)drawSpread(k);changed();chrome();break}
    case 'tolayer':mutate('Changement de calque',its=>its.forEach(i=>i.l=b.dataset.l));break;
    case 't-al':tstyle({al:b.dataset.v});break;case 't-b':tstyle(p=>({wt:p.wt>=600?400:700}));break;case 't-i':tstyle(p=>({it:!p.it}));break;
    case 't-vj':mutate('Alignement vertical',its=>its.forEach(i=>{if(i.tx)i.tx.vj=b.dataset.v}));break;
    case 'redac':flush();if(S.o.openText)S.o.openText(b.dataset.tk);break}}
function tstyle(patch){mutate('Style du texte',its=>its.forEach(i=>{if(!i.tx)return;i.tx.paras=(i.tx.paras&&i.tx.paras.length?i.tx.paras:[{t:''}]).map(p=>Object.assign(p,typeof patch==='function'?patch(p):patch))}))}
function change(e){const t=e.target;const f=t.dataset&&t.dataset.f;if(!f)return;
  if(f==='onlyfree'){S.onlyFree=t.checked;panel();return}
  if(f==='mod'){const key=t.dataset.key.split('.');mutate('Réglage de l\'élément',its=>its.forEach(i=>{if(!i.mod)return;i.mod.data=i.mod.data||{};let o=i.mod.data;for(const q of key.slice(0,-1)){o[q]=o[q]||{};o=o[q]}o[key[key.length-1]]=t.value}));return}
  if(f==='addph'||f==='addhere'){const files=[...t.files];t.value='';if(!files.length||!S.o.addPhotos)return;const here=f==='addhere';const k0=S.cur;
    const step=(i,n)=>{S.busyPh=`Envoi de la photo ${i} sur ${n}…`;if(!S)return;if(here)ctl();else if(S.panel==='photos')panel()};
    S.o.addPhotos(files,step).then(res=>{if(!S)return;S.busyPh='';const keys=(res&&res.keys)||[];const ko=(res&&res.ko)||0;
      if(here&&keys.length){const d=S.doc;const items=begin(k0);const [,r]=pagesOf(k0);for(const p of keys){const empty=items.find(i=>i.k==='img'&&!hasImg(i)&&editable(i));if(empty){empty.img={p,fit:'fill'};continue}const z=S.o.photoSize?S.o.photoSize(p):null;const ar=z&&z.w?z.w/z.h:1.5;const w=d.pw*.4;items.push({id:uid(),k:'img',l:'photos',x:(r?d.pw:0)+d.pw*.3,y:d.ph*.3,w,h:w/ar,img:{p,fit:'fill'}})}commit('Photos ajoutées');recompose(k0)}
      chrome();flash(ko?`${keys.length} photo${keys.length>1?'s':''} ajoutée${keys.length>1?'s':''} · ${ko} non lue${ko>1?'s':''}`:`${keys.length} photo${keys.length>1?'s':''} ajoutée${keys.length>1?'s':''}`)});return}
  if(f==='t-fit')return mutate('Ajustement du texte',its=>its.forEach(i=>{if(i.tx)i.tx.fit=t.checked?1:0}));
  const v=num(t.value);
  if(f==='t-sz'&&v>0)return tstyle(p=>({sz:v,ld:Math.round(v*((p.ld||p.sz*1.25)/(p.sz||10))*10)/10}));
  if(f==='t-ld'&&v>0)return tstyle({ld:v});if(f==='t-col')return tstyle({col:t.value});
  if(f==='t-ins'&&v!=null)return mutate('Marge intérieure',its=>its.forEach(i=>{if(i.tx)i.tx.ins=[pt(v),pt(v),pt(v),pt(v)]}));
  setField(f,t.value)}

function bindStage(){const st=S.stage;st.addEventListener('pointerdown',down);st.addEventListener('pointermove',move);st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);st.addEventListener('dblclick',dbl);
  st.addEventListener('wheel',wheel,{passive:false});st.addEventListener('scroll',scrolled,{passive:true});
  st.addEventListener('focusout',e=>{if(S&&S.edit!=null&&e.target.closest&&e.target.closest('.k-tx'))setTimeout(()=>{if(S&&S.edit!=null&&!S.root.querySelector('.k-tx:focus'))endEdit()},0)});
  st.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('text/x-mb-photo')){e.preventDefault();dropTarget(e,null)}});
  st.addEventListener('drop',e=>{const p=e.dataTransfer.getData('text/x-mb-photo');if(!p)return;e.preventDefault();placePhoto(e,p)})}
function rebuild(){if(S.io)S.io.disconnect();for(const k of [...S.mounts.keys()])unmountMods(k);S.vis=new Set();S.keys=spreadKeys(S.o.pageCount,S.dbl);if(!S.keys.includes(S.cur))S.cur=S.keys[S.keys.length-1];
  S.root.classList.toggle('simple',!!S.simple);if(S.simple&&S.panel==='layers')S.panel='pages';shell();requestAnimationFrame(()=>{if(!S)return;measure();centerX();if(S.cur)goTo(S.cur,true)})}
function open(o){if(S)close(true);const root=document.createElement('div');root.className='atl'+(o.simple?' simple':'');root.id='atelier';document.body.appendChild(root);document.documentElement.classList.add('atl-on');
  const doc=o.doc&&o.doc.v===1?clone(o.doc):newDoc(o);doc.pw=o.pageW;doc.ph=o.pageH;doc.layers=doc.layers||{};if(!doc.layers.ref)doc.layers.ref={hidden:true};doc.spreads=doc.spreads||{};
  S={o,root,doc,dbl:!!(doc.doubles||o.doubles),keys:null,simple:!!o.simple,seeds:{},mounts:new Map(),seedCache:new Map(),peers:new Map(),tp:new Map(),vis:new Set(),sel:new Set(),selK:null,cur:o.start||0,tool:'sel',panel:'pages',z:.5,undo:[],redo:[],lock:false,onlyFree:true};
  S.keys=spreadKeys(o.pageCount,S.dbl);if(!S.keys.includes(S.cur))S.cur=0;
  shell();setZoom(fitZoom(),true);if(o.live){try{S.live=o.live.open({msg:liveMsg,peers:livePeers})}catch(e){console.warn(e)}}
  root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.at-ctl input,.at-panel input')){e.preventDefault();e.target.blur()}});
  root.addEventListener('dragstart',e=>{const p=e.target.closest('.k-ph');if(!p)return;e.dataTransfer.setData('text/x-mb-photo',p.dataset.p);e.dataTransfer.effectAllowed='copy'});
  document.addEventListener('keydown',key);document.addEventListener('keyup',keyup);
  S.onRz=()=>{if(S)measure()};window.addEventListener('resize',S.onRz);S.onFonts=()=>refitAll();if(document.fonts){document.fonts.addEventListener('loadingdone',S.onFonts);document.fonts.ready.then(()=>refitAll())}
  requestAnimationFrame(()=>{if(!S)return;measure();setZoom(fitZoom(),true);centerX();if(S.cur)goTo(S.cur,true)});return api}
function close(silent){if(!S)return;if(S.edit!=null)endEdit();flush();const o=S.o;document.removeEventListener('keydown',key);document.removeEventListener('keyup',keyup);if(S.live){try{S.live.close()}catch(e){}}for(const k of [...S.mounts.keys()])unmountMods(k);if(S.io)S.io.disconnect();if(S.ro)S.ro.disconnect();window.removeEventListener('resize',S.onRz);if(document.fonts)document.fonts.removeEventListener('loadingdone',S.onFonts);clearTimeout(S.waitT);S.root.remove();document.documentElement.classList.remove('atl-on');S=null;if(!silent&&o.onClose)o.onClose()}
const api={open,close,get isOpen(){return !!S},panel(){if(S&&S.edit==null)panel()},goPage(p){if(!S)return;const k=p===0?0:keyOfPage(+p);if(S.keys.includes(k)){goTo(k);panel()}},refresh(){if(!S||S.drag||S.edit!=null)return;S.seedCache.clear();for(const k of S.vis)drawSpread(k);panel()},_state:()=>S,merge:mergeDocs,absorb(theirs){if(!S||!theirs||S.drag||S.edit!=null)return false;const a=JSON.stringify(S.doc.spreads);const m=mergeDocs(S.doc,theirs);if(m!==S.doc&&(m.sv||0)!==(S.doc.sv||0))return false;S.doc.spreads=m.spreads;if(JSON.stringify(S.doc.spreads)===a)return false;for(const k of S.vis)drawSpread(k);panel();return true},exportNow(){if(S)click({target:S.root.querySelector('[data-a="export"]')})},compose:(photos,texts,seed,pw,ph,sides)=>composeSpread(photos,texts,seed,pw,ph,sides||[true,true])};
window.Atelier=api;
})();
