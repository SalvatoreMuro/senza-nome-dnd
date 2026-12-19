'use strict';
// Le discussioni sono indipendenti dal testo della wiki e dalle liste del catalogo.
window.iniziaCommentiWiki=function({root,api,user,member,accounts,download,report,pic,html,ico,modal,close,dialog,mode}){
 const balloon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 19 3 22v-6a9 9 0 0 1-1-4C2 6.8 6.5 3 12 3s10 3.8 10 9-4.5 8-10 8a13 13 0 0 1-4-1Z"/><path d="M7.5 10h9m-9 4h6"/></svg>';
 const local=api.type==='demo', dates=new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:'short'});
 const $=s=>dialog.querySelector(s);
 const titles=new Map(),drafts=new Map();
 let me=null,rows=[],loaded=false,loading=false,saving=false,serial=0,problem='',target='',confirming=null;
 let author='',inline=null,reviewConfirm=null;
 const visible=r=>!author||r.author===(author==='mine'?me:author);
 const selectedRows=()=>rows.filter(visible);
 const opened=()=>mode()==='invWikiNotes';
 const photos=window.fotoCommentiWiki({api,root,dialog,ico,html,
  editorFor(form){
   if(!me||!form)return;
   if(form.matches('[data-winline]'))return inline?.edit;
   if(opened()&&form.id==='wkComposer')return draft().edit||draft();
  },
  refreshEditor(form){if(form.matches('[data-winline]'))reviewControls();else controls()}
 });
 const titleFor=k=>titles.get(k)||'Voce archiviata · '+k;
 const stamp=r=>dates.format(new Date(r.updatedAt))+(r.revision>1?' · modificato':'');
 const count=k=>loaded?rows.filter(r=>r.target===k).length:problem?'–':'…';
 function reset(){
  serial++;me=null;rows=[];loaded=loading=saving=false;target=problem='';confirming=null;
  author='';inline=reviewConfirm=null;
  titles.clear();drafts.clear();photos.reset();
  if(opened())close();
 }
 function start(data,label){
  reset();me=user();
  for(const e of data.entries)titles.set(e.id,(e.category==='Sessioni'?label(e.id)+' · ':'')+e.title);
  for(const b of data.books)b.pages.forEach((_,i)=>titles.set('fonte/'+b.id+'/'+(i+b.first),b.title+' · p. '+(i+b.first)));
  refresh();
 }
 function nav(active){
  return '<a href="#wiki/commenti"'+(active?' aria-current="page"':'')+'>'+balloon+'Commenti<small data-wtotal>'+(loaded?rows.length:'')+'</small></a>';
 }
 function button(key){
  return '<button class="wkDiscuss" data-wcomments="'+html(key)+'" aria-haspopup="dialog">'+balloon+
   'Commenti <b>'+count(key)+'</b></button>';
 }
 function note(r,summary=false){
  const own=r.author===me;
  const confirmation=summary?reviewConfirm:confirming;
  const buttons=confirmation?.id===r.id&&confirmation.revision===r.revision?
   '<strong>Eliminare il commento?</strong><button data-wkeep>Annulla</button><button data-wconfirm>Elimina</button>':
   '<button data-wedit>Modifica</button><button data-wdelete>Elimina</button>';
  const body=own&&summary&&inline?.id===r.id?inlineEditor():
   (r.text?'<p class="wkNoteBody" dir="auto">'+html(r.text)+'</p>':'')+photos.gallery(r.images)+
   (own?'<div class="wkNoteOps">'+buttons+'</div>':'');
  return '<article class="wkNote" data-wnote="'+html(r.id)+'">'+pic(r.author)+
   '<div><div class="wkNoteBy"><strong>'+html(member(r.author).short)+'</strong><time datetime="'+html(r.updatedAt)+'">'+html(stamp(r))+'</time></div>'+
   body+'</div></article>';
 }
 function groups(list){
  const grouped=new Map();
  for(const r of list){
   if(!grouped.has(r.target))grouped.set(r.target,[]);
   grouped.get(r.target).push(r);
  }
  return grouped;
 }
 function feedback(){
  return problem?'<div class="wkNoteProblem" role="alert">'+html(problem)+' <button data-wretry>Riprova</button></div>':'';
 }
 function review(list){
  if(!loaded)return feedback()||'<p class="wkInfo">Caricamento dei commenti…</p>';
  const removed=inline&&visible(inline)&&!rows.some(r=>r.id===inline.id)?
   '<div class="wkNoteGroup"><h4>'+html(titleFor(inline.target))+'</h4>'+inlineEditor()+'</div>':'';
  if(!list.length)return feedback()+removed+'<div class="wkNoteEmpty">'+balloon+'<h4>Nessun commento</h4><p>'+
   (author?'Nessuna nota per questo autore. Seleziona «Tutti» per vedere le altre discussioni.':'Apri una voce e scegli <strong>Commenti</strong> per proporre una correzione o aggiungere un ricordo.')+'</p></div>';
  return feedback()+removed+Array.from(groups(list),([key,notes])=>{
   const title=html(titleFor(key));
   return '<section class="wkNoteGroup"><header><h4>'+(titles.has(key)?'<a href="#wiki/'+html(key)+'">'+title+ico('chain')+'</a>':title)+'</h4>'+
    button(key)+'</header>'+notes.map(r=>note(r,true)).join('')+'</section>';
  }).join('');
 }
 const summaryCount=n=>loaded?n+(n===1?' commento':' commenti')+(author?' su '+rows.length:''):'';
 function index(){
  reviewConfirm=null;
  queueMicrotask(()=>{if(root.querySelector('#wkReview')){reviewControls();photos.hydrate()}});
  const list=selectedRows();
  const options=[['','Tutti'],['mine','Solo i miei'],...accounts.filter(a=>a.id!==me).map(a=>[a.id,a.short])];
  return '<div class="wkHead wkNoteHead"><h3>Commenti alla wiki</h3><div class="wkNoteActions">'+
   '<label>Autore <select data-wauthor>'+options.map(([id,label])=>'<option value="'+html(id)+'"'+(id===author?' selected':'')+'>'+html(label)+'</option>').join('')+'</select></label>'+
   '<button class="btn" data-wexport'+(list.length?'':' disabled')+'>'+ico('download')+'Scarica note</button></div></div>'+
   '<div class="wkNoteSummary"><p class="wkInfo">'+(local?'Prova locale. Le note restano in questo browser. ':'')+'Le note sono raccolte per voce, dalla discussione più recente.</p>'+
   '<span data-wcount role="status">'+summaryCount(list.length)+'</span></div>'+
   '<div id="wkReview">'+review(list)+'</div>';
 }
 function exportNotes(){
  const list=selectedRows();
  if(!list.length)return;
  const lines=['I Senza Nome · Commenti alla wiki',local?'Prova locale':'Note del gruppo',dates.format(new Date())];
  const by=author?' - '+member(author==='mine'?me:author).short:'';
  for(const [key,notes] of groups(list)){
   lines.push('','──── '+titleFor(key)+' ────','#wiki/'+key);
   for(const r of notes){
    lines.push('',member(r.author).short+' · '+stamp(r),r.text);
    for(const id of r.images||[])lines.push('[Immagine · wiki-'+id+'.webp]');
   }
  }
  download(new Blob([lines.join('\n')+'\n'],{type:'text/plain;charset=utf-8'}),'Commenti wiki - I Senza Nome'+by+'.txt');
 }
 function draft(key=target){
  if(!drafts.has(key))drafts.set(key,{text:'',images:[],edit:null,edits:new Map()});
  return drafts.get(key);
 }
 function editFor(row){
  const {edits}=draft(row.target);
  if(!edits.has(row.id))edits.set(row.id,{id:row.id,revision:row.revision,text:row.text,
   images:[...row.images||[]],hadImages:!!row.images?.length});
  return edits.get(row.id);
 }
 function submission(d,text){
  const args=d.id?{id:d.id,revision:d.revision,text}:{text};
  if(d.images.length||d.hadImages)args.images=d.images.slice();
  return args;
 }
 function discard(key,id){
  const d=draft(key);
  d.edits.delete(id);
  if(d.edit?.id===id)d.edit=null;
  if(inline?.id===id)inline=null;
 }
 function staleEdit(edit){
  return edit&&!rows.some(r=>r.author===me&&r.id===edit.id&&r.revision===edit.revision);
 }
 const conflict='Questa nota è cambiata o è stata eliminata. Copia il tuo testo prima di annullare la modifica.';
 function inlineEditor(){
  const {edit}=inline,n=[...edit.text.trim()].length,stale=staleEdit(edit);
  return '<form data-winline><textarea rows="3" dir="auto" aria-label="Modifica il tuo commento" aria-describedby="wkInlineLength wkInlineConflict"'+
   (saving?' readonly':'')+'>\n'+html(edit.text)+'</textarea>'+photos.editor(edit)+'<div class="wkNoteSubmit">'+
   '<span id="wkInlineLength"'+(n>2000?' class="over"':'')+'>'+n.toLocaleString('it-IT')+' / 2.000</span>'+
   '<button class="textbtn" type="button" data-wcancel>Annulla</button><button type="submit" class="btn primary" data-wsend'+
   (saving||stale||edit.converting||(!n&&!edit.images.length)||n>2000?' disabled':'')+'>Salva modifiche</button></div>'+
   '<div id="wkInlineConflict" role="alert">'+(stale?conflict:'')+'</div></form>';
 }
 function editorControls(form,edit){
  const field=form.querySelector('textarea'),n=[...field.value.trim()].length,stale=staleEdit(edit);
  const length=form.querySelector('#wkLength,#wkInlineLength'),send=form.querySelector('[data-wsend]');
  length.textContent=n.toLocaleString('it-IT')+' / 2.000';
  length.classList.toggle('over',n>2000);
  form.querySelector('[role=alert]').textContent=stale?conflict:'';
  send.textContent=saving?'Salvataggio…':edit?'Salva modifiche':'Invia';
  const d=edit||draft();
  photos.controls(form,d,saving);
  send.disabled=!!(saving||!loaded||d.converting||(!n&&!d.images.length)||n>2000||stale||(!edit&&!titles.has(target)));
  field.readOnly=saving;
  form.querySelector('[data-wcancel]').disabled=saving;
 }
 function controls(){
  editorControls($('#wkComposer'),draft().edit);
  for(const b of dialog.querySelectorAll('.wkNoteOps button,[data-wcancel]'))b.disabled=saving;
 }
 function fillEditor(focus=false){
  const d=draft(),field=$('#wkCommentText');
  field.value=(d.edit||d).text;
  $('#wkAttachments').innerHTML=photos.editor(d.edit||d);
  $('[data-wcancel]').hidden=!d.edit;
  $('#wkComposeLabel').textContent=(d.edit?'Modifica il tuo commento':'Scrivi come '+member(me).short);
  $('#wkComposer').hidden=!titles.has(target)&&!d.edit;
  controls();photos.hydrate();
  if(focus){dialog.scrollTop=0;field.focus({preventScroll:true})}
 }
 function thread(){
  const list=rows.filter(r=>r.target===target);
  $('#wkThread').innerHTML=list.map(r=>note(r)).join('')||
   '<p class="wkFirstNote">'+(loaded?'Ancora nessun commento.':problem?'':'Caricamento dei commenti…')+'</p>';
  $('#wkThreadFeedback').innerHTML=feedback();
  $('#wkDiscussionCount').textContent=loaded?list.length:'';
  controls();photos.hydrate();
 }
 function reviewControls(){
  const form=root.querySelector('[data-winline]');
  if(form&&inline)editorControls(form,inline.edit);
  for(const b of root.querySelectorAll('#wkReview .wkNoteOps button'))b.disabled=saving;
 }
 function updateReview(){
  const panel=root.querySelector('#wkReview');
  if(!panel)return;
  const field=panel.querySelector('[data-winline] textarea');
  const caret=field&&field===document.activeElement?[field.selectionStart,field.selectionEnd,field.scrollTop]:null;
  const list=selectedRows();
  panel.innerHTML=review(list);
  root.querySelector('[data-wcount]').textContent=summaryCount(list.length);
  root.querySelector('[data-wexport]').disabled=!list.length;
  reviewControls();photos.hydrate();
  const next=panel.querySelector('[data-winline] textarea');
  if(caret&&next){
   next.focus({preventScroll:true});
   next.setSelectionRange(caret[0],caret[1]);next.scrollTop=caret[2];
  }
 }
 function update(){
  const total=root.querySelector('[data-wtotal]');
  if(total)total.textContent=loaded?rows.length:'';
  if(root.querySelector('#wkReview'))updateReview();
  else{
   const btn=root.querySelector('[data-wcomments]');
   if(btn)btn.querySelector('b').textContent=count(btn.dataset.wcomments);
  }
  if(opened())thread();
 }
 function open(key){
  if(!titles.has(key)&&!rows.some(r=>r.target===key))return;
  if(inline||reviewConfirm){inline=reviewConfirm=null;updateReview()}
  target=key;confirming=null;
  modal('invWikiNotes','Commenti','<div class="wkNoteTopic">'+balloon+'<h3>'+html(titleFor(key))+'</h3></div>'+
   '<form id="wkComposer"><label for="wkCommentText">'+pic(me)+'<span id="wkComposeLabel"></span></label>'+
   '<textarea id="wkCommentText" dir="auto" rows="3" placeholder="Ricordi un dettaglio diverso? Scrivi qui la tua nota…" aria-describedby="wkAudience wkLength"></textarea>'+
   '<div id="wkAttachments"></div>'+
   '<div class="wkNoteSubmit"><span id="wkLength"></span><button type="button" class="textbtn" data-wcancel>Annulla</button><button class="btn primary" type="submit" data-wsend>Invia</button></div>'+
   '<p id="wkAudience">'+(local?'Prova locale. Le note restano in questo browser.':'Visibile ai quattro giocatori e al DM.')+'</p>'+
   '<div id="wkConflict" role="alert"></div></form><div id="wkThreadFeedback"></div>'+
   '<div class="wkNoteHeading">Discussione <span id="wkDiscussionCount"></span></div><div id="wkThread"></div>','wkComments');
  fillEditor();thread();refresh();
 }
 function errorText(err,writing){
  if(err.code==='STORAGE')return 'Il browser non consente di leggere o salvare i commenti locali.';
  if(err.code==='PGRST202')return 'I commenti non sono ancora attivi sul sito.';
  if(err.code==='PT400')return 'Verifica il commento. Sono ammessi fino a 2.000 caratteri e quattro immagini WebP.';
  if(err.code==='PT403')return 'Puoi cambiare solo i commenti che hai scritto tu.';
  if(err.code==='PT409')return 'La nota è cambiata o è stata eliminata. Controlla la discussione aggiornata.';
  return writing?'Salvataggio non confermato. Aggiorna i commenti prima di riprovare.':'Impossibile aggiornare i commenti.';
 }
 function receive(result){
  if(!Array.isArray(result)||!result.every(r=>r&&member(r.author)&&typeof r.id==='string'&&
    typeof r.text==='string'&&typeof r.target==='string'&&Number.isInteger(r.revision)&&Number.isFinite(Date.parse(r.updatedAt))&&
    (r.images===undefined||Array.isArray(r.images)&&r.images.length<=4&&r.images.every(id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)))))throw Error();
  const changed=!loaded||!!problem||JSON.stringify(rows)!==JSON.stringify(result);
  loaded=true;problem='';rows=result;
  if(changed)photos.retain(rows);
  return changed;
 }
 // I risultati arrivati dopo una scrittura o un cambio di profilo non sono più validi.
 async function refresh(){
  if(!me||me!==user()||loading||saving)return;
  const ticket=++serial;
  loading=true;
  try{
   const result=await api.comments();
   if(ticket===serial&&me===user()&&receive(result))update();
  }catch(err){
   if(ticket!==serial)return;
   if(['SESSION','DENIED','PT403','PGRST301','PGRST303'].includes(err.code)){report(err);return}
   problem=errorText(err,false);update();
  }finally{if(ticket===serial)loading=false}
 }
 async function write(action,args,reviewRow=null){
  if(saving||(!reviewRow&&!opened())||!me||me!==user())return;
  if(reviewRow&&(reviewRow.author!==me||reviewRow.id!==args.id||reviewRow.revision!==args.revision))return;
  const ticket=++serial,key=reviewRow?.target||target,form=draft(key);
  saving=true;loading=false;confirming=reviewConfirm=null;
  if(opened())controls();
  reviewControls();
  let reload=false;
  try{
   const result=await api.comments(action,{...args,target:key});
   if(ticket!==serial||me!==user())return;
   receive(result);
   if(action==='add'){form.text='';form.images=[];form.error=''}
   if(args.id)discard(key,args.id);
   if(opened()&&key===target){fillEditor();dialog.scrollTop=0}
  }catch(err){
   if(ticket!==serial)return;
   if(['SESSION','DENIED','PGRST301','PGRST303'].includes(err.code)){report(err);return}
   problem=errorText(err,true);reload=err.code==='PT409'||err.code==='PT403';
  }finally{
   if(ticket===serial){saving=false;update();if(reload)refresh()}
  }
 }
 root.addEventListener('change',ev=>{
  if(!me||!ev.target.matches('[data-wauthor]'))return;
  author=ev.target.value;reviewConfirm=null;updateReview();
 });
 root.addEventListener('input',ev=>{
  if(!inline||!ev.target.matches('[data-winline] textarea'))return;
  inline.edit.text=ev.target.value;
  editorControls(ev.target.form,inline.edit);
 });
 root.addEventListener('keydown',ev=>{
  if(!inline||!ev.target.matches('[data-winline] textarea')||ev.isComposing)return;
  if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){ev.preventDefault();ev.target.form.requestSubmit()}
  if(ev.key==='Escape'){ev.preventDefault();ev.target.form.querySelector('[data-wcancel]').click()}
 });
 root.addEventListener('submit',ev=>{
  if(!ev.target.matches('[data-winline]'))return;
  ev.preventDefault();
  if(!inline||saving)return;
  const {edit}=inline;
  editorControls(ev.target,edit);
  if(ev.target.querySelector('[data-wsend]').disabled)return;
  const row=rows.find(r=>r.id===edit.id&&r.target===inline.target&&r.author===me);
  if(row)write('edit',submission(edit,ev.target.querySelector('textarea').value.trim()),row);
 });
 root.addEventListener('click',ev=>{
  if(!me)return;
  const b=ev.target.closest('button');
  if(b?.dataset.wcomments)open(b.dataset.wcomments);
  if(b?.hasAttribute('data-wexport'))exportNotes();
  if(b?.hasAttribute('data-wretry'))refresh();
  if(!b||saving||!b.closest('#wkReview'))return;
  if(b.hasAttribute('data-wcancel')&&inline){
   discard(inline.target,inline.id);updateReview();return;
  }
  const id=b.closest('[data-wnote]')?.dataset.wnote;
  const row=rows.find(r=>r.id===id&&r.author===me&&visible(r));
  if(!row)return;
  if(b.hasAttribute('data-wedit')){
   reviewConfirm=null;
   inline={id,target:row.target,author:me,edit:editFor(row)};
   updateReview();
   root.querySelector('[data-winline] textarea').focus();
  }else if(b.hasAttribute('data-wdelete')){
   reviewConfirm={id,revision:row.revision};
   updateReview();root.querySelector('[data-wkeep]')?.focus({preventScroll:true});
  }else if(b.hasAttribute('data-wkeep')){
   reviewConfirm=null;updateReview();
  }else if(b.hasAttribute('data-wconfirm')&&reviewConfirm?.id===id){
   write('delete',reviewConfirm,row);
  }
 });
 dialog.addEventListener('input',ev=>{
  if(!opened()||ev.target.id!=='wkCommentText')return;
  const d=draft();(d.edit||d).text=ev.target.value;controls();
 });
 dialog.addEventListener('submit',ev=>{
  if(!opened()||ev.target.id!=='wkComposer')return;
  ev.preventDefault();
  if($('[data-wsend]').disabled)return;
  const text=$('#wkCommentText').value.trim(),edit=draft().edit;
  write(edit?'edit':'add',submission(edit||draft(),text));
 });
 dialog.addEventListener('keydown',ev=>{
  if(opened()&&ev.target.id==='wkCommentText'&&ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)&&!ev.isComposing){
   ev.preventDefault();$('#wkComposer').requestSubmit();
  }
 });
 dialog.addEventListener('click',ev=>{
  if(!opened()||saving)return;
  const b=ev.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-wretry')){refresh();return}
  if(b.hasAttribute('data-wcancel')){
   const d=draft();
   if(d.edit)discard(target,d.edit.id);
   fillEditor(true);return;
  }
  const id=b.closest('[data-wnote]')?.dataset.wnote;
  const row=rows.find(r=>r.id===id&&r.target===target&&r.author===me);
  if(!row)return;
  if(b.hasAttribute('data-wedit')){
   // Un secondo clic o il passaggio a un'altra nota conserva il testo non inviato.
   const d=draft();
   confirming=null;
   d.edit=editFor(row);thread();fillEditor(true);
  }else if(b.hasAttribute('data-wdelete')){
   confirming={id,revision:row.revision};thread();$('[data-wkeep]')?.focus({preventScroll:true});
  }else if(b.hasAttribute('data-wkeep')){
   confirming=null;thread();
  }else if(b.hasAttribute('data-wconfirm')&&confirming?.id===id){
   write('delete',confirming);
  }
 });
 function poll(){if(me&&document.visibilityState!=='hidden')refresh()}
 window.addEventListener('online',poll);
 window.addEventListener('focus',poll);
 document.addEventListener('visibilitychange',poll);
 if(local)window.addEventListener('storage',ev=>{if(ev.key==='senzanome:commenti-wiki:v1'||ev.key===null)poll()});
 else setInterval(poll,30000);
 return {start,reset,nav,button,index};
};
