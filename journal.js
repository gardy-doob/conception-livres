/* moodbook — Journal : des carnets, des notes.
   Trois écrans, pensés d'abord pour le téléphone : les carnets (un nombre de notes par carnet), les notes d'un carnet (cartes, filtres),
   la note (titre, tâches à cocher, texte mis en forme, photos, liens vers des livres et des pages).
   Une note s'enregistre toute seule. Elle peut être liée à un ou plusieurs livres, et dans chacun à une ou plusieurs pages :
   l'Atelier montre alors les notes de la planche affichée et sait en poser le texte.
   Table journal : trip = carnet, title, content = texte mis en forme (balises filtrées), note = le même texte sans mise en forme,
   todos = [{t,done}], tags, fav, important, links = [{b:id du livre, t:titre, p:[pages] ; p vide = tout le livre ; 0 = couverture}]. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const M=()=>window.MB;const P=()=>window.MBPhotos;
const J={root:null,rows:[],photos:new Map(),inbox:[],loaded:false,loading:null,err:'',v:{name:'folders'},drawn:'',f:{imp:false,todo:false,fav:false,tag:''},sheet:null,invUrl:'',armed:null,timers:new Map(),subs:new Set(),range:null,bar:''};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayFr=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const dShort=d=>{const [y,m,x]=String(d||today()).split('-');return `${x}/${m}/${y}`};
const purl=p=>P().url(M().url(),p);
const byId=id=>J.rows.find(r=>r.id===id);
const ic=(d,f)=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={back:ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'),chev:ic('<path d="M9 6l6 6-6 6"/>'),cal:ic('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>'),plus:ic('<path d="M12 5v14M5 12h14"/>'),bolt:ic('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'),heart:ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  tag:ic('<path d="M4 6.5A1.5 1.5 0 0 1 5.5 5H14l6 7-6 7H5.5A1.5 1.5 0 0 1 4 17.5z"/>'),dots:ic('<circle cx="8" cy="8" r="1.6"/><circle cx="16" cy="8" r="1.6"/><circle cx="8" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/>'),filter:ic('<path d="M8 4v4M8 14v6M16 4v8M16 18v2"/><rect x="6" y="8" width="4" height="6" rx="2"/><rect x="14" y="12" width="4" height="6" rx="2"/>'),
  link:ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),x:ic('<path d="M6 6l12 12M18 6L6 18"/>'),check:ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),qr:ic('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"/>'),book:ic('<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>')};

/* ---------- texte : balises permises, version sans mise en forme ---------- */
const OKT={P:1,BR:1,B:1,STRONG:1,I:1,EM:1,U:1,A:1,H1:1,H2:1,H3:1,UL:1,OL:1,LI:1};
function clean(html){const t=document.createElement('template');t.innerHTML=String(html||'');
  const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3)continue;if(c.nodeType!==1){c.remove();continue}const tag=c.tagName;
      if(/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|TEMPLATE|LINK|META|IMG|VIDEO|AUDIO|FORM|INPUT|BUTTON)$/.test(tag)){c.remove();continue}walk(c);
      if(tag==='DIV'){const p=document.createElement('p');while(c.firstChild)p.appendChild(c.firstChild);c.replaceWith(p);continue}
      if(!OKT[tag]){while(c.firstChild)n.insertBefore(c.firstChild,c);c.remove();continue}
      const href=tag==='A'?c.getAttribute('href')||'':'';for(const a of [...c.attributes])c.removeAttribute(a.name);
      if(tag==='A'){if(!/^(https?:|mailto:)/i.test(href)){while(c.firstChild)n.insertBefore(c.firstChild,c);c.remove();continue}c.setAttribute('href',href);c.setAttribute('target','_blank');c.setAttribute('rel','noopener noreferrer')}}};
  walk(t.content);
  // le texte posé hors de tout paragraphe (première ligne tapée) est rangé dans un paragraphe
  let run=null;for(const c of [...t.content.childNodes]){if(c.nodeType===1&&/^(P|H1|H2|H3|UL|OL)$/.test(c.tagName)){run=null;continue}if(c.nodeType===3&&!c.textContent.trim()&&!run){c.remove();continue}if(!run){run=document.createElement('p');t.content.insertBefore(run,c)}run.appendChild(c)}
  return t.innerHTML.trim()}
function plain(html){const t=document.createElement('template');t.innerHTML=String(html||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|h1|h2|h3|li|div)>/gi,'\n');return (t.content.textContent||'').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
const pagesLabel=p=>{const a=[...new Set(p||[])].sort((x,y)=>x-y);if(!a.length)return 'tout le livre';const out=[];let i=0;while(i<a.length){let j=i;while(j+1<a.length&&a[j+1]===a[j]+1)j++;out.push(a[i]===0?'couverture':(j>i?`${a[i]}–${a[j]}`:`${a[i]}`));i=j+1}
  const nums=out.filter(x=>x!=='couverture');return (out.includes('couverture')?'couverture'+(nums.length?', ':''):'')+(nums.length?'p. '+nums.join(', '):'')};
const isEmpty=r=>!((r.title||'').trim()||(r.note||'').trim()||(r.place||'').trim()||(r.todos||[]).some(t=>(t.t||'').trim())||(r.tags||[]).length||(r.links||[]).length||(J.photos.get(r.id)||[]).length);
const norm=r=>{r.todos=Array.isArray(r.todos)?r.todos:[];r.tags=Array.isArray(r.tags)?r.tags:[];r.links=Array.isArray(r.links)?r.links:[];r.title=r.title||'';r.content=r.content||'';r.note=r.note||'';r.trip=r.trip||'';r.place=r.place||'';if(!r.content&&r.note)r.content=r.note.split(/\n+/).map(x=>`<p>${esc(x)}</p>`).join('');return r};

/* ---------- données ---------- */
const changed=()=>{for(const f of J.subs){try{f()}catch(e){}}};
async function load(force){if(!M()||!M().sb()||!M().user())return [];if(J.loading)return J.loading;if(J.loaded&&!force)return J.rows;
  J.loading=(async()=>{const sb=M().sb();J.err='';try{const a=await sb.from('journal').select('*').order('day',{ascending:false}).order('created_at',{ascending:false});if(a.error)throw a.error;
      const keep=J.rows.filter(r=>r._new||J.timers.has(r.id));const got=(a.data||[]).map(norm).filter(r=>!keep.some(k=>k.id===r.id));J.rows=keep.concat(got);
      const p=await sb.from('photos').select('*').not('journal_id','is',null).order('created_at');if(p.error)throw p.error;J.photos=new Map();for(const r of p.data||[]){if(!J.photos.has(r.journal_id))J.photos.set(r.journal_id,[]);J.photos.get(r.journal_id).push(r)}
      const ib=await sb.from('photos').select('*').is('journal_id',null).is('book_id',null).eq('owner',M().user().id).order('created_at');J.inbox=ib.error?[]:(ib.data||[])}
    catch(e){J.err=e.message||String(e)}J.loaded=true;J.loading=null;if(J.root&&document.body.contains(J.root)){const cur=J.v.name==='note'&&J.drawn==='note:'+J.v.id?byId(J.v.id):null;if(cur)drawPhotos(cur);else draw(true)}changed();return J.rows})();return J.loading}
const rowOut=r=>({id:r.id,day:r.day||today(),trip:r.trip||'',place:r.place||'',title:(r.title||'').slice(0,300),note:r.note||'',content:r.content||'',todos:r.todos||[],tags:r.tags||[],fav:!!r.fav,important:!!r.important,links:r.links||[],updated_at:new Date().toISOString()});
function setSaved(t){J.saved=t;const e=J.root&&J.root.querySelector('.jn-saved');if(e)e.textContent=t}
function touch(id){const r=byId(id);if(!r)return;clearTimeout(J.timers.get(id));setSaved('…');J.timers.set(id,setTimeout(()=>flush(id),800))}
async function flush(id){const r=byId(id);clearTimeout(J.timers.get(id));J.timers.delete(id);if(!r)return true;if(J.v.name==='note'&&J.v.id===id)collect(r);if(r._new&&isEmpty(r))return true;
  const out=rowOut(r);const q=await M().sb().from('journal').upsert(out);if(q.error){setSaved('Non enregistré');M().toast('Note non enregistrée : '+q.error.message);return false}r._new=false;r.updated_at=out.updated_at;setSaved('Enregistré');changed();return true}
const flushAll=()=>Promise.all([...J.timers.keys()].map(flush));
// Lit l'écran de la note dans l'enregistrement
function collect(r){const el=J.root&&J.root.querySelector('.jn-note[data-id="'+r.id+'"]');if(!el)return;const t=el.querySelector('.jn-title');if(t)r.title=t.value.replace(/\s*\n\s*/g,' ').trim();
  const b=el.querySelector('.jn-body');if(b){r.content=clean(b.innerHTML);r.note=plain(r.content)}
  el.querySelectorAll('.jn-todos textarea').forEach(a=>{const i=+a.dataset.i;if(r.todos[i])r.todos[i].t=a.value.replace(/\n/g,' ')})}
function newNote(folder){const id='j'+P().rid();const r=norm({id,_new:true,day:today(),trip:folder||'',title:'',content:'',note:'',place:'',todos:[],tags:[],fav:false,important:false,links:[]});J.rows.unshift(r);location.hash='#journal/n/'+id}
async function delNote(id){const sb=M().sb();const r=byId(id);clearTimeout(J.timers.get(id));J.timers.delete(id);for(const p of J.photos.get(id)||[])try{await P().remove(sb,p)}catch(_){}
  if(r&&!r._new){const q=await sb.from('journal').delete().eq('id',id);if(q.error){M().toast('Suppression impossible : '+q.error.message);return}}J.rows=J.rows.filter(x=>x.id!==id);J.photos.delete(id);M().toast('Note supprimée');changed();location.hash=r&&r.trip&&J.rows.some(x=>x.trip===r.trip&&!(x._new&&isEmpty(x)))?'#journal/c/'+encodeURIComponent(r.trip):'#journal'}
const folders=()=>{const m=new Map();for(const r of J.rows){if(r._new&&isEmpty(r))continue;const k=r.trip||'';const o=m.get(k)||{name:k,n:0,last:''};o.n++;if(r.day>o.last)o.last=r.day;m.set(k,o)}return [...m.values()].sort((a,z)=>(a.name===''?1:0)-(z.name===''?1:0)||(a.last<z.last?1:a.last>z.last?-1:0)||a.name.localeCompare(z.name))};
const hasTodo=r=>(r.todos||[]).some(t=>!t.done&&(t.t||'').trim());
const inView=()=>{const v=J.v;let rows=J.rows.filter(r=>!(r._new&&isEmpty(r)));if(v.name==='folder')rows=rows.filter(r=>(r.trip||'')===v.folder);
  if(J.f.imp)rows=rows.filter(r=>r.important);if(J.f.todo)rows=rows.filter(hasTodo);if(J.f.fav)rows=rows.filter(r=>r.fav);if(J.f.tag)rows=rows.filter(r=>r.tags.includes(J.f.tag));return rows};

/* ---------- liens vers les livres ---------- */
const linkOf=(r,b)=>(r.links||[]).find(l=>l.b===b);
function linked(bookId){return J.rows.filter(r=>linkOf(r,bookId)&&!(r._new&&isEmpty(r))).map(r=>({id:r.id,title:r.title||r.place||dayFr(r.day),text:[...(r.todos||[]).filter(t=>(t.t||'').trim()).map(t=>'– '+t.t),r.note||''].filter(Boolean).join('\n'),meta:dShort(r.day)+(r.trip?' · '+r.trip:''),pages:(linkOf(r,bookId).p||[]).slice()}))}
async function saveLinks(r){if(J.v.name==='note'&&J.v.id===r.id){drawLinks(r);touch(r.id);return}if(r._new)return;const q=await M().sb().from('journal').update({links:r.links,updated_at:new Date().toISOString()}).eq('id',r.id);if(q.error)M().toast('Lien non enregistré : '+q.error.message);changed()}
function setLink(r,bookId,pages){const bk=(M().books?M().books():[]).find(b=>b.id===bookId);r.links=(r.links||[]).filter(l=>l.b!==bookId);if(pages)r.links.push({b:bookId,t:bk?bk.title:'',p:[...new Set(pages)].sort((a,z)=>a-z)})}
// Depuis l'Atelier : lie ou délie la note de la planche affichée (la note reste liée au livre)
async function togglePages(noteId,bookId,pages){const r=byId(noteId);if(!r)return;const l=linkOf(r,bookId);const cur=l?(l.p||[]):[];const all=pages.every(p=>cur.includes(p));setLink(r,bookId,all?cur.filter(p=>!pages.includes(p)):cur.concat(pages));await saveLinks(r)}
// Une double page ajoutée ou retirée dans l'Atelier : les numéros de page des liens suivent
async function shift(bookId,info){if(!info||info.remote||!info.by)return;const last=info.from===0?0:info.from+1;
  for(const r of J.rows){const l=linkOf(r,bookId);if(!l||!(l.p||[]).length)continue;const np=l.p.filter(p=>!(info.by<0&&info.from!==0&&(p===info.from||p===info.from+1))).map(p=>p>last?p+info.by:p);if(JSON.stringify(np)!==JSON.stringify(l.p)){l.p=np;await saveLinks(r)}}}

/* ---------- écrans ---------- */
function parse(){const h=decodeURI(location.hash.slice(1));if(h.startsWith('journal/n/'))return {name:'note',id:h.slice(10)};if(h.startsWith('journal/c/')){let f=h.slice(10);try{f=decodeURIComponent(f)}catch(e){}return {name:'folder',folder:f==='-'?'':f}}if(h==='journal/tout')return {name:'all'};return {name:'folders'}}
const vkey=v=>v.name+':'+(v.id||v.folder||'');
function route(){if(!J.root||!document.body.contains(J.root))return;const v=parse();if(vkey(v)===vkey(J.v)&&J.drawn)return;const prev=J.v;if(prev.name==='note'){const r=byId(prev.id);flush(prev.id).then(()=>{if(r&&r._new&&isEmpty(r)){J.rows=J.rows.filter(x=>x!==r);if(J.v.name!=='note')draw(true)}})}
  J.v=v;J.sheet=null;J.armed=null;J.bar='';if(v.name!=='folder'&&v.name!=='all')J.f={imp:false,todo:false,fav:false,tag:''};draw(true);window.scrollTo(0,0)}
function draw(force){const el=J.root;if(!el)return;if(!M().sb()||!M().user()){el.innerHTML=`<div class="panel emptystate"><h2>Journal</h2><p class="muted">Connectez-vous pour tenir votre journal.</p></div>`;return}
  const v=J.v;if(v.name==='note'){if(!force&&J.drawn==='note:'+v.id)return;drawNote()}else if(v.name==='folders')drawFolders();else drawList();drawSheet()}
function drawFolders(){J.drawn='folders';const fs=folders();const total=J.rows.filter(r=>!(r._new&&isEmpty(r))).length;
  const card=(href,label,n,cls)=>`<a class="jn-folder ${cls||''}" href="${href}"><span class="jn-fl">${esc(label)}</span><span class="jn-fn">${n}</span><i class="jn-fc">${I.chev}</i></a>`;
  J.root.innerHTML=`<section class="jn jn-folders"><header class="jn-top"><h1 class="jn-h">Carnets</h1><span class="jn-top-a"><button class="jn-ico" data-j="invite" title="Recevoir des photos : un lien pour que quelqu'un vous envoie les siennes, sans compte" aria-label="Recevoir des photos">${I.qr}</button><a class="jn-ico" href="#journal/tout" title="Toutes les notes, par date" aria-label="Toutes les notes, par date">${I.cal}</a></span></header>
    ${J.err?`<p class="err small" role="alert">Le journal n'a pas pu être chargé : ${esc(J.err)}</p>`:''}
    ${J.invUrl?`<div class="jn-inv"><div class="qr">${M().qr(J.invUrl)}</div><div class="jn-grow"><p class="small muted">Lien de dépôt valable 48 heures. Faites scanner le code ou envoyez le lien. Les photos arrivent ici.</p><input class="f" readonly value="${esc(J.invUrl)}" onfocus="this.select()"><div class="jn-row"><button class="btn sm" data-j="copy">Copier le lien</button><button class="btn ghost sm" data-j="inv-x">Fermer</button></div></div></div>`:''}
    ${J.inbox.length?`<div class="jn-inbox"><div><b>${J.inbox.length} photo${J.inbox.length>1?'s':''} reçue${J.inbox.length>1?'s':''}</b>${(()=>{const by=[...new Set(J.inbox.map(p=>p.by_name).filter(Boolean))];return by.length?`<span class="small muted"> · de ${esc(by.join(', '))}</span>`:''})()}</div><div class="jn-thumbs">${J.inbox.slice(0,8).map(p=>`<img src="${esc(purl(p.thumb))}" alt="" loading="lazy">`).join('')}</div><button class="btn primary sm" data-j="inbox-note">Créer une note avec ces photos</button></div>`:''}
    ${!J.loaded?'<p class="muted">Chargement…</p>':`<div class="jn-fgrid">${total?card('#journal/tout','Toutes les notes',total,'all'):''}${fs.map(f=>card('#journal/c/'+(f.name?encodeURIComponent(f.name):'-'),f.name||'Sans carnet',f.n)).join('')}
      <button class="jn-folder new" data-j="new-folder"><span class="jn-fl">Nouveau carnet</span><span class="jn-fn">${I.plus}</span></button></div>
      ${total?'':`<p class="jn-empty">Un carnet par voyage, par année ou par envie. Appuyez sur « + » pour écrire votre première note : une anecdote, une liste, quelques photos.</p>`}`}
    <button class="jn-fab" data-j="new" aria-label="Nouvelle note" title="Nouvelle note">${I.plus}</button></section>`}
function cardHtml(r,showFolder){const ph=(J.photos.get(r.id)||[])[0];const nt=(r.todos||[]).filter(t=>(t.t||'').trim());const left=nt.filter(t=>!t.done).length;const lk=(r.links||[]).map(l=>l.t||'livre');
  return `<a class="jn-card ${r.important?'inv':''}" href="#journal/n/${esc(r.id)}"><b class="jn-ct">${esc(r.title||r.place||dayFr(r.day))}${r.fav?`<i class="jn-cf" aria-label="Favori">${ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',1)}</i>`:''}</b>
    ${ph?`<img class="jn-cp" src="${esc(purl(ph.thumb))}" alt="" loading="lazy">`:''}
    ${nt.length?`<span class="jn-cd">${left?`${left} à faire`:'tout est fait'}</span>`:''}${r.note?`<span class="jn-cx">${esc(r.note.slice(0,420))}</span>`:''}
    <span class="jn-cm">${esc(dShort(r.day))}${showFolder&&r.trip?' · '+esc(r.trip):''}${lk.length?' · '+esc(lk.join(', ')):''}</span></a>`}
function drawList(){const v=J.v;J.drawn=vkey(v);const all=v.name==='all';const rows=inView();const base=J.rows.filter(r=>!(r._new&&isEmpty(r))&&(all||(r.trip||'')===v.folder));const tags=[...new Set(base.flatMap(r=>r.tags))].sort((a,z)=>a.localeCompare(z));const any=J.f.imp||J.f.todo||J.f.fav||J.f.tag;
  const chip=(k,l,on)=>`<button class="jn-chip" data-j="filt" data-k="${k}" aria-pressed="${!!on}">${esc(l)}</button>`;
  J.root.innerHTML=`<section class="jn jn-list"><header class="jn-top"><a class="jn-ico" href="#journal" aria-label="Retour aux carnets">${I.back}</a><span class="jn-top-a">${all?'':`<button class="jn-ico" data-j="fmenu" aria-label="Carnet : renommer, en faire un livre" title="Renommer, en faire un livre">${I.dots}</button>`}</span></header>
    <h1 class="jn-h soft">${esc(all?'Toutes les notes':(v.folder||'Sans carnet'))}</h1>
    <div class="jn-chips" role="group" aria-label="Filtres"><button class="jn-chip ic" data-j="filt" data-k="none" aria-pressed="false" title="Retirer les filtres" ${any?'':'disabled'}>${I.filter}<span>Filtres</span></button>${chip('imp','Important',J.f.imp)}${chip('todo','À faire',J.f.todo)}${chip('fav','Favoris',J.f.fav)}${tags.map(t=>`<button class="jn-chip" data-j="filt" data-k="tag" data-t="${esc(t)}" aria-pressed="${J.f.tag===t}">#${esc(t)}</button>`).join('')}</div>
    ${!J.loaded?'<p class="muted">Chargement…</p>':rows.length?`<div class="jn-masonry">${rows.map(r=>cardHtml(r,all)).join('')}</div>`:`<p class="jn-empty">${base.length?'Aucune note pour ce filtre.':'Ce carnet est vide. Appuyez sur « + » pour y écrire.'}</p>`}
    <button class="jn-fab" data-j="new" aria-label="Nouvelle note" title="Nouvelle note">${I.plus}</button></section>`}
const todoRow=(t,i)=>`<li class="${t.done?'done':''}"><button class="jn-box" data-j="todo-x" data-i="${i}" aria-pressed="${!!t.done}" aria-label="${t.done?'Fait':'À faire'}">${t.done?I.check:''}</button><textarea rows="1" data-i="${i}" placeholder="À faire…" aria-label="Tâche">${esc(t.t||'')}</textarea><button class="jn-tx" data-j="todo-del" data-i="${i}" aria-label="Retirer la tâche">${I.x}</button></li>`;
function drawNote(){const r=byId(J.v.id);if(!r){J.drawn='';J.root.innerHTML=J.loaded?`<section class="jn"><header class="jn-top"><a class="jn-ico" href="#journal">${I.back}</a></header><p class="jn-empty">Cette note n'existe plus.</p></section>`:'<p class="muted">Chargement…</p>';return}
  J.drawn='note:'+r.id;const back=r.trip?'#journal/c/'+encodeURIComponent(r.trip):'#journal';
  J.root.innerHTML=`<section class="jn jn-note" data-id="${esc(r.id)}"><header class="jn-top"><a class="jn-ico" href="${back}" aria-label="Retour">${I.back}</a><span class="jn-saved small muted" role="status">${esc(J.saved==='…'?'':J.saved||'')}</span>
      <span class="jn-top-a"><button class="jn-ico" data-j="links" aria-label="Lier à un livre ou à des pages" title="Lier à un livre ou à des pages">${I.tag}</button><button class="jn-ico" data-j="more" aria-label="Déplacer, supprimer" title="Déplacer, supprimer">${I.dots}</button></span></header>
    <div class="jn-meta"></div>
    <textarea class="jn-title" rows="1" placeholder="Titre" aria-label="Titre" maxlength="300">${esc(r.title)}</textarea>
    <div class="jn-tags"></div>
    <ul class="jn-todos"></ul>
    <div class="jn-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texte de la note" data-ph="Écrivez ici : ce qu'on a fait, la phrase du jour, une anecdote…">${clean(r.content)}</div>
    <div class="jn-photos"></div>
    <div class="jn-links"></div>
    <div class="jn-bar"></div><input class="jn-file" type="file" accept="image/*" multiple hidden><input class="jn-date" type="date" value="${esc(r.day)}" tabindex="-1" aria-hidden="true">
    <div id="jn-box" class="jr-box" hidden></div></section>`;
  drawMeta(r);drawTags(r);drawTodos(r);drawPhotos(r);drawLinks(r);drawBar(r);grow();try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}
  if(r._new&&isEmpty(r))setTimeout(()=>{const t=J.root.querySelector('.jn-title');if(t)t.focus()},30)}
const $=s=>J.root&&J.root.querySelector(s);
function drawMeta(r){const e=$('.jn-meta');if(e)e.innerHTML=`<button data-j="folder" title="Changer de carnet">${esc(r.trip||'Sans carnet')}</button><i>·</i><button data-j="date" title="Changer la date">${esc(dShort(r.day))}</button>${r.place?`<i>·</i><button data-j="place" title="Changer le lieu">${esc(r.place)}</button>`:''}`}
function drawTags(r){const e=$('.jn-tags');if(e)e.innerHTML=r.tags.map((t,i)=>`<button class="jn-chip sm" data-j="tag-del" data-i="${i}" title="Retirer l'étiquette">#${esc(t)}</button>`).join('')}
function drawTodos(r,focus){const e=$('.jn-todos');if(!e)return;e.innerHTML=r.todos.map(todoRow).join('');grow();if(focus!=null){const a=e.querySelector(`textarea[data-i="${focus}"]`);if(a){a.focus();a.setSelectionRange(a.value.length,a.value.length)}}}
function drawPhotos(r){const e=$('.jn-photos');if(!e)return;const ps=J.photos.get(r.id)||[];e.className='jn-photos n'+Math.min(ps.length,4);e.innerHTML=ps.map(p=>`<figure><img src="${esc(purl(p.thumb))}" data-full="${esc(purl(p.path))}" alt="" loading="lazy"><button type="button" class="x" data-j="ph-del" data-id="${esc(p.id)}" aria-label="Supprimer la photo">×</button></figure>`).join('')+(J.busy?`<p class="small muted" role="status">${esc(J.busy)}</p>`:'')}
function drawLinks(r){const e=$('.jn-links');if(!e)return;e.innerHTML=(r.links||[]).length?`<span class="jn-lt">Dans les livres</span>${r.links.map(l=>`<a class="jn-lk" href="#livre-${esc(l.b)}" data-j="open-book" data-b="${esc(l.b)}" data-p="${esc(String((l.p||[])[0]??''))}" title="Ouvrir le livre${(l.p||[]).length?' à cette page':''}">${I.book}<b>${esc(l.t||'Livre')}</b><span>${esc(pagesLabel(l.p))}</span></a>`).join('')}`:''}
function drawBar(r){const e=$('.jn-bar');if(!e)return;const b=J.bar;
  if(b==='fmt')e.innerHTML=`<div class="jn-fmt" role="toolbar" aria-label="Mise en forme">${[['b','<b>B</b>','Gras'],['i','<i>I</i>','Italique'],['u','<u>U</u>','Souligné'],['a',I.link,'Lien'],['#','#','Étiquette']].map(([c,l,t])=>`<button data-f="${c}" title="${t}" aria-label="${t}">${l}</button>`).join('')}<i class="sep"></i>${[1,2,3].map(n=>`<button data-f="h${n}" title="Titre ${n}" aria-label="Titre ${n}"><span>H<sub>${n}</sub></span></button>`).join('')}</div>`;
  else if(b==='url'||b==='tag')e.innerHTML=`<form class="jn-fmt in" data-bar="${b}" novalidate><input class="jn-in" ${b==='url'?'type="text" inputmode="url" autocapitalize="off" placeholder="https://…" aria-label="Adresse du lien"':'type="text" placeholder="étiquette" aria-label="Étiquette" maxlength="30"'}><button type="submit" aria-label="Valider">${I.check}</button><button type="button" data-j="bar-x" aria-label="Annuler">${I.x}</button></form>`;
  else e.innerHTML=`<div class="jn-pill" role="toolbar" aria-label="Note"><button data-j="date" title="Date" aria-label="Date">${I.cal}</button><button data-j="add" title="Ajouter : tâche, photos, lieu, lien vers un livre" aria-label="Ajouter">${I.plus}</button><button data-j="imp" aria-pressed="${!!r.important}" title="Important" aria-label="Important">${r.important?ic('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',1):I.bolt}</button><button data-j="fav" aria-pressed="${!!r.fav}" title="Favori" aria-label="Favori">${r.fav?ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',1):I.heart}</button></div>`;
  if(b==='url'||b==='tag'){const i=e.querySelector('.jn-in');if(i)i.focus()}}
function grow(){if(!J.root)return;J.root.querySelectorAll('.jn-title,.jn-todos textarea').forEach(a=>{a.style.height='auto';a.style.height=a.scrollHeight+'px'})}

/* ---------- feuilles (menus, choix du carnet, liens) ---------- */
function openSheet(s){J.sheet=s;drawSheet()}
function drawSheet(){let h=J.root.querySelector('.jn-sheet-host');if(!J.sheet){if(h)h.remove();return}const fresh=!h;if(!h){h=document.createElement('div');h.className='jn-sheet-host';J.root.appendChild(h)}h.classList.toggle('new',fresh);const s=J.sheet;const r=J.v.name==='note'?byId(J.v.id):null;let body='';
  const opt=(a,l,extra)=>`<button class="jn-opt ${extra||''}" data-j="${a}">${l}</button>`;
  if(s.kind==='add')body=`<h2>Ajouter</h2>${opt('todo-add','Une tâche à cocher')}${opt('ph-add','Des photos')}${opt('place','Le lieu')}${opt('tag-add','Une étiquette')}${opt('links','Un lien vers un livre ou des pages')}`;
  else if(s.kind==='more')body=`<h2>Note</h2>${opt('folder','Déplacer dans un autre carnet')}${opt('del',J.armed==='del'?'Confirmer la suppression':'Supprimer la note','danger')}`;
  else if(s.kind==='fmenu')body=`<h2>${esc(J.v.folder||'Sans carnet')}</h2>${J.v.folder?opt('rename','Renommer le carnet'):''}${opt('book','En faire un livre : un chapitre par note')}`;
  else if(s.kind==='folder'){const fs=folders().filter(f=>f.name);body=`<h2>Carnet</h2><div class="jn-olist">${fs.map(f=>`<button class="jn-opt" data-j="folder-set" data-n="${esc(f.name)}" aria-pressed="${r&&r.trip===f.name}">${esc(f.name)}<span>${f.n}</span></button>`).join('')}<button class="jn-opt" data-j="folder-set" data-n="" aria-pressed="${r&&!r.trip}">Sans carnet</button></div><form class="jn-form" data-form="folder"><input class="f" name="v" placeholder="Nouveau carnet" maxlength="60" autocomplete="off"><button class="btn primary" type="submit">Créer</button></form>`}
  else if(s.kind==='input')body=`<h2>${esc(s.title)}</h2><form class="jn-form" data-form="${esc(s.form)}"><input class="f" name="v" value="${esc(s.value||'')}" placeholder="${esc(s.ph||'')}" maxlength="${s.max||60}" autocomplete="off"><button class="btn primary" type="submit">${esc(s.ok||'Valider')}</button></form>`;
  else if(s.kind==='links'&&r){const bs=M().books?M().books():[];body=`<h2>Livres et pages</h2><p class="small muted">Liez cette note à un ou plusieurs livres, et dans chacun à une ou plusieurs pages. Dans l'Atelier, l'onglet Journal montre les notes de la planche affichée.</p>
      ${bs.length?`<div class="jn-olist">${bs.map(b=>{const l=linkOf(r,b.id);return `<div class="jn-bk ${l?'on':''}"><button class="jn-box" data-j="lk-toggle" data-b="${esc(b.id)}" aria-pressed="${!!l}" aria-label="${l?'Délier':'Lier'} ${esc(b.title)}">${l?I.check:''}</button><div class="jn-grow"><b>${esc(b.title)}</b><span class="small muted">${l?esc(pagesLabel(l.p)):`${b.pages} pages`}</span></div>${l?`<button class="btn sm" data-j="lk-pages" data-b="${esc(b.id)}">Choisir des pages</button>`:''}</div>`}).join('')}</div>`:'<p class="jn-empty">Aucun livre pour l\'instant.</p>'}<div class="jn-row end"><button class="btn primary" data-j="sheet-x">Terminé</button></div>`}
  else if(s.kind==='pages'&&r){const bk=(M().books?M().books():[]).find(b=>b.id===s.b);const sp=M().spreads?M().spreads(s.b):[];const sel=new Set(s.sel);
    body=`<h2>${esc(bk?bk.title:'Livre')}</h2><p class="small muted">Cochez les planches concernées. Sans aucune coche, la note est liée à tout le livre.</p><div class="jn-olist pages">${sp.map(x=>{const on=x.pages.every(p=>sel.has(p));return `<button class="jn-opt" data-j="pg-toggle" data-k="${x.k}" aria-pressed="${on}"><i class="jn-box sm" aria-hidden="true">${on?I.check:''}</i>${esc(x.label)}</button>`}).join('')}</div><div class="jn-row end"><button class="btn ghost" data-j="pg-none">Tout le livre</button><button class="btn primary" data-j="pg-ok">Valider</button></div>`}
  h.innerHTML=`<div class="jn-back" data-j="sheet-x"></div><div class="jn-sheet" role="dialog" aria-modal="true">${body}</div>`;const i=h.querySelector('.jn-form input');if(i)setTimeout(()=>i.focus(),30)}

/* ---------- gestes ---------- */
function fmt(c){const b=$('.jn-body');if(!b)return;if(c==='a'||c==='#'){const s=window.getSelection();J.range=s&&s.rangeCount&&b.contains(s.anchorNode)?s.getRangeAt(0).cloneRange():null;J.bar=c==='a'?'url':'tag';drawBar(byId(J.v.id));return}
  b.focus();if(c==='b')document.execCommand('bold');else if(c==='i')document.execCommand('italic');else if(c==='u')document.execCommand('underline');
  else if(/^h[123]$/.test(c)){const cur=String(document.queryCommandValue('formatBlock')||'').toLowerCase().replace(/[<>]/g,'');document.execCommand('formatBlock',false,cur===c?'p':c)}touch(J.v.id)}
function barSubmit(kind,val){const r=byId(J.v.id);if(!r)return;val=String(val||'').trim();
  if(kind==='tag'){const t=val.replace(/^#+/,'').replace(/\s+/g,'-').slice(0,30);if(t&&!r.tags.includes(t)){r.tags.push(t);drawTags(r);touch(r.id)}}
  else if(kind==='url'&&val){const url=/^(https?:|mailto:)/i.test(val)?val:'https://'+val;const b=$('.jn-body');b.focus();const s=window.getSelection();if(J.range){s.removeAllRanges();s.addRange(J.range)}
    if(s.isCollapsed)document.execCommand('insertHTML',false,`<a href="${esc(url)}">${esc(url)}</a>`);else document.execCommand('createLink',false,url);touch(r.id)}
  J.range=null;J.bar=document.activeElement&&document.activeElement.classList.contains('jn-body')?'fmt':'';drawBar(r)}
async function addPhotos(files){const r=byId(J.v.id);if(!r||!files.length)return;collect(r);if(r._new){const out=rowOut(r);const q=await M().sb().from('journal').upsert(out);if(q.error){M().toast('Note non enregistrée : '+q.error.message);return}r._new=false}
  let ko=0;for(let i=0;i<files.length;i++){J.busy=`Envoi de la photo ${i+1} sur ${files.length}…`;drawPhotos(r);try{const p=await P().upload(M().sb(),M().user().id,{journal_id:r.id},files[i],M().name());if(p&&p.id){if(!J.photos.has(r.id))J.photos.set(r.id,[]);J.photos.get(r.id).push(p)}}catch(e){ko++}}
  J.busy='';const sb=M().sb();const p=await sb.from('photos').select('*').eq('journal_id',r.id).order('created_at');if(!p.error)J.photos.set(r.id,p.data||[]);if(J.v.name==='note'&&J.v.id===r.id)drawPhotos(r);if(ko)M().toast(`${ko} photo${ko>1?'s':''} non lue${ko>1?'s':''} par ce navigateur`);changed()}
function makeBook(){const v=J.v;const rows=J.rows.filter(r=>!(r._new&&isEmpty(r))&&(v.name==='all'||(r.trip||'')===v.folder)).sort((p,q)=>p.day<q.day?-1:p.day>q.day?1:0);if(!rows.length){M().toast('Ce carnet est vide');return}
  const web=[];const chapters=rows.map(r=>({title:r.title||r.place||r.trip||dayFr(r.day),kicker:dayFr(r.day),text:r.note||'',photos:(J.photos.get(r.id)||[]).map(p=>{const q=Math.min(1,2000/Math.max(p.w||1,p.h||1));const w=Math.round((p.w||1500)*q),h=Math.round((p.h||1000)*q);web.push({id:p.id,u:purl(p.path),s:purl(p.thumb),w,h,n:p.name||''});return {p:'web:'+p.id,w,h}})}));
  const first=chapters.map(c=>c.photos[0]).find(Boolean)||null;const title=v.folder||('Journal '+rows[rows.length-1].day.slice(0,4));
  const id=M().makeBook({title,subtitle:rows.length>1?`${dayFr(rows[0].day)} – ${dayFr(rows[rows.length-1].day)}`:dayFr(rows[0].day),kind:'journal',cover:first,chapters,webPhotos:web});M().toast('Livre créé à partir du carnet');M().open(id)}
function click(e){const fb=e.target.closest('[data-f]');if(fb){e.preventDefault();fmt(fb.dataset.f);return}
  const img=e.target.closest('.jn-photos img');const t=e.target.closest('[data-j]');
  if(img&&!t){const b=document.getElementById('jn-box');if(b){b.innerHTML=`<img src="${esc(img.dataset.full)}" alt=""><button class="btn" data-j="box-x">Fermer</button>`;b.hidden=false}return}
  if(!t)return;const a=t.dataset.j;const r=J.v.name==='note'?byId(J.v.id):null;
  switch(a){
    case 'new':newNote(J.v.name==='folder'?J.v.folder:'');break;
    case 'new-folder':openSheet({kind:'input',form:'new-folder',title:'Nouveau carnet',ph:'New York, Année 2026, Anecdotes…',ok:'Créer'});break;
    case 'invite':(async()=>{const token=P().rid()+P().rid().slice(0,6);const q=await M().sb().from('invites').insert({token,book_id:null,label:'le journal de '+(M().name()||'votre proche'),expires_at:new Date(Date.now()+48*3600e3).toISOString()});if(q.error){M().toast('Lien non créé : '+q.error.message);return}J.invUrl=location.origin+location.pathname.replace(/[^/]*$/,'')+'depot.html#t='+token;if(J.v.name==='folders')drawFolders()})();break;
    case 'copy':navigator.clipboard.writeText(J.invUrl).then(()=>M().toast('Lien copié'),()=>M().toast('Sélectionnez le lien et copiez-le'));break;
    case 'inv-x':J.invUrl='';drawFolders();break;
    case 'inbox-note':(async()=>{const sb=M().sb();const ids=J.inbox.map(p=>p.id);if(!ids.length)return;const d=J.inbox.map(p=>p.taken_at).filter(Boolean).sort()[0];const id='j'+P().rid();const row=norm({id,day:d?d.slice(0,10):today(),trip:'',title:'',content:'',note:'',place:''});
        const q=await sb.from('journal').upsert(rowOut(row));if(q.error){M().toast('Note non créée : '+q.error.message);return}const u=await sb.from('photos').update({journal_id:id}).in('id',ids);if(u.error)M().toast('Photos non rattachées : '+u.error.message);await load(true);location.hash='#journal/n/'+id})();break;
    case 'filt':{const k=t.dataset.k;if(k==='none')J.f={imp:false,todo:false,fav:false,tag:''};else if(k==='tag')J.f.tag=J.f.tag===t.dataset.t?'':t.dataset.t;else J.f[k]=!J.f[k];drawList();break}
    case 'fmenu':openSheet({kind:'fmenu'});break;
    case 'rename':openSheet({kind:'input',form:'rename',title:'Renommer le carnet',value:J.v.folder,ok:'Renommer'});break;
    case 'book':J.sheet=null;drawSheet();makeBook();break;
    case 'sheet-x':J.sheet=null;J.armed=null;drawSheet();break;
    case 'box-x':document.getElementById('jn-box').hidden=true;break;
    case 'bar-x':J.bar='';J.range=null;if(r)drawBar(r);break;
    case 'date':{const i=$('.jn-date');if(i){try{i.showPicker()}catch(_){i.focus();i.click()}}break}
    case 'add':openSheet({kind:'add'});break;
    case 'more':J.armed=null;openSheet({kind:'more'});break;
    case 'imp':if(r){r.important=!r.important;drawBar(r);touch(r.id)}break;
    case 'fav':if(r){r.fav=!r.fav;drawBar(r);touch(r.id)}break;
    case 'folder':openSheet({kind:'folder'});break;
    case 'folder-set':if(r){collect(r);r.trip=t.dataset.n;J.sheet=null;drawSheet();drawMeta(r);const bk=$('.jn-top a.jn-ico');if(bk)bk.setAttribute('href',r.trip?'#journal/c/'+encodeURIComponent(r.trip):'#journal');touch(r.id)}break;
    case 'place':openSheet({kind:'input',form:'place',title:'Lieu',value:r?r.place:'',ph:'Où étiez-vous ?',max:80});break;
    case 'tag-add':J.sheet=null;drawSheet();J.bar='tag';if(r)drawBar(r);break;
    case 'tag-del':if(r){r.tags.splice(+t.dataset.i,1);drawTags(r);touch(r.id)}break;
    case 'todo-add':if(r){collect(r);J.sheet=null;drawSheet();r.todos.push({t:'',done:false});drawTodos(r,r.todos.length-1)}break;
    case 'todo-x':if(r){collect(r);const o=r.todos[+t.dataset.i];if(o){o.done=!o.done;drawTodos(r);touch(r.id)}}break;
    case 'todo-del':if(r){collect(r);r.todos.splice(+t.dataset.i,1);drawTodos(r);touch(r.id)}break;
    case 'ph-add':J.sheet=null;drawSheet();{const f=$('.jn-file');if(f)f.click()}break;
    case 'ph-del':{const id=t.dataset.id;const p=[...J.photos.values()].flat().find(x=>x.id===id);if(p)(async()=>{try{await P().remove(M().sb(),p);const arr=J.photos.get(p.journal_id)||[];arr.splice(arr.indexOf(p),1);if(r)drawPhotos(r)}catch(err){M().toast('Photo non retirée')}})();break}
    case 'del':if(r){if(J.armed!=='del'){J.armed='del';drawSheet();break}J.armed=null;J.sheet=null;delNote(r.id)}break;
    case 'links':openSheet({kind:'links'});break;
    case 'lk-toggle':if(r){setLink(r,t.dataset.b,linkOf(r,t.dataset.b)?null:[]);drawSheet();saveLinks(r)}break;
    case 'lk-pages':if(r){const l=linkOf(r,t.dataset.b);openSheet({kind:'pages',b:t.dataset.b,sel:l?(l.p||[]).slice():[]})}break;
    case 'pg-toggle':{const s=J.sheet;const x=(M().spreads(s.b)||[]).find(q=>String(q.k)===t.dataset.k);if(!x)break;const on=x.pages.every(p=>s.sel.includes(p));s.sel=on?s.sel.filter(p=>!x.pages.includes(p)):s.sel.concat(x.pages);const top=J.root.querySelector('.jn-olist.pages').scrollTop;drawSheet();J.root.querySelector('.jn-olist.pages').scrollTop=top;break}
    case 'pg-none':if(r){setLink(r,J.sheet.b,[]);saveLinks(r);openSheet({kind:'links'})}break;
    case 'pg-ok':if(r){setLink(r,J.sheet.b,J.sheet.sel);saveLinks(r);openSheet({kind:'links'})}break;
    case 'open-book':{e.preventDefault();const b=t.dataset.b;const p=t.dataset.p;flush(J.v.id).then(()=>M().open(b,p===''?null:+p));break}
  }}
function submit(e){const f=e.target.closest('form');if(!f)return;e.preventDefault();if(f.dataset.bar){barSubmit(f.dataset.bar,f.querySelector('input').value);return}
  const v=(f.elements.v.value||'').trim();const r=J.v.name==='note'?byId(J.v.id):null;const k=f.dataset.form;J.sheet=null;drawSheet();
  if(k==='new-folder'){if(v)newNote(v)}
  else if(k==='folder'){if(v&&r){collect(r);r.trip=v;drawMeta(r);touch(r.id)}}
  else if(k==='place'){if(r){r.place=v;drawMeta(r);touch(r.id)}}
  else if(k==='rename'){const old=J.v.folder;if(v&&v!==old)(async()=>{await flushAll();const q=await M().sb().from('journal').update({trip:v}).eq('trip',old);if(q.error){M().toast('Carnet non renommé : '+q.error.message);return}for(const x of J.rows)if(x.trip===old)x.trip=v;changed();location.hash='#journal/c/'+encodeURIComponent(v)})()}}
function input(e){const t=e.target;if(!t||!t.closest)return;if(t.classList.contains('jn-title')||t.closest('.jn-todos')){grow();touch(J.v.id)}else if(t.classList.contains('jn-body'))touch(J.v.id)}
function change(e){const t=e.target;const r=J.v.name==='note'?byId(J.v.id):null;if(!r)return;if(t.classList.contains('jn-date')&&t.value){r.day=t.value;drawMeta(r);touch(r.id)}else if(t.classList.contains('jn-file')){const fs=[...t.files];t.value='';addPhotos(fs)}}
function keydown(e){const t=e.target;if(e.key==='Escape'&&J.sheet){J.sheet=null;J.armed=null;drawSheet();return}
  if(t.classList&&t.classList.contains('jn-title')&&e.key==='Enter'){e.preventDefault();const b=$('.jn-body');if(b)b.focus();return}
  const li=t.closest&&t.closest('.jn-todos');if(li&&t.tagName==='TEXTAREA'){const r=byId(J.v.id);const i=+t.dataset.i;if(e.key==='Enter'){e.preventDefault();collect(r);r.todos.splice(i+1,0,{t:'',done:false});drawTodos(r,i+1);touch(r.id)}else if(e.key==='Backspace'&&!t.value){e.preventDefault();collect(r);r.todos.splice(i,1);drawTodos(r,Math.max(0,i-1));touch(r.id)}}}
function paste(e){if(!e.target.closest||!e.target.closest('.jn-body'))return;e.preventDefault();const s=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,s)}
function focusIn(e){if(e.target.classList&&e.target.classList.contains('jn-body')&&J.bar!=='fmt'&&J.bar!=='url'&&J.bar!=='tag'){J.bar='fmt';drawBar(byId(J.v.id))}}
function focusOut(e){if(!(e.target.classList&&e.target.classList.contains('jn-body')))return;setTimeout(()=>{if(J.v.name!=='note'||J.bar!=='fmt')return;const a=document.activeElement;if(a&&a.classList&&a.classList.contains('jn-body'))return;J.bar='';const r=byId(J.v.id);if(r)drawBar(r)},120)}
function vv(){const v=window.visualViewport;if(!v||!J.root)return;J.root.style.setProperty('--kb',Math.max(0,Math.round(window.innerHeight-v.height-v.offsetTop))+'px')}
function mount(el){el.innerHTML='<div id="journal" class="journal jn-root"></div>';J.root=el.firstChild;J.v=parse();J.drawn='';J.sheet=null;J.bar='';
  const R=J.root;R.addEventListener('click',click);R.addEventListener('submit',submit);R.addEventListener('input',input);R.addEventListener('change',change);R.addEventListener('keydown',keydown);R.addEventListener('paste',paste);R.addEventListener('focusin',focusIn);R.addEventListener('focusout',focusOut);
  R.addEventListener('mousedown',e=>{if(e.target.closest('[data-f]'))e.preventDefault()});
  if(!J.bound){J.bound=true;window.addEventListener('pagehide',()=>{flushAll()});document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll()});if(window.visualViewport){visualViewport.addEventListener('resize',vv);visualViewport.addEventListener('scroll',vv)}}
  draw(true);if(M().sb()&&M().user()){load(true);try{if(J.ch)M().sb().removeChannel(J.ch);J.ch=M().sb().channel('journal-photos').on('postgres_changes',{event:'INSERT',schema:'public',table:'photos'},pl=>{if(pl.new&&!pl.new.book_id&&!pl.new.journal_id){if(pl.new.via!=='compte')M().toast(`${pl.new.by_name||'Quelqu\'un'} vient d'envoyer une photo`);load(true)}}).subscribe()}catch(e){}}}
window.Journal={mount,route,reload:()=>load(true),ensure:()=>load(false),linked,togglePages,shift,flush:flushAll,onChange:f=>{J.subs.add(f);return ()=>J.subs.delete(f)},reset:()=>{J.rows=[];J.photos=new Map();J.inbox=[];J.loaded=false},_state:()=>J,_clean:clean,_plain:plain,_pages:pagesLabel};
})();
