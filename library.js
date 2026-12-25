/* moodbook — Bibliothèques : couvertures et mises en page gardées une fois pour tous les livres.
   Réservées aux administrateurs et aux profils que l'administrateur a choisis (profiles.lib) ; la base applique la même règle (table library).
   Une mise en page : { scope:'page'|'spread', pw, ph, frames:[{k:'ph'|'tx', x,y,w,h (en fractions de page), sh?, r?, role?, paras?}] }.
   Une couverture   : { pw, ph, items:[blocs de la planche 4e + 1re, sans les photos] }.
   Les entrées s'ajoutent depuis l'Atelier (panneau Pages) ; cet écran sert à les parcourir, les renommer et les retirer. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L={rows:[],loaded:false,loading:null,err:'',root:null,tab:'cover',armed:null,subs:new Set()};
const M=()=>window.MB;
const can=()=>!!(M()&&M().canLib&&M().canLib());
const COLS='id,kind,name,data,created_by,created_at,updated_at';
const changed=()=>{draw();for(const f of L.subs){try{f()}catch(e){}}};
async function load(force){if(!can()){L.rows=[];L.loaded=false;return []}if(L.loading)return L.loading;if(L.loaded&&!force)return L.rows;
  L.loading=(async()=>{try{const r=await M().sb().from('library').select(COLS).order('created_at',{ascending:false});if(r.error)throw r.error;L.rows=r.data||[];L.err=''}
    catch(e){L.err=e.message||String(e)}L.loaded=true;L.loading=null;changed();return L.rows})();return L.loading}
const list=kind=>can()?L.rows.filter(r=>r.kind===kind):[];
async function add(kind,name,data){if(!can())throw new Error('Accès réservé');const r=await M().sb().from('library').insert({kind,name:String(name||'').trim().slice(0,80),data,created_by:M().user().id}).select(COLS);
  if(r.error)throw r.error;const row=(r.data||[])[0];if(row)L.rows.unshift(row);changed();return row}
async function rename(id,name){name=String(name||'').trim().slice(0,80);const row=L.rows.find(r=>r.id===id);if(!row||row.name===name)return;
  const r=await M().sb().from('library').update({name,updated_at:new Date().toISOString()}).eq('id',id).select('id');if(r.error||!(r.data||[]).length){M().toast('Nom non enregistré'+(r.error?' : '+r.error.message:''));return}row.name=name;changed()}
async function remove(id){const r=await M().sb().from('library').delete().eq('id',id).select('id');if(r.error||!(r.data||[]).length){M().toast('Suppression impossible'+(r.error?' : '+r.error.message:''));return}
  L.rows=L.rows.filter(x=>x.id!==id);M().toast('Retiré de la bibliothèque');changed()}

/* Vignette schématique : photos en gris, textes en traits ; pour une couverture, les grands textes sont écrits avec leur police. */
function thumb(e){const d=(e&&e.data)||{};const pw=d.pw||576,ph=d.ph||720;
  if(e.kind==='layout'){const sp=d.scope==='spread';const W=sp?2:1;
    return `<span class="lbt${sp?' sp':''}" style="aspect-ratio:${W*pw}/${ph}">${sp?'<i class="lbt-fold"></i>':''}${(d.frames||[]).map(f=>`<i class="lbt-${f.k==='tx'?'tx':'ph'}${f.sh==='ov'?' ov':''}" style="left:${f.x/W*100}%;top:${f.y*100}%;width:${f.w/W*100}%;height:${f.h*100}%${f.r?`;transform:rotate(${f.r}deg)`:''}"></i>`).join('')}</span>`}
  const W=2*pw;
  return `<span class="lbt sp cov" style="aspect-ratio:${W}/${ph}"><i class="lbt-fold"></i>${(d.items||[]).slice().sort((a,z)=>(a.z||0)-(z.z||0)).map(it=>{
    const box=`left:${it.x/W*100}%;top:${it.y/ph*100}%;width:${it.w/W*100}%;height:${it.h/ph*100}%${it.r?`;transform:rotate(${it.r}deg)`:''}`;
    if(it.k==='txt'){const p=((it.tx&&it.tx.paras)||[])[0]||{};const t=((it.tx&&it.tx.paras)||[]).map(q=>q.t||'').join(' ').trim();
      if(t&&(p.sz||0)>=16)return `<i class="lbt-t" style="${box};font-size:${(p.sz/ph*100).toFixed(2)}cqh;line-height:${(((p.ld||p.sz*1.1))/ph*100).toFixed(2)}cqh;text-align:${({l:'left',c:'center',r:'right',j:'left'})[p.al]||'left'};color:${esc(p.col||'#1c2230')}${p.ff?`;font-family:'${esc(p.ff)}',sans-serif`:''}${p.wt?`;font-weight:${+p.wt||400}`:''}${p.caps?';text-transform:uppercase':''}">${esc(t)}</i>`;
      return `<i class="lbt-tx" style="${box}"></i>`}
    if(it.mod)return `<i class="lbt-md" style="${box}"></i>`;
    if(it.k==='img')return `<i class="lbt-ph${it.sh==='ov'?' ov':''}" style="${box}"></i>`;
    if(it.k==='box')return `<i class="lbt-bx${it.sh==='ov'?' ov':''}" style="${box}${it.fill?`;background:${esc(it.fill)}`:''}"></i>`;
    return `<i class="lbt-md" style="${box}"></i>`}).join('')}</span>`}
const mmOf=pt=>Math.round(pt*25.4/72);
function meta(e){const d=e.data||{};const fmt=`${mmOf(d.pw||0)} × ${mmOf(d.ph||0)} mm`;
  if(e.kind==='layout'){const np=(d.frames||[]).filter(f=>f.k!=='tx').length,nt=(d.frames||[]).length-np;return `${d.scope==='spread'?'Double page':'Page'} · ${np} photo${np>1?'s':''}${nt?` · ${nt} texte${nt>1?'s':''}`:''} · ${fmt}`}
  const its=d.items||[];const np=its.filter(i=>i.k==='img').length,nt=its.filter(i=>i.k==='txt').length,nm=its.filter(i=>i.mod).length;
  return `${np} photo${np>1?'s':''} · ${nt} texte${nt>1?'s':''}${nm?` · ${nm} extra${nm>1?'s':''}`:''} · ${fmt}`}
const dayFr=s=>{try{return new Date(s).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})}catch(e){return ''}};

function card(e){const who=M().who?M().who(e.created_by):'';const arm=L.armed===e.id;
  return `<article class="lib-card panel" data-id="${esc(e.id)}"><div class="lib-th">${thumb(e)}</div>
    <input class="f lib-name" data-l="name" data-id="${esc(e.id)}" value="${esc(e.name||'')}" placeholder="Nom" aria-label="Nom" maxlength="80">
    <p class="small muted lib-meta">${esc(meta(e))}</p>
    <div class="lib-foot"><span class="small muted">${esc([who,dayFr(e.created_at)].filter(Boolean).join(' · '))}</span><button class="btn ghost sm danger ${arm?'armed':''}" data-l="del" data-id="${esc(e.id)}">${arm?'Confirmer':'Retirer'}</button></div></article>`}
function draw(){const el=L.root;if(!el||!document.body.contains(el))return;const a=document.activeElement;if(a&&a.classList&&a.classList.contains('lib-name')&&!L.force)return;L.force=false;
  if(!can()){el.innerHTML=`<div class="panel emptystate"><h2>Bibliothèques</h2><p class="muted">Cet espace est réservé aux administrateurs et aux personnes à qui un administrateur l'a ouvert.</p><a class="btn" href="#avancement">Retour au tableau de bord</a></div>`;return}
  const covers=list('cover'),lays=list('layout');const rows=L.tab==='cover'?covers:lays;
  const empty=L.tab==='cover'
    ?`<div class="panel emptystate"><h2>Aucune couverture pour l'instant</h2><p class="muted">Ouvrez un livre dans l'Atelier, allez sur la couverture, puis choisissez « Ajouter cette couverture à la bibliothèque » dans le panneau Pages. Elle pourra ensuite être posée sur un autre livre, qui garde son titre et ses photos.</p></div>`
    :`<div class="panel emptystate"><h2>Aucune mise en page pour l'instant</h2><p class="muted">Dans l'Atelier, composez une page ou une double page, puis choisissez « Ajouter à la bibliothèque » dans le panneau Pages. Elle pourra ensuite être posée sur n'importe quelle page de n'importe quel livre.</p></div>`;
  el.innerHTML=`<header class="lib-head"><div><div class="eyebrow">Bibliothèques</div><h1>Couvertures et mises en page</h1>
      <p class="small muted">Des modèles gardés une fois pour tous les livres. Réservé aux administrateurs et aux personnes à qui ils ont ouvert l'accès.</p></div>
      <div class="seg" role="group" aria-label="Bibliothèque affichée"><button data-l="tab" data-t="cover" aria-pressed="${L.tab==='cover'}">Couvertures · ${covers.length}</button><button data-l="tab" data-t="layout" aria-pressed="${L.tab==='layout'}">Mises en page · ${lays.length}</button></div></header>
    ${L.err?`<p class="err small" role="alert">Lecture impossible : ${esc(L.err)}</p>`:''}
    ${!L.loaded?'<p class="small muted">Chargement…</p>':rows.length?`<div class="lib-grid ${L.tab}">${rows.map(card).join('')}</div>`:empty}`}
function onClick(ev){const t=ev.target.closest('[data-l]');if(!t||t.tagName==='INPUT')return;const a=t.dataset.l;
  if(a==='tab'){L.tab=t.dataset.t;L.armed=null;L.force=true;draw()}
  else if(a==='del'){const id=t.dataset.id;if(L.armed!==id){L.armed=id;L.force=true;draw();setTimeout(()=>{if(L.armed===id){L.armed=null;L.force=true;draw()}},3500);return}L.armed=null;remove(id)}}
function onChange(ev){const t=ev.target;if(t&&t.dataset&&t.dataset.l==='name')rename(t.dataset.id,t.value)}
function onKey(ev){if(ev.key==='Enter'&&ev.target.classList&&ev.target.classList.contains('lib-name'))ev.target.blur()}
function mount(el){el.innerHTML='<div id="library" class="library"></div>';L.root=el.firstChild;L.force=true;
  L.root.addEventListener('click',onClick);L.root.addEventListener('change',onChange);L.root.addEventListener('keydown',onKey);draw();load(true)}
window.MBLib={can,load,list,add,rename,remove,thumb,meta,mount,onChange:f=>{L.subs.add(f);return ()=>L.subs.delete(f)},reset:()=>{L.rows=[];L.loaded=false;L.err=''}};
})();
