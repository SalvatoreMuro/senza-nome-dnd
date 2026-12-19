'use strict';
// Inventari personali. L'identità del proprietario proviene dalla sessione, mai dal modulo.
window.iniziaBagagli=function({root,api,user,html,pic,member,ico,norm,modal,close,dialog,mode,notify,report,download,blocked,revealSelection}){
 const categories=['Armi','Armature','Equipaggiamento','Consumabili','Oggetti magici','Attrezzi','Documenti','Varie'];
 const money={mp:'Platino',mo:'Oro',me:'Electrum',ma:'Argento',mr:'Rame'};
 const format=new Intl.NumberFormat('it-IT',{useGrouping:'always'});
 const symbols=[
  'M4 20l5-5m-4-2 6 6M8 14l10-11h3v3L10 16M3 19l2 2',
  'M12 2l9 4-1 7q-2 6-8 9-6-3-8-9L3 6zM12 5v13M7 9h10',
  'M8 8 6 3l6 1 6-1-2 5m-9 0h10m-9 1Q-5 23 12 21 29 23 16 9m-4 3v6m-2-3h4',
  'M9 3h6v3H9zm1 3v4a6 6 0 1 0 4 0V6M7 15c3-3 7 3 10 0',
  'M12 2l7 10-7 10-7-10zM5 12h14M12 2v20M3 3v4M1 5h4m16 12v4m-2-2h4',
  'M5 21l9-10-2-2L2 18zM7 6l4-4 8 6q3 2 2 6l-5-3-2 2z',
  'M6 4h13l2 3h-5V5m0 1v13q0 2-2 2H4l-2-3h11l1 3M5 18V5l1-1m2 5h5m-5 4h4',
  'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l9 5v4'
 ];
 let section='',viewer='',epoch=0,state=null,pending=false,who='',selected='',query='',category='',confirmAction=null;
 let draft=null;
 const mine=()=>section==='mio'&&state?.mine;
 const bag=()=>mine()||state?.others.find(b=>b.who===who);
 const findItem=()=>bag()?.items.find(x=>x.id===selected);
 const pendingArt=id=>state.tickets.find(t=>t.status==='pending'&&t.itemId===id);
 const count=()=>state?.tickets.filter(t=>t.status==='pending').length||0;
 const name=id=>html(member(id).short);
 const button=(key,title,icon='',cls='',id='')=>'<button type="button" class="btn '+cls+'" data-pi="'+key+'"'+(id?' data-key="'+html(id)+'"':'')+'>'+(icon?ico(icon):'')+html(title)+'</button>';
 const foto=s=>typeof s==='string'&&(s.startsWith('data:image/webp;base64,')||s.startsWith('data:image/jpeg;base64,'))?html(s):'';
 const demo=api.type==='demo';
 const phone=()=>window.innerWidth<=930;
 function nav(active){
  const pages={gruppo:['Del gruppo','group'],mio:['Il mio','bag'],compagni:['Compagni','share'],richieste:['Richieste','mail']};
  return '<nav class="invWidth piNav" aria-label="Inventari">'+Object.entries(pages)
    .filter(([k])=>user()!=='dm'||k==='gruppo'||k==='compagni')
    .map(([k,[label,icon]])=>'<a href="#inventario'+(k==='gruppo'?'':'/'+k)+'"'+(active===k?' aria-current="page"':'')+'>'+ico(icon)+label+
     (k==='richieste'&&count()?'<b>'+count()+'</b>':'')+'</a>').join('')+
    (active==='gruppo'&&user()!=='dm'?'<a class="piQuick" href="#inventario/richieste">'+ico('upload')+'Invia inventario</a>':'')+'</nav>';
 }
 function reset(navigating=false){
  // Solo in memoria, finché resta collegato lo stesso giocatore. Riutilizzando
  // il modulo, la foto può finire di caricarsi anche durante una consultazione.
  if(!navigating||draft?.viewer!==user())draft=null;
  if(navigating&&section==='richieste'&&viewer===user()){
   const form=root.querySelector('[data-pi-form=submit]');
   if(form&&!form.inert)draft={viewer,form};
  }
  epoch++;state=null;confirmAction=null;pending=false;section=viewer=who=selected=query=category='';
 }
 function start(page){
  if(viewer===user()&&section===page)return;
  reset(true);viewer=user();section=page;
  if(viewer==='dm'&&section!=='compagni'){location.replace('#inventario/compagni');return}
  read();
 }
 function reload(){
  if(pending||!section||viewer!==user())return;
  const form=root.querySelector('[data-pi-form=submit]');
  if(form&&(form.elements.text.value||form.querySelector('img[src]')||form.querySelector('.piUpload').inert)){
   confirm('Aggiornare le richieste?','La bozza non inviata andrà persa.','Aggiorna',()=>{close();read()});
  }else read();
 }
 function problem(e){
  if(['SESSION','DENIED','PT403','PGRST301','PGRST303','refresh_token_not_found','refresh_token_already_used'].includes(e?.code)){report(e);return ''}
  if(e?.code==='PT409')return 'L’inventario è cambiato altrove. Copia eventuali appunti, poi aggiorna e riprova.';
  if(e?.code==='STORAGE')return 'Memoria del browser insufficiente o non disponibile. Nessun dato salvato.';
  if(e?.code==='PT400')return e.message;
  return 'Operazione non confermata. Controlla la connessione e aggiorna l’inventario prima di riprovare.';
 }
 async function read(){
  if(pending)return;
  const stamp=++epoch;
  state=null;pending=true;
  root.innerHTML=nav(section)+'<div class="piEmpty" role="status">Apertura inventari…</div>';
  try{
   const fresh=await api.personal('read',{});
   if(stamp!==epoch||viewer!==user())return;
   if(fresh.me!==viewer)throw {code:'SESSION'};
   state=fresh;draw();
  }catch(e){
   if(stamp!==epoch||viewer!==user())return;
   const msg=problem(e);
   if(msg)root.innerHTML=nav(section)+'<div class="piEmpty" role="alert">'+html(msg)+button('refresh','Riprova')+'</div>';
  }finally{if(stamp===epoch)pending=false}
 }
 async function save(action,args,notice){
  if(pending||!state?.mine||viewer!==user()||section==='compagni')return;
  const stamp=epoch, form=mode().startsWith('invPi')?dialog:root.querySelector('[data-pi-form=submit]');
  const submit=form?.querySelector('[type=submit],[data-pi=confirm]');
  if(submit)submit.disabled=true;
  if(action==='submit')form.inert=true;
  pending=true;
  try{
   const fresh=await api.personal(action,{...args,revision:state.mine.revision});
   if(stamp!==epoch||viewer!==user())return;
   if(fresh.me!==viewer)throw {code:'SESSION'};
   if(mode().startsWith('invPi'))close();
   state=fresh;
   if(args.item){selected=args.item.id;query=category=''}
   if(action==='cancel'){
    // Lascia montato il modulo, anche se sta preparando una nuova foto.
    const updated=document.createElement('template');
    updated.innerHTML=nav(section)+requestPage();
    for(const selector of ['.piNav','.piHistory'])root.querySelector(selector).replaceWith(updated.content.querySelector(selector));
   }else draw();
   notify(notice);
  }catch(e){
   if(stamp!==epoch||viewer!==user())return;
   const msg=problem(e),zone=form?.querySelector('.piError');
   if(msg&&zone?.isConnected)zone.textContent=msg;
   else if(msg)notify(msg,5500);
  }finally{
   if(stamp===epoch)pending=false;
   if(submit)submit.disabled=false;
   if(action==='submit')form.inert=false;
  }
 }
 function wallet(b){
  const amounts=Object.keys(money).filter(k=>k==='mo'||b.coins[k]).map(k=>'<span title="'+money[k]+'">'+format.format(b.coins[k])+' <small>'+k+'</small></span>').join('');
  return '<div class="piWallet">'+ico('coin')+amounts+(mine()?button('coins','Modifica monete'):'')+'</div>';
 }
 function draw(){
  if(section==='compagni'&&!state.others.some(x=>x.who===who))who=state.others[0]?.who||'';
  const self=mine(),b=bag(),requests=section==='richieste',pg=self||requests?viewer:who;
  const title=requests?'Le mie richieste':pg?'Inventario di '+name(pg):'Inventari dei compagni';
  const decks=section!=='compagni'?'':'<div class="piAccounts">'+state.others.map(x=>
    '<button class="btn" data-pi="companion" data-key="'+html(x.who)+'" aria-pressed="'+(x.who===who)+'">'+pic(x.who)+name(x.who)+'</button>').join('')+'</div>';
  root.innerHTML='<div class="invScape piScape"><div class="invWidth"><div class="invYear">'+
    (requests?'Trascrizioni e illustrazioni':self?'Equipaggiamento personale':'Condivisi con il gruppo')+'</div>'+
    '<div class="piTitle">'+(pg?pic(pg):'')+'<h2>'+title+'</h2></div>'+
    (b?wallet(b):'')+'</div></div>'+nav(section)+'<div class="invWidth invBody piBody">'+
    '<div class="piHeader">'+(self?'<div class="piVisibility">'+ico(self.published?'group':'lock')+
     (self.published?'Visibile al gruppo':'Privato')+button('publish',self.published?'Rendi privato':'Pubblica nel gruppo')+'</div>':
     requests?'<div class="piVisibility">'+ico('lock')+'Materiali riservati</div>':decks)+
    '<div class="piActions">'+button('refresh','Aggiorna','undo')+(self?'<a class="btn" href="#inventario/richieste">'+ico('upload')+'Invia inventario</a>'+button('add','Aggiungi oggetto','plus','primary'):'')+'</div></div>'+
    (requests?requestPage():!b?'<div class="piEmpty">'+ico('group')+'<h3>Nessun inventario condiviso</h3><p>Qui potrai consultare gli inventari pubblicati dai tuoi compagni.</p></div>':
     '<div class="piTools"><label>'+ico('search')+'<input type="search" placeholder="Cerca un oggetto…" aria-label="Cerca nell’inventario" value="'+html(query)+'"></label>'+
     '<select aria-label="Categoria" data-pi-filter><option value="">Tutte le categorie</option>'+options(category)+'</select><span aria-live="polite"></span></div>'+
     '<div class="invSplit"><div class="invGoods grid"></div><aside id="invInspector" aria-label="Scheda oggetto" aria-live="polite"></aside></div>')+'</div>';
  if(requests&&draft?.viewer===viewer){
   root.querySelector('[data-pi-form=submit]').replaceWith(draft.form);
   draft=null;
  }
  if(b)grid();
 }
 function options(value){return categories.map(k=>'<option'+(value===k?' selected':'')+'>'+k+'</option>').join('')}
 function art(x){
  const uri=foto(x.image);
  if(uri)return '<img class="piImage" loading="lazy" alt="" src="'+uri+'">';
  return '<span class="piSeal"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+symbols[categories.indexOf(x.category)]+'"/></svg></span>';
 }
 function grid(){
  const b=bag(),term=norm(query);
  const items=b.items.filter(x=>(!category||x.category===category)&&norm(x.name+' '+x.note+' '+x.category).includes(term));
  if(!items.some(x=>x.id===selected))selected=items[0]?.id||'';
  root.querySelector('.piTools span').textContent=items.length+(items.length===1?' voce':' voci');
  root.querySelector('.invSplit').classList.toggle('nothing',!items.length);
  root.querySelector('.invGoods').innerHTML=items.map(x=>'<button class="invTile" data-pi="pick" data-key="'+html(x.id)+'" aria-pressed="'+(selected===x.id)+'">'+
   '<span class="invIllustration">'+art(x)+'</span><span class="invQty">× '+format.format(x.qty)+'</span><span class="invItemName">'+html(x.name)+'</span>'+
   '<span class="invHolder">'+(mine()&&pendingArt(x.id)?ico('mail')+'In attesa':html(x.category))+'</span></button>').join('')||
   '<div class="piEmpty">'+ico('bag')+'<h3>'+(b.items.length?'Nessun risultato':'Inventario vuoto')+'</h3>'+
   (b.items.length?button('clear','Azzera filtri'):mine()?'<p>Aggiungi un oggetto alla volta oppure invia una foto del foglio con le tue annotazioni.</p>':'')+'</div>';
  inspect(false);
 }
 function inspect(popup){
  const x=findItem(),panel=root.querySelector('#invInspector');
  if(!x){panel.replaceChildren();return}
  const illustration=x.image?'<button class="invLarge" data-pi="zoom" aria-label="Ingrandisci immagine">'+art(x)+ico('zoom')+'</button>':'<div class="invLarge">'+art(x)+'</div>';
  const content='<div class="invSheetText piSheet"><div class="invEyebrow">'+html(x.category)+'</div>'+illustration+'<h3>'+html(x.name)+'</h3>'+
    '<div class="invHolder">Quantità · '+format.format(x.qty)+'</div>'+(x.note?'<p>'+html(x.note)+'</p>':'')+
    (mine()?'<div class="piButtons">'+button('edit','Modifica')+button('delete','Elimina','','piRed')+
      (!x.image?(pendingArt(x.id)?'<a href="#inventario/richieste" class="piRequested">'+ico('mail')+'Illustrazione richiesta</a>':button('illustrate','Richiedi illustrazione','plus')):'')+'</div>':'')+'</div>';
  panel.innerHTML=content;panel.scrollTop=0;
  if(popup)modal('invPiItem','Scheda oggetto',content,'invItem');
 }
 function back(page){
  if((page==='invPiZoomBack'||dialog.querySelector('[data-pi-return]'))&&findItem()){inspect(true);return true}
  return false;
 }
 function footer(label){
  return '<p class="piError" role="alert"></p><div class="piButtons">'+button('close','Annulla')+'<button type="submit" class="btn primary">'+ico('check')+label+'</button></div>';
 }
 function confirm(title,description,label,act,red=false){
  confirmAction=act;
  modal('invPiConfirm',title,'<div class="piConfirm"'+(mode()==='invPiItem'?' data-pi-return':'')+'><p>'+html(description)+'</p><p class="piError" role="alert"></p><div class="piButtons">'+
   button('close','Indietro')+button('confirm',label,'',red?'piRed':'primary')+'</div></div>');
 }
 function coins(){
  modal('invPiCoins','Le mie monete','<form data-pi-form="coins"><div class="piMoney">'+Object.entries(money).map(([k,label])=>
    '<label>'+label+' ('+k+')<input name="'+k+'" type="number" inputmode="numeric" min="0" max="999999999" required value="'+mine().coins[k]+'"></label>').join('')+'</div>'+footer('Salva monete')+'</form>');
 }
 function upload(image=''){
  return '<div class="piUpload"><input hidden type="file" accept="'+window.immaginiWebP.accept+'">'+
   '<img alt="Anteprima" '+(image?'src="'+foto(image)+'"':'hidden')+'><div>'+button('upload',image?'Sostituisci foto':'Aggiungi foto','upload')+
   '<button type="button" class="textbtn" data-pi="remove"'+(image?'':' hidden')+'>Rimuovi</button></div></div>';
 }
 function edit(x,wantArt=false){
  const request=x&&pendingArt(x.id),initial=wantArt||request?'request':x?.image?'image':'none';
  modal('invPiEdit',x?'Modifica oggetto':'Aggiungi oggetto','<form data-pi-form="'+(x?'edit':'add')+'"'+(mode()==='invPiItem'?' data-pi-return':'')+'>'+
   '<div class="piBasics"><label>Nome<input name="name" required maxlength="100" placeholder="Nome dell’oggetto" value="'+html(x?.name||'')+'"></label>'+
   '<label>Quantità<input type="number" name="qty" required inputmode="numeric" min="1" max="999999" value="'+(x?.qty||1)+'"></label></div>'+
   '<label>Categoria<select name="category">'+options(x?.category||'Equipaggiamento')+'</select></label>'+
   '<label>Note<textarea name="note" rows="3" maxlength="2000" placeholder="Descrizione, peso, proprietà ed effetti…">'+html(x?.note||'')+'</textarea></label>'+
   '<fieldset><legend>Immagine</legend><div class="piStyles">'+[['none','Nessuna'],['image','Carica foto'],['request','Richiedi illustrazione']].map(([key,l])=>
    '<label><input type="radio" name="style" value="'+key+'"'+(key===initial?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div></fieldset>'+
   '<div data-choice="image"'+(initial!=='image'?' hidden':'')+'>'+upload(x?.image)+'</div>'+
   '<div data-choice="request"'+(initial!=='request'?' hidden':'')+'><label>Indicazioni per l’illustrazione<textarea name="art" maxlength="2000" rows="3" placeholder="Aspetto, colori, particolari… (facoltativo)">'+
   html(request?.text||'')+'</textarea></label><small>La richiesta sarà esaminata al prossimo aggiornamento. Solo tu e chi prepara l’immagine vedrete queste indicazioni.</small></div>'+
   (request?'<small data-pi-warn hidden>Salvando annullerai la richiesta di illustrazione in attesa.</small>':'')+
   (mine().published?'<small>Oggetto, note e immagine saranno visibili al gruppo.</small>':'')+footer('Salva oggetto')+'</form>','piEdit');
 }
 function requestPage(){
  const tickets=state.tickets.slice().sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending')||Date.parse(b.createdAt)-Date.parse(a.createdAt));
  return '<div class="piQueue"><form data-pi-form="submit"><div class="invEyebrow">Trascrizione</div><h3>Invia il tuo inventario</h3>'+
   '<p>Fotografa il foglio, scrivi gli oggetti o fai entrambe le cose. Se hai più pagine, inviale una alla volta.</p>'+
   '<label>Appunti<textarea name="text" rows="5" maxlength="12000" placeholder="Ad esempio, 2 pozioni di cura e una corda di 15 metri…"></textarea></label>'+upload()+
   '<small>Il materiale resta tra te e chi prepara l’aggiornamento. Controlleremo le voci prima di inserirle nel tuo inventario al prossimo rilascio.</small>'+
   (demo?'<small class="piLocal">Prova locale. Le richieste restano in questo browser.</small>':'')+
   '<p class="piError" role="alert"></p><button class="btn primary" type="submit">'+ico('send')+'Invia richiesta</button></form>'+
   '<div class="piHistory"><div class="invEyebrow">'+count()+' in attesa</div><h3>Le tue richieste</h3>'+
   (tickets.length?tickets.map(ticket).join(''):'<p>Qui troverai le tue trascrizioni e le illustrazioni richieste dalla scheda di un oggetto.</p>')+
   (count()?'<details><summary>Esporta per la revisione</summary><p>Il file contiene richieste in attesa, foto e dati personali necessari per la revisione. Consegnalo solo a chi cura gli aggiornamenti.</p>'+button('export','Scarica richieste','download')+'</details>':'')+'</div></div>';
 }
 function ticket(t){
  const art=t.kind==='art',item=state.mine.items.find(x=>x.id===t.itemId),done=t.status==='done';
  const date=new Date(t.updatedAt).toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'});
  return '<article class="piTicket"><div><span class="piBadge'+(done?' done':'')+'">'+(done?'Completata':'In attesa')+'</span><time>'+html(date)+'</time></div>'+
   '<h4>'+(art?'Illustrazione'+(item?' · '+html(item.name):''):'Trascrizione inventario')+'</h4>'+
   (t.text?'<p>'+html(t.text)+'</p>':'')+
   (t.image?'<button class="piThumb" data-pi="photo" data-key="'+html(t.id)+'"><img loading="lazy" alt="Apri foto del foglio" src="'+foto(t.image)+'">'+ico('zoom')+'</button>':'')+
   (done?'':button('cancel','Annulla richiesta','','',t.id))+'</article>';
 }
 function exportRequests(){
  const {me,mine,tickets}=state;
  const rows=tickets.filter(t=>t.status==='pending').map(t=>({
   pg:me,revisione:mine.revision,richiesta:t,oggetto:mine.items.find(x=>x.id===t.itemId)||null,
   riepilogo:t.kind==='photo'?{items:mine.items.map(({image,...x})=>x),coins:mine.coins}:null
  }));
  download(new Blob([JSON.stringify(rows)],{type:'application/json'}),'richieste-'+me+'.json');
 }
 function preview(form,image){
  const img=form.querySelector('.piUpload img');
  if(image)img.src=image;else img.removeAttribute('src');
  img.hidden=!image;
  form.querySelector('[data-pi=remove]').hidden=!image;
  form.querySelector('[data-pi=upload]').innerHTML=ico('upload')+(image?'Sostituisci foto':'Aggiungi foto');
 }
 async function choose(form,input){
  const file=input.files[0];if(!file)return;
  input.value='';
  const submit=form.querySelector('[type=submit]'),err=form.querySelector('.piError');
  submit.disabled=true;err.textContent='Conversione in WebP…';
  form.querySelector('.piUpload').inert=true;
  try{
   const image=await window.immaginiWebP.converti(file,form.dataset.piForm==='submit'?'foglio':'oggetto');
   if(!form.isConnected&&draft?.form!==form)return;
   preview(form,image);err.textContent='';
  }catch(e){err.textContent=e.message||'Impossibile convertire la foto in WebP.'}
  finally{submit.disabled=false;form.querySelector('.piUpload').inert=false}
 }
 function submit(e){
  const form=e.target, action=form.dataset.piForm;
  if(!action)return;
  e.preventDefault();
  if(pending||!state?.mine||viewer!==user()||form.querySelector('[type=submit]').disabled)return;
  const err=form.querySelector('.piError'),fields=new FormData(form);
  const get=k=>String(fields.get(k)||'').trim();
  const image=form.querySelector('.piUpload img')?.getAttribute('src')||'';
  if(action==='coins'){
   return save('coins',{coins:Object.fromEntries(Object.keys(money).map(k=>[k,Number(get(k))]))},'Monete aggiornate.');
  }
  if(action==='submit'){
   if(!get('text')&&!image){err.textContent='Scrivi un appunto o aggiungi una foto.';return}
   return save('submit',{text:get('text'),image},demo?'Richiesta salvata in locale.':'Richiesta inviata.');
  }
  if(!get('name')){err.textContent='Inserisci il nome dell’oggetto.';return}
  if(get('style')==='image'&&!image){err.textContent='Aggiungi una foto o scegli un’altra opzione.';return}
  const item={id:action==='edit'?selected:window.crypto.randomUUID(),name:get('name'),qty:Number(get('qty')),category:get('category'),note:get('note'),image:get('style')==='image'?image:''};
  const request=get('style')==='request'?(get('art')||item.name):null;
  save(action,{item,request},request?'Oggetto salvato e illustrazione richiesta.':'Oggetto salvato.');
 }
 function click(e){
  const btn=e.target.closest('[data-pi]');
  if(!btn||!section||viewer!==user()||blocked()||pending)return;
  const {pi,key}=btn.dataset;
  if(pi==='refresh'){reload();return}
  if(!state)return;
  const x=findItem(),self=mine(),form=btn.closest('form');
  switch(pi){
   case 'close':if(!back(mode()))close();return;
   case 'confirm':if(mode()==='invPiConfirm')confirmAction?.();return;
   case 'companion':
    if(section==='compagni'&&state.others.some(b=>b.who===key)){who=key;query=category=selected='';draw()}
    return;
   case 'clear':query=category='';draw();return;
   case 'pick':
    if(!bag()?.items.some(i=>i.id===key))return;
    selected=key;
    root.querySelectorAll('[data-pi=pick]').forEach(t=>t.setAttribute('aria-pressed',String(t===btn)));
    inspect(phone());
    if(!phone())revealSelection();
    return;
   case 'zoom':
    if(x?.image){
     const mobile=mode()==='invPiItem';
     modal(mobile?'invPiZoomBack':'invPiZoom',x.name,'<img alt="'+html(x.name)+'" src="'+foto(x.image)+'">','piZoom',mobile?'back':'');
    }
    return;
  }
  if(!state.mine||section==='compagni')return;
  switch(pi){
   case 'upload':form.querySelector('input[type=file]').click();return;
   case 'remove':preview(form,'');return;
   case 'photo':{
    const t=state.tickets.find(t=>t.id===key);
    if(t?.image)modal('invPiPhoto','Foglio dell’inventario','<img alt="Foto del foglio" src="'+foto(t.image)+'">','piZoom');
    return;
   }
   case 'cancel':{
    const t=state.tickets.find(t=>t.id===key);
    if(t?.status==='pending')confirm('Annullare la richiesta?',t.kind==='art'?'L’oggetto resterà nel tuo inventario.':'Verranno eliminati gli appunti e la foto di questa richiesta.','Annulla richiesta',()=>save('cancel',{id:key},'Richiesta annullata.'),true);
    return;
   }
   case 'export':exportRequests();return;
  }
  if(!self)return;
  switch(pi){
   case 'publish':{
    const pub=!self.published;
    confirm(pub?'Pubblicare nel gruppo?':'Rendere privato l’inventario?',
     pub?'Gli altri giocatori e il DM potranno leggere oggetti, note, immagini, monete e modifiche future. Le foto dei fogli e le richieste restano riservate.':'L’inventario verrà rimosso dalla pagina Compagni. Conservi tutti gli oggetti e le richieste.',
     pub?'Pubblica nel gruppo':'Rendi privato',()=>save('publish',{published:pub},pub?'Inventario condiviso con il gruppo.':'Inventario privato.'));
    break;
   }
   case 'coins':coins();break;
   case 'add':edit();break;
   case 'illustrate':case 'edit':if(x)edit(x,pi==='illustrate');break;
   case 'delete':if(x)confirm('Eliminare l’oggetto?','«'+x.name+'» verrà rimosso dal tuo inventario insieme alle eventuali richieste di illustrazione in attesa.','Elimina',()=>save('delete',{id:x.id},'Oggetto eliminato.'),true);break;
  }
 }
 for(const zone of [root,dialog]){
  zone.addEventListener('click',click);
  zone.addEventListener('submit',submit);
  zone.addEventListener('change',e=>{
   const el=e.target;
   if(el.matches('[data-pi-filter]')){category=el.value;grid();return}
   const form=el.closest('[data-pi-form]');if(!form)return;
   if(el.type==='file')choose(form,el);
   if(el.name==='style'){
    for(const choice of form.querySelectorAll('[data-choice]'))choice.hidden=choice.dataset.choice!==el.value;
    const warn=form.querySelector('[data-pi-warn]');
    if(warn)warn.hidden=el.value==='request';
   }
  });
 }
 root.addEventListener('input',e=>{if(e.target.matches('.piTools input')){query=e.target.value;grid()}});
 document.addEventListener('visibilitychange',()=>{
  if(section==='compagni'&&document.visibilityState==='visible'&&viewer===user()){
   if(mode().startsWith('invPi'))close();
   read();
  }
 });
 return {nav,start,back,reset,reload};
};
