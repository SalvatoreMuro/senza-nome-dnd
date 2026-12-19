'use strict';
// Le discussioni contengono solo i riferimenti. Scarichiamo i WebP quando entrano in vista.
window.fotoCommentiWiki=function({api,root,dialog,ico,html,refreshEditor,editorFor}){
 const max=4,cache=new Map(),requests=new Map();
 let viewer=null,session=0;
 const picture='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="m3 17 4-4 3 3 5.5-6 5.5 6"/></svg>';
 const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   observer.unobserve(entry.target);load(entry.target);
  }
 },{rootMargin:'160px'});
 function closeViewer(){
  if(!viewer)return;
  viewer.close?.();viewer.remove();viewer=null;
 }
 function reset(){
  session++;closeViewer();observer?.disconnect();cache.clear();requests.clear();
 }
 function retain(rows){
  const valid=new Set(rows.flatMap(r=>r.images||[]));
  for(const id of cache.keys())if(!valid.has(id))cache.delete(id);
  if(viewer?.dataset.id&&!valid.has(viewer.dataset.id))closeViewer();
 }
 function fetchPhoto(id){
  if(cache.has(id))return Promise.resolve(cache.get(id));
  if(!requests.has(id)){
   const current=session;
   const pending=api.comments('image',{id}).then(uri=>{
    if(current!==session||!window.immaginiWebP.valida(uri))throw Error();
    cache.set(id,uri);
    if(cache.size>12)cache.delete(cache.keys().next().value);
    return uri;
   }).finally(()=>{if(current===session)requests.delete(id)});
   requests.set(id,pending);
  }
  return requests.get(id);
 }
 async function load(btn){
  if(!btn.isConnected||btn.getAttribute('aria-busy')==='true'||btn.querySelector('img'))return;
  const current=session;
  btn.setAttribute('aria-busy','true');
  function failed(){
   if(!btn.isConnected||current!==session)return;
   btn.classList.add('wkPhotoFailed');
   btn.textContent='Riprova';
   btn.setAttribute('aria-label','Riprova a caricare l’immagine');
   if(btn.dataset.id)cache.delete(btn.dataset.id);
  }
  try{
   const i=+btn.dataset.wphoto;
   const uri=btn.dataset.id?await fetchPhoto(btn.dataset.id):editorFor(btn.form)?.images[i];
   if(!btn.isConnected||current!==session)return;
   if(!uri?.startsWith('data:image/webp;base64,'))throw Error();
   const img=new Image();
   img.alt='Immagine '+(i+1)+' del commento';img.decoding='async';img.onerror=failed;
   img.src=uri;
   btn.classList.remove('wkPhotoFailed');btn.setAttribute('aria-label','Apri immagine '+(i+1));
   btn.replaceChildren(img);
  }catch{failed()}
  finally{btn.removeAttribute('aria-busy')}
 }
 function hydrate(){
  observer?.disconnect();
  for(const panel of [root,dialog]){
   for(const btn of panel.querySelectorAll('[data-wphoto]:not(.wkPhotoFailed)')){
    if(btn.querySelector('img'))continue;
    if(btn.dataset.id&&observer&&!cache.has(btn.dataset.id))observer.observe(btn);
    else load(btn);
   }
  }
 }
 function show(btn){
  const img=btn.querySelector('img');
  if(!img){load(btn);return}
  closeViewer();
  const box=viewer=document.createElement('dialog');
  box.className='wkPhotoViewer';
  if(btn.dataset.id)box.dataset.id=btn.dataset.id;
  const n=+btn.dataset.wphoto+1;
  box.setAttribute('aria-label','Immagine '+n+' del commento');
  box.innerHTML='<header><h3>Immagine '+n+'</h3>'+
   '<button type="button" class="btn" data-wzoom aria-pressed="false">'+ico('zoom')+'<span>Ingrandisci</span></button>'+
   '<a class="btn" aria-label="Scarica WebP">'+ico('download')+'<span>Scarica WebP</span></a>'+
   '<button class="btn" type="button" aria-label="Chiudi immagine" data-wclosephoto autofocus>'+ico('x')+'</button></header>'+
   '<div class="wkPhotoStage" tabindex="0" aria-label="Immagine ingrandibile"></div>';
  const stage=box.querySelector('.wkPhotoStage'),link=box.querySelector('a'),zoom=box.querySelector('[data-wzoom]');
  stage.append(img.cloneNode());link.href=img.src;
  link.download='wiki-'+(btn.dataset.id||'immagine-'+n)+'.webp';
  function toggle(){
   const enlarged=stage.classList.toggle('enlarged');
   zoom.setAttribute('aria-pressed',String(enlarged));
   zoom.querySelector('span').textContent=enlarged?'Adatta':'Ingrandisci';
   zoom.setAttribute('aria-label',enlarged?'Adatta':'Ingrandisci');
   stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
   stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
  }
  zoom.setAttribute('aria-label','Ingrandisci');
  zoom.onclick=stage.onclick=toggle;
  box.querySelector('[data-wclosephoto]').onclick=closeViewer;
  box.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();closeViewer()}
  });
  box.addEventListener('cancel',e=>{e.preventDefault();closeViewer()});
  box.addEventListener('click',e=>{
   e.stopPropagation();
   if(e.target===box)closeViewer();
  });
  document.body.append(box);
  if(box.showModal)box.showModal();
  else box.setAttribute('open','');
 }
 window.addEventListener('hashchange',closeViewer);
 function gallery(images=[],editable=false){
  if(!images.length)return '';
  return '<div class="wkPhotos">'+images.map((value,i)=>{
   const id=value.startsWith('data:')?'':' data-id="'+html(value)+'"';
   return '<div><button type="button" data-wphoto="'+i+'"'+id+' aria-label="Apri immagine '+(i+1)+'" aria-haspopup="dialog">'+picture+'</button>'+
    (editable?'<button type="button" data-wremovephoto="'+i+'" aria-label="Rimuovi immagine '+(i+1)+'">'+ico('x')+'</button>':'')+'</div>';
  }).join('')+'</div>';
 }
 function editor(d){
  return '<div class="wkAttach"><input type="file" data-wfiles multiple hidden accept="'+window.immaginiWebP.accept+'">'+
   '<div class="wkAttachBar"><button type="button" data-wpick>'+picture+'Allega immagini</button>'+
   '<span data-wlimit>'+d.images.length+' / '+max+' · WebP</span></div>'+
   '<div data-wprogress role="status">'+status(d)+'</div><div data-wpreviews>'+gallery(d.images,true)+'</div></div>';
 }
 function status(d){
  return d.converting?'Conversione in WebP…':html(d.error||'');
 }
 function controls(form,d,saving){
  form.querySelector('[data-wpick]').disabled=saving||!!d.converting||d.images.length>=max;
  for(const btn of form.querySelectorAll('[data-wremovephoto]'))btn.disabled=saving||!!d.converting;
 }
 function redraw(d){
  for(const form of [root.querySelector('[data-winline]'),dialog.querySelector('#wkComposer')]){
   if(!form||editorFor(form)!==d)continue;
   form.querySelector('[data-wlimit]').textContent=d.images.length+' / '+max+' · WebP';
   form.querySelector('[data-wprogress]').innerHTML=status(d);
   form.querySelector('[data-wpreviews]').innerHTML=gallery(d.images,true);
   refreshEditor(form);
  }
  hydrate();
 }
 async function pick(files,d){
  if(!files.length||d.converting)return;
  if(files.length+d.images.length>max){
   d.error='Puoi allegare fino a quattro immagini per commento.';redraw(d);return;
  }
  const current=session;
  d.converting=true;d.error='';redraw(d);
  try{
   // In sequenza, per non decodificare più foto a piena risoluzione insieme.
   for(const file of files){
    try{
     const uri=await window.immaginiWebP.converti(file);
     if(session!==current)return;
     if(!window.immaginiWebP.valida(uri))throw Error('Conversione in WebP non riuscita.');
     d.images.push(uri);
    }catch(err){
     if(session!==current)return;
     d.error=file.name+' · '+(err.message||'Impossibile leggere l’immagine.');
    }
   }
  }finally{
   d.converting=false;
   if(session===current)redraw(d);
  }
 }
 for(const panel of [root,dialog]){
  panel.addEventListener('change',ev=>{
   const input=ev.target;
   if(!input.matches('[data-wfiles]'))return;
   const d=editorFor(input.form),files=Array.from(input.files);
   input.value='';
   if(d&&!input.form.querySelector('[data-wpick]').disabled)pick(files,d);
  });
  panel.addEventListener('click',ev=>{
   const btn=ev.target.closest('button');
   if(!btn||btn.disabled)return;
   if(btn.hasAttribute('data-wphoto')){show(btn);return}
   if(btn.hasAttribute('data-wpick'))btn.form.querySelector('[data-wfiles]').click();
   if(btn.hasAttribute('data-wremovephoto')){
    const d=editorFor(btn.form);
    if(d){d.images.splice(+btn.dataset.wremovephoto,1);d.error='';redraw(d)}
   }
  });
 }
 return {reset,retain,hydrate,gallery,editor,controls};
};
