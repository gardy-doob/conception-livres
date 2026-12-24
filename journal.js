/* moodbook — Journal : l'année au fil de l'eau. Une entrée = un jour, un voyage ou une occasion, un lieu, une note, des photos.
   Pensé d'abord pour le téléphone ; les entrées pourront ensuite nourrir un livre. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const J={root:null,rows:[],photos:new Map(),inbox:[],invUrl:'',loaded:false,err:'',edit:null,trip:'',year:null,busy:'',armed:null,draft:null};
const M=()=>window.MB;const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayFr=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const monthFr=d=>{const s=new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1)};
const purl=p=>window.MBPhotos.url(M().url(),p);
async function load(){const sb=M().sb();J.err='';try{const a=await sb.from('journal').select('*').order('day',{ascending:false}).order('created_at',{ascending:false});if(a.error)throw a.error;J.rows=a.data||[];
    const p=await sb.from('photos').select('*').not('journal_id','is',null).order('created_at');if(p.error)throw p.error;J.photos=new Map();for(const r of p.data||[]){if(!J.photos.has(r.journal_id))J.photos.set(r.journal_id,[]);J.photos.get(r.journal_id).push(r)}
    const ib=await sb.from('photos').select('*').is('journal_id',null).is('book_id',null).eq('owner',M().user().id).order('created_at');J.inbox=ib.error?[]:(ib.data||[])}
  catch(e){J.err=e.message||String(e)}J.loaded=true;draw()}
const trips=()=>[...new Set(J.rows.map(r=>r.trip).filter(Boolean))];
const years=()=>[...new Set(J.rows.map(r=>+r.day.slice(0,4)))].sort((a,z)=>z-a);
function form(e){const id=e.id||'';return `<form class="jr-form panel" data-jform="${esc(id)}">
    <div class="jr-row"><label class="small">Jour<input class="f" type="date" name="day" value="${esc(e.day||today())}" required></label>
      <label class="small jr-grow">Voyage ou occasion<input class="f" name="trip" list="jr-trips" placeholder="New York, anniversaire de Timothée…" value="${esc(e.trip||'')}" autocomplete="off"></label></div>
    <label class="small">Lieu<input class="f" name="place" placeholder="Où étiez-vous ?" value="${esc(e.place||'')}" autocomplete="off"></label>
    <label class="small">Note, anecdote<textarea class="f" name="note" rows="4" placeholder="Ce qu'on a fait, ce qu'on a mangé, la phrase du jour…">${esc(e.note||'')}</textarea></label>
    ${id?photosHtml(id,true):''}
    <div class="jr-row"><label class="btn jr-pick">${id?'Ajouter des photos':'Photos'}<input type="file" name="files" accept="image/*" multiple hidden></label><span class="small muted jr-nfiles"></span><span class="jr-grow"></span>
      <button class="btn ghost" type="button" data-j="cancel">Annuler</button><button class="btn primary" type="submit">${id?'Enregistrer':'Ajouter au journal'}</button></div>
    ${J.busy?`<p class="small muted" role="status">${esc(J.busy)}</p>`:''}</form>`}
function photosHtml(id,edit){const ps=J.photos.get(id)||[];if(!ps.length)return '';return `<div class="jr-photos n${Math.min(ps.length,4)}">${ps.map(p=>`<figure><img src="${esc(purl(p.thumb))}" data-full="${esc(purl(p.path))}" alt="" loading="lazy">${edit?`<button type="button" class="x" data-j="ph-del" data-id="${esc(p.id)}" aria-label="Retirer la photo">×</button>`:''}</figure>`).join('')}</div>`}
function entry(r){if(J.edit===r.id)return form(r);return `<article class="jr-entry panel"><header><time datetime="${esc(r.day)}">${esc(dayFr(r.day))}</time>${r.trip?`<button class="jr-chip" data-j="trip" data-t="${esc(r.trip)}">${esc(r.trip)}</button>`:''}${r.place?`<span class="small muted">${esc(r.place)}</span>`:''}<span class="jr-grow"></span>
      <button class="btn ghost sm" data-j="edit" data-id="${esc(r.id)}">Modifier</button><button class="btn ghost sm danger ${J.armed===r.id?'armed':''}" data-j="del" data-id="${esc(r.id)}">${J.armed===r.id?'Confirmer':'Supprimer'}</button></header>
    ${r.note?`<p class="jr-note">${esc(r.note).replace(/\n/g,'<br>')}</p>`:''}${photosHtml(r.id,false)}</article>`}
function draw(){const el=J.root;if(!el)return;const keep=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.jr-form');if(keep&&!J.force)return;J.force=false;
  if(!M().sb()||!M().user()){el.innerHTML=`<div class="panel emptystate"><h2>Journal</h2><p class="muted">Connectez-vous pour tenir votre journal.</p></div>`;return}
  const ys=years();const y=J.year&&ys.includes(J.year)?J.year:null;const rows=J.rows.filter(r=>(!J.trip||r.trip===J.trip)&&(!y||+r.day.slice(0,4)===y));
  let last='';const list=rows.map(r=>{const m=r.day.slice(0,7);const h=m!==last?`<h3 class="jr-month">${esc(monthFr(r.day))}</h3>`:'';last=m;return h+entry(r)}).join('');
  const nph=[...J.photos.values()].reduce((n,a)=>n+a.length,0);
  el.innerHTML=`<header class="jr-head"><div><span class="eyebrow">Journal</span><h1>Mon année, mes voyages</h1><p class="muted small">${J.rows.length} entrée${J.rows.length>1?'s':''} · ${nph} photo${nph>1?'s':''}. Notez au fil de l'eau : les entrées pourront nourrir un livre.</p></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">${rows.length?'<button class="btn" data-j="book" title="Un chapitre par entrée affichée, avec ses photos et sa note">En faire un livre</button>':''}<button class="btn" data-j="invite" title="Un lien pour que quelqu\'un vous envoie ses photos, sans compte">Recevoir des photos</button>${J.edit==='new'?'':'<button class="btn primary jr-new" data-j="new">+ Nouvelle entrée</button>'}</div></header>
    ${J.invUrl?`<div class="panel jr-inv"><div class="qr">${M().qr(J.invUrl)}</div><div class="jr-grow" style="display:flex;flex-direction:column;gap:8px"><p class="small muted" style="margin:0">Lien de dépôt valable 48 heures. Faites scanner le code, ou envoyez le lien par message. Les photos arrivent ci-dessous.</p><input class="f" readonly value="${esc(J.invUrl)}" onfocus="this.select()"><div class="row" style="gap:8px"><button class="btn sm" data-j="copy">Copier le lien</button><button class="btn ghost sm" data-j="inv-x">Fermer</button></div></div></div>`:''}
    ${J.inbox.length?`<div class="panel jr-entry"><header><time>Photos reçues</time><span class="small muted">${J.inbox.length} photo${J.inbox.length>1?'s':''} en attente${(()=>{const by=[...new Set(J.inbox.map(p=>p.by_name).filter(Boolean))];return by.length?' · de '+esc(by.join(', ')):''})()}</span><span class="jr-grow"></span><button class="btn primary sm" data-j="inbox-entry">Créer une entrée avec ces photos</button></header><div class="jr-photos">${J.inbox.map(p=>`<figure><img src="${esc(purl(p.thumb))}" data-full="${esc(purl(p.path))}" alt="" loading="lazy"><button type="button" class="x" data-j="ph-del" data-id="${esc(p.id)}" aria-label="Supprimer la photo">×</button></figure>`).join('')}</div></div>`:''}
    <datalist id="jr-trips">${trips().map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
    ${J.err?`<p class="err">Le journal n'a pas pu être chargé : ${esc(J.err)}</p>`:''}
    ${J.edit==='new'?form(J.draft||{}):''}
    ${ys.length>1||trips().length?`<div class="jr-filters">${ys.length>1?`<button class="jr-chip ${!y?'on':''}" data-j="year" data-y="">Toutes les années</button>${ys.map(v=>`<button class="jr-chip ${y===v?'on':''}" data-j="year" data-y="${v}">${v}</button>`).join('')}`:''}${trips().map(t=>`<button class="jr-chip ${J.trip===t?'on':''}" data-j="trip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''}
    ${!J.loaded?'<p class="muted">Chargement…</p>':rows.length?list:`<div class="panel emptystate"><h2>${J.rows.length?'Aucune entrée pour ce filtre':'Votre journal est vide'}</h2><p class="muted">Une sortie, un voyage, une anecdote : ajoutez une entrée avec quelques photos, depuis votre téléphone ou d'ici.</p></div>`}
    <div id="jr-box" class="jr-box" hidden></div>`}
async function save(f){const id=f.dataset.jform;const v=n=>f.elements[n].value.trim();const files=[...f.elements.files.files];const sb=M().sb();const uid=M().user().id;
  const row={day:f.elements.day.value||today(),trip:v('trip'),place:v('place'),note:v('note'),updated_at:new Date().toISOString()};
  if(!id&&!row.note&&!row.place&&!row.trip&&!files.length){M().toast('Écrivez une note ou ajoutez une photo.');return}
  let jid=id;J.busy='Enregistrement…';J.force=true;draw();
  try{if(id){const r=await sb.from('journal').update(row).eq('id',id);if(r.error)throw r.error}else{jid='j'+window.MBPhotos.rid();const r=await sb.from('journal').insert(Object.assign({id:jid},row));if(r.error)throw r.error}
    let ko=0;for(let i=0;i<files.length;i++){J.busy=`Envoi de la photo ${i+1} sur ${files.length}…`;const st=J.root.querySelector('[role=status]');if(st)st.textContent=J.busy;try{await window.MBPhotos.upload(sb,uid,{journal_id:jid},files[i],M().name())}catch(e){ko++}}
    J.busy='';J.edit=null;J.draft=null;M().toast(ko?`Entrée enregistrée · ${ko} photo${ko>1?'s':''} non lue${ko>1?'s':''} par ce navigateur`:'Entrée enregistrée');J.force=true;await load()}
  catch(e){J.busy='';M().toast('Entrée non enregistrée : '+(e.message||e));J.force=true;draw()}}
function click(e){const t=e.target.closest('[data-j]');const img=e.target.closest('.jr-entry .jr-photos img');
  if(img&&!t){const b=document.getElementById('jr-box');b.innerHTML=`<img src="${esc(img.dataset.full)}" alt=""><button class="btn" data-j="box-x">Fermer</button>`;b.hidden=false;return}
  if(!t)return;const a=t.dataset.j;J.force=true;
  if(a==='invite'){(async()=>{const token=window.MBPhotos.rid()+window.MBPhotos.rid().slice(0,6);const r=await M().sb().from('invites').insert({token,book_id:null,label:'le journal de '+(M().name()||'votre proche'),expires_at:new Date(Date.now()+48*3600e3).toISOString()});if(r.error){M().toast('Lien non créé : '+r.error.message);return}J.invUrl=location.origin+location.pathname.replace(/[^/]*$/,'')+'depot.html#t='+token;J.force=true;draw()})();return}
  if(a==='copy'){navigator.clipboard.writeText(J.invUrl).then(()=>M().toast('Lien copié'),()=>M().toast('Sélectionnez le lien et copiez-le'));return}
  if(a==='inv-x'){J.invUrl='';draw();return}
  if(a==='inbox-entry'){(async()=>{const sb=M().sb();const ids=J.inbox.map(p=>p.id);if(!ids.length)return;const t=J.inbox.map(p=>p.taken_at).filter(Boolean).sort()[0];const jid='j'+window.MBPhotos.rid();
      const r=await sb.from('journal').insert({id:jid,day:t?t.slice(0,10):today(),note:'',trip:'',place:''});if(r.error){M().toast('Entrée non créée : '+r.error.message);return}
      const u=await sb.from('photos').update({journal_id:jid}).in('id',ids);if(u.error)M().toast('Photos non rattachées : '+u.error.message);J.edit=jid;J.force=true;await load()})();return}
  if(a==='book'){const ys=years();const y=J.year&&ys.includes(J.year)?J.year:null;const rows=J.rows.filter(r=>(!J.trip||r.trip===J.trip)&&(!y||+r.day.slice(0,4)===y)).sort((p,q)=>p.day<q.day?-1:p.day>q.day?1:0);if(!rows.length)return;
    const web=[];const chapters=rows.map(r=>({title:r.place||r.trip||dayFr(r.day),kicker:dayFr(r.day),text:r.note||'',photos:(J.photos.get(r.id)||[]).map(p=>{const q=Math.min(1,2000/Math.max(p.w||1,p.h||1));const w=Math.round((p.w||1500)*q),h=Math.round((p.h||1000)*q);web.push({id:p.id,u:purl(p.path),s:purl(p.thumb),w,h,n:p.name||''});return {p:'web:'+p.id,w,h}})}));
    const first=chapters.map(c=>c.photos[0]).find(Boolean)||null;const title=J.trip||('Journal '+(y||rows[rows.length-1].day.slice(0,4)));
    const id=M().makeBook({title,subtitle:rows.length>1?`${dayFr(rows[0].day)} – ${dayFr(rows[rows.length-1].day)}`:dayFr(rows[0].day),kind:'journal',cover:first,chapters,webPhotos:web});M().toast('Livre créé à partir du journal');M().open(id);return}
  if(a==='new'){J.edit='new';J.draft={};draw();const n=J.root.querySelector('.jr-form [name=note]');if(n)n.focus()}
  else if(a==='cancel'){J.edit=null;J.draft=null;draw()}
  else if(a==='edit'){J.edit=t.dataset.id;draw()}
  else if(a==='trip'){J.trip=J.trip===t.dataset.t?'':t.dataset.t;draw()}
  else if(a==='year'){J.year=+t.dataset.y||null;draw()}
  else if(a==='box-x'){document.getElementById('jr-box').hidden=true}
  else if(a==='del'){if(J.armed!==t.dataset.id){J.armed=t.dataset.id;draw();setTimeout(()=>{if(J.armed===t.dataset.id){J.armed=null;J.force=true;draw()}},3500);return}
    const id=t.dataset.id;J.armed=null;(async()=>{const sb=M().sb();for(const p of J.photos.get(id)||[])try{await window.MBPhotos.remove(sb,p)}catch(_){}const r=await sb.from('journal').delete().eq('id',id);if(r.error)M().toast('Suppression impossible : '+r.error.message);else M().toast('Entrée supprimée');J.force=true;load()})()}
  else if(a==='ph-del'){const id=t.dataset.id;const p=[...J.photos.values()].flat().concat(J.inbox).find(x=>x.id===id);if(p)(async()=>{try{await window.MBPhotos.remove(M().sb(),p);const arr=p.journal_id?J.photos.get(p.journal_id):J.inbox;arr.splice(arr.indexOf(p),1);t.closest('figure').remove()}catch(err){M().toast('Photo non retirée')}})()}}
function mount(el){el.innerHTML='<div id="journal" class="journal"></div>';J.root=el.firstChild;J.force=true;
  J.root.addEventListener('click',click);J.root.addEventListener('submit',e=>{const f=e.target.closest('.jr-form');if(f){e.preventDefault();save(f)}});
  J.root.addEventListener('change',e=>{if(e.target.name==='files'){const n=e.target.files.length;const s=e.target.closest('.jr-form').querySelector('.jr-nfiles');if(s)s.textContent=n?`${n} photo${n>1?'s':''} choisie${n>1?'s':''}`:''}});
  draw();if(M().sb()&&M().user()){load();try{if(J.ch)M().sb().removeChannel(J.ch);J.ch=M().sb().channel('journal-photos').on('postgres_changes',{event:'INSERT',schema:'public',table:'photos'},pl=>{if(pl.new&&!pl.new.book_id&&!pl.new.journal_id){if(pl.new.via!=='compte')M().toast(`${pl.new.by_name||'Quelqu\'un'} vient d'envoyer une photo`);load()}}).subscribe()}catch(e){}}}
window.Journal={mount,reload:()=>{J.force=true;load()}};
})();
