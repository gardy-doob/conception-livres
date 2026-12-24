/* moodbook — photos en ligne : version de travail (2 000 px) et vignette (400 px), préparées dans le navigateur.
   Utilisé par le journal, l'Atelier et la page de dépôt d'un tiers. */
(function(){
'use strict';
const BUCKET='photos';
const rid=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(36).padStart(2,'0')).join('').slice(0,22)};
// Les photos HEIC (iPhone) ne sont lues que par Safari : ailleurs, elles sont décodées dans le navigateur par libheif
// (vendor/heic-to, chargé seulement quand il sert). La photo ne quitte l'appareil qu'une fois convertie.
let heicLib=null;const HEIC_SRC=(document.currentScript&&document.currentScript.src?document.currentScript.src.replace(/photos\.js.*$/,''):'')+'vendor/heic-to-1.6.7.js';
function loadHeic(){return heicLib||(heicLib=new Promise((res,rej)=>{if(window.HeicTo)return res(window.HeicTo);const sc=document.createElement('script');sc.src=HEIC_SRC;sc.onload=()=>window.HeicTo?res(window.HeicTo):rej(new Error('heic'));sc.onerror=()=>{heicLib=null;rej(new Error('heic'))};document.head.appendChild(sc)}))}
const looksHeic=f=>/hei[cf]/i.test(f.type||'')||/\.hei[cf]$/i.test(f.name||'');
async function native(file){try{return await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){
  return await new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('format'))};im.src=u})}}
async function bitmap(file){try{return await native(file)}catch(e){const H=await loadHeic();if(!looksHeic(file)&&!(await H.isHeic(file)))throw e;return await H({blob:file,type:'bitmap'})}}
function draw(src,max,q){const w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight;const s=Math.min(1,max/Math.max(w0,h0));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*s));c.height=Math.max(1,Math.round(h0*s));
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);return new Promise(res=>c.toBlob(b=>res({blob:b,w:c.width,h:c.height}),'image/jpeg',q))}
// Prépare une photo : { file (2 000 px), thumb (400 px), w, h (définition d'origine), name, taken }
async function prepare(file){const bm=await bitmap(file);const w=bm.width||bm.naturalWidth,h=bm.height||bm.naturalHeight;const big=await draw(bm,2000,.86),small=await draw(bm,400,.8);if(bm.close)bm.close();
  if(!big.blob||!small.blob)throw new Error('format');return {file:big.blob,thumb:small.blob,w,h,name:file.name||'',taken:file.lastModified?new Date(file.lastModified).toISOString():null}}
const url=(base,path)=>base.replace(/\/$/,'')+'/storage/v1/object/public/'+BUCKET+'/'+path;
// Envoi par une personne connectée, dans son propre dossier
async function upload(sb,userId,scope,file,byName){const p=await prepare(file);const id=rid();const dir=userId+'/'+(scope.book_id||'journal');const path=dir+'/'+id+'.jpg',thumb=dir+'/'+id+'_s.jpg';
  const o={contentType:'image/jpeg',cacheControl:'31536000'};const a=await sb.storage.from(BUCKET).upload(path,p.file,o);if(a.error)throw a.error;const t=await sb.storage.from(BUCKET).upload(thumb,p.thumb,o);if(t.error)throw t.error;
  const row={id,owner:userId,book_id:scope.book_id||null,journal_id:scope.journal_id||null,path,thumb,w:p.w,h:p.h,name:p.name.slice(0,120),taken_at:p.taken,by_name:byName||''};
  const ins=await sb.from('photos').insert(row);if(ins.error)throw ins.error;return row}
async function remove(sb,row){await sb.storage.from(BUCKET).remove([row.path,row.thumb]);const d=await sb.from('photos').delete().eq('id',row.id);if(d.error)throw d.error}
window.MBPhotos={prepare,upload,remove,url,rid};
})();
