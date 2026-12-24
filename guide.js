/* moodbook — création guidée : quelques questions, les photos, et le livre est prêt à être complété dans l'Atelier. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KINDS={voyage:['Un voyage','Jour après jour, étape après étape',['Le départ','Jour 1','Jour 2','Jour 3','Le retour'],'Carnet de voyage'],
  annee:['Une année','Les saisons, les grands moments',['Hiver','Printemps','Été','Automne'],'Notre année'],
  evenement:['Un événement','Un anniversaire, un mariage, une fête',['Les préparatifs','Le grand jour','Les à-côtés'],'Souvenirs']};
let G=null;
const M=()=>window.MB;
function draw(){const el=G.el;const k=KINDS[G.kind];const cloud=!!(M().sb()&&M().user());
  const steps=['Votre livre','Les chapitres','Vos photos'];
  let body='';
  if(G.busy)body=`<h2>Création du livre…</h2><p class="muted" role="status">${esc(G.busy)}</p><div class="bar"><i style="width:${G.pct||0}%"></i></div>`;
  else if(G.step===0)body=`<h2>Quel livre voulez-vous faire ?</h2><div class="gd-kinds">${Object.entries(KINDS).map(([id,v])=>`<button type="button" class="gd-kind" data-g="kind" data-k="${id}" aria-pressed="${G.kind===id}"><b>${v[0]}</b><small>${v[1]}</small></button>`).join('')}</div>
      <label>Son titre<input class="f" id="gd-title" maxlength="60" placeholder="${G.kind==='voyage'?'Lisbonne, Bretagne 2026…':G.kind==='annee'?'Notre année 2026':'Les 10 ans de Léa'}" value="${esc(G.title)}"></label>
      <label>Une ligne sous le titre (facultatif)<input class="f" id="gd-sub" maxlength="80" placeholder="${esc(k[3])} · ${new Date().toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}" value="${esc(G.sub)}"></label>`;
  else if(G.step===1)body=`<h2>Les chapitres</h2><p class="muted small">Un chapitre par étape ou par moment. Vous pourrez en ajouter, en retirer et les renommer ensuite.</p>
      <div class="gd-list">${G.chapters.map((c,i)=>`<div class="gd-ch"><input class="f" data-ch="${i}" value="${esc(c)}" maxlength="50" aria-label="Chapitre ${i+1}"><button type="button" class="btn ghost sm" data-g="ch-del" data-i="${i}" aria-label="Retirer ce chapitre" ${G.chapters.length<2?'disabled':''}>Retirer</button></div>`).join('')}</div>
      <div><button type="button" class="btn sm" data-g="ch-add">+ Ajouter un chapitre</button></div>`;
  else body=`<h2>Vos photos</h2><p class="muted small">${cloud?'Choisissez vos photos maintenant, ou ajoutez-les plus tard. Elles sont rangées par date et réparties dans les chapitres ; vous pourrez tout déplacer.':'Connectez-vous pour envoyer des photos. Vous pouvez créer le livre et les ajouter ensuite.'}</p>
      ${cloud?`<label class="btn" style="align-self:flex-start;cursor:pointer">Choisir des photos<input type="file" id="gd-files" accept="image/*" multiple hidden></label><p class="small" role="status">${G.files.length?`${G.files.length} photo${G.files.length>1?'s':''} choisie${G.files.length>1?'s':''}`:'Aucune photo choisie pour l\'instant.'}</p>`:''}`;
  el.innerHTML=`<div class="gd" role="dialog" aria-modal="true" aria-label="Nouveau livre guidé">${G.busy?'':`<span class="gd-step">Étape ${G.step+1} sur 3 · ${steps[G.step]}</span>`}${body}
    ${G.busy?'':`<div class="gd-foot"><button type="button" class="btn ghost" data-g="${G.step?'prev':'close'}">${G.step?'Retour':'Annuler'}</button><button type="button" class="btn primary" data-g="next">${G.step===2?'Créer le livre':'Continuer'}</button></div>`}</div>`}
function keep(){const t=document.getElementById('gd-title'),s=document.getElementById('gd-sub');if(t)G.title=t.value.trim();if(s)G.sub=s.value.trim();G.el.querySelectorAll('[data-ch]').forEach(i=>{G.chapters[+i.dataset.ch]=i.value})}
async function create(){const cloud=!!(M().sb()&&M().user());const id=M().newId();const files=G.files.slice().sort((a,z)=>(a.lastModified||0)-(z.lastModified||0));const got=[];let ko=0;
  if(cloud)for(let i=0;i<files.length;i++){G.busy=`Envoi de la photo ${i+1} sur ${files.length}…`;G.pct=Math.round(i/files.length*100);draw();try{const r=await window.MBPhotos.upload(M().sb(),M().user().id,{book_id:id},files[i],M().name());const q=Math.min(1,2000/Math.max(r.w||1,r.h||1));got.push({p:'sb:'+r.id,w:Math.round((r.w||1500)*q),h:Math.round((r.h||1000)*q)})}catch(e){ko++}}
  G.busy='Mise en page…';G.pct=100;draw();
  const names=G.chapters.map(c=>c.trim()).filter(Boolean);const n=names.length||1;const cover=got.length?got[0]:null;const rest=got.slice(cover&&got.length>n?1:0);
  const chapters=(names.length?names:['Chapitre 1']).map((title,i)=>({title,kicker:G.kind==='voyage'?'Étape '+(i+1):'Chapitre '+(i+1),text:'',photos:rest.slice(Math.floor(i*rest.length/n),Math.floor((i+1)*rest.length/n))}));
  const sub=G.sub||(KINDS[G.kind][3]+' · '+new Date().toLocaleDateString('fr-FR',{month:'long',year:'numeric'}));
  const bid=M().makeBook({id,title:G.title||KINDS[G.kind][0],subtitle:sub,kind:'guide-'+G.kind,cover,chapters});
  close();M().toast(ko?`Livre créé · ${ko} photo${ko>1?'s':''} non lue${ko>1?'s':''}`:'Livre créé : complétez-le page par page');M().open(bid)}
function click(e){const t=e.target.closest('[data-g]');if(!t){if(e.target===G.el&&!G.busy)close();return}const a=t.dataset.g;keep();
  if(a==='close')return close();
  if(a==='kind'){const old=KINDS[G.kind][2].join('|');if(G.chapters.join('|')===old)G.chapters=KINDS[t.dataset.k][2].slice();G.kind=t.dataset.k}
  else if(a==='prev')G.step--;
  else if(a==='next'){if(G.step===0&&!G.title){const i=document.getElementById('gd-title');i.focus();i.setAttribute('aria-invalid','true');M().toast('Donnez un titre au livre');return}if(G.step===2)return create();G.step++}
  else if(a==='ch-add')G.chapters.push('');
  else if(a==='ch-del')G.chapters.splice(+t.dataset.i,1);
  draw();if(a==='ch-add'){const all=G.el.querySelectorAll('[data-ch]');all[all.length-1].focus()}}
function open(){if(G)close();const el=document.createElement('div');el.className='gd-back';document.body.appendChild(el);G={el,step:0,kind:'voyage',title:'',sub:'',chapters:KINDS.voyage[2].slice(),files:[],busy:''};
  el.addEventListener('click',click);el.addEventListener('change',e=>{if(e.target.id==='gd-files'){keep();G.files=[...e.target.files];draw()}});
  G.esc=e=>{if(e.key==='Escape'&&G&&!G.busy)close()};document.addEventListener('keydown',G.esc);draw();const t=document.getElementById('gd-title');if(t)t.focus()}
function close(){if(!G)return;document.removeEventListener('keydown',G.esc);G.el.remove();G=null}
window.Guide={open,close};
})();
