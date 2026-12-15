(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const items=window.OGGETTI, prices=new Intl.NumberFormat('it-IT');
const src=id=>'media/'+id+(id==='tutti'?'.png':'.jpg');
const people=[
 {id:'shinkei',short:'Shinkei',name:'Shinkei Ma',job:'Guerriero · Samurai',gear:'Combatte con Ryusui e Shizuku. Custodisce la borsa conservante del gruppo da 20 kg.'},
 {id:'arwen',short:'Arwen',name:'Arwen Undómiel',job:'Maga · Bladesinger',gear:'Stocco +1.',pet:['rowan','Rowan','Fenice, compagno di Arwen.']},
 {id:'greytsch',short:'Greytsch',name:'Greytsch MacClaw',job:'Artefice · Battle Smith',gear:'Armi e armature infuse. Custodisce la borsa conservante da 200 kg e la lanterna di contenimento vuota.',pet:['benn','Bënnson (Benn)','Gallo meccanico, difensore d’acciaio.']},
 {id:'tharok',short:'Thârok',name:'Thârok Ghûl',job:'Barbaro · Zelota di Rhazek',gear:'Spadone +1.'},
 {id:'tutti',short:'Tutti',name:'Tutti',job:'I Senza Nome',gear:'Qui metti gli oggetti che sono forti per tutti.'}
];
const ranks=['forti','utili'],rankName=r=>r==='forti'?'Forti':'Utili';
const item=id=>items.find(x=>x.id===Number(id)), person=id=>people.find(c=>c.id===id);
const normal=items.filter(x=>!x.psi), psionics=items.filter(x=>x.psi);
const tags=[...new Set(normal.flatMap(x=>x.tags))].sort((a,b)=>a.localeCompare(b,'it'));
const icons={
 group:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m1 3a6 6 0 0 1 5 6"/>',
 mail:'<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3.5 6.5 8.5 7 8.5-7"/>',
 send:'<path d="M3 9 21 3l-6 18-4-8-8-4ZM11 13 21 3"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4.2 2.5c-1.3.8-1.5 1.3-1.5 2.5m0 3h.01"/>',
 upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
 download:'<path d="M12 3v12m5-5-5 5-5-5m-3 4v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 saved:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 alert:'<path d="M10.4 4a1.8 1.8 0 0 1 3.2 0l8 14a1.8 1.8 0 0 1-1.6 2.7H4A1.8 1.8 0 0 1 2.4 18zM12 9v4m0 3.5h.01"/>',
 book:'<path d="M12 6C9 4.1 5 4 2 4.3v14c3-.3 7-.2 10 1.7 3-1.9 7-2 10-1.7v-14C19 4 15 4.1 12 6Zm0 0v14M5 8l4 .7m-4 3.2 4 .7m6-4 4-.7m-4 4.7 4-.7"/>',
 bookmark:'<path d="M5 3h14v18l-7-4-7 4z"/><path d="m12 6 1.1 2.8L16 10l-2.9 1.1-1.1 3-1.1-3L8 10l2.9-1.2z"/>',
 crystal:'<path d="m12 2 7 6-1 8-6 6-6-6-1-8zM5 8l5 2 2 12 2-12 5-2m-9 2 2-8 2 8"/>',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 sliders:'<path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
 coin:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="7.2" stroke-width=".7"/><path d="m12 7-3.5 5L12 17l3.5-5z" fill="currentColor" stroke="none"/>',
 undo:'<path d="m9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2"/>',
 forti:'<path d="m12 2 2.8 6.5 7 .9-5.2 4.8 1.4 7-6-3.6-6 3.6 1.4-7-5.2-4.8 7-.9z" fill="currentColor" stroke-width=".8"/>',
 utili:'<path d="m12 2 8 10-8 10-8-10z"/><path d="m12 7 3.5 5-3.5 5-3.5-5z" fill="currentColor" stroke="none"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 chain:'<path d="m10 13 4-4m-6 1L5 13a4.25 4.25 0 1 0 6 6l3-3m2-2 3-3a4.25 4.25 0 1 0-6-6l-3 3" stroke-width="2.1"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5M7 10.5h7M10.5 7v7"/>',
 file:'<path d="M14 2H5v20h14V7l-5-5v5h5M8 12h8m-8 4h6"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'
};
const ico=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';
const pic=(id,cl='')=>id==='dm'?'<span class="dmAvatar" aria-hidden="true"></span>':'<img alt="" class="'+cl+'" draggable="false" src="'+src(id)+'">';
const html=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const pdc=x=>prices.format(x)+' PdC', cost=x=>'<span class="price">'+ico('coin')+pdc(x.price)+'</span>';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
const terms={};
items.forEach(x=>{terms[x.id]=norm([x.name,x.family,x.rarity,x.tier,x.att,...x.tags,...x.paras,x.id===48?'spada corta luce ombra':''].join(' '))});
const matches=(x,q)=>norm(q).split(' ').every(w=>terms[x.id].includes(w));
const tall=x=>[17,23,32,36,37,38,40,42,46,48].includes(x.id)?' tall':'';
const status=$('#status'), overlay=$('#overlay'), dialog=$('#dialog'), tip=$('#tip'), stock=$('#stock'), board=$('#board');
let toastTimer;
function notify(msg,ms=2300){
 const t=$('#toast');clearTimeout(toastTimer);t.textContent=msg;t.hidden=false;
 toastTimer=setTimeout(()=>{t.hidden=true},ms);
}
function decode(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.entries)||raw.entries.length>normal.length*people.length)throw Error('Formato delle liste non valido.');
 const seen=new Set();
 return raw.entries.map(e=>{
  if(!e||!Number.isInteger(e.item)||!item(e.item)||!person(e.who)||!ranks.includes(e.rank))throw Error('Oggetto o personaggio non valido.');
  if(item(e.item).psi)throw Error('Le liste contengono un oggetto psionico.');
  const key=e.who+'-'+e.item;
  if(seen.has(key))throw Error('Un oggetto è ripetuto per lo stesso personaggio.');
  seen.add(key);return {item:e.item,who:e.who,rank:e.rank};
 });
}
// Tutti esiste solo nelle valutazioni personali. L'identità online arriva dal server.
const heroes=people.filter(c=>c.id!=='tutti'), ids=heroes.map(c=>c.id);
// Autori e destinatari sono distinti. Il DM non occupa una riga di equipaggiamento.
const dm={id:'dm',short:'DM',name:'Il Collezionista',job:'Dungeon Master'};
const accounts=[...heroes,dm], member=id=>accounts.find(c=>c.id===id);
const api=window.apriArchivio(ids,normal.map(x=>x.id),accounts.map(c=>c.id));
const demo=api.type==='demo';
let state=null,view='shared',selected=null,entries=[],undoStack=[],pending=false,offline=false;
let pollId=0,polling=false,ready=false,accountError='',sessionKnown=false;
const of=(id,who)=>entries.find(e=>e.item===id&&e.who===who);
const assigned=id=>entries.filter(e=>e.item===id);
const writable=()=>Boolean(state&&view!=='others');
const isMine=who=>writable()&&(view==='personal'||who===state.me);
const isProposal=who=>Boolean(state&&view==='shared'&&who!==state.me);
const pendingFor=(id,who)=>state?.suggestions.find(s=>s.item===id&&s.to===who&&s.from===state.me);
const selectedList=()=>state?.others.find(b=>b.who===selected);
const listPeople=()=>view==='shared'?heroes:people;
function verified(raw){
 if(!raw||!member(raw.me)||typeof raw.published!=='boolean'||!Number.isInteger(raw.revision))throw Error('Dati non validi');
 const valid=entries=>decode({version:1,entries});
 const shared=valid(raw.shared);
 if(shared.some(e=>!ids.includes(e.who)))throw Error();
 const others=raw.others.filter(o=>member(o.who)&&o.who!==raw.me).map(o=>({who:o.who,entries:valid(o.entries)}));
 const suggestions=raw.suggestions.filter(s=>typeof s.id==='string'&&/^[a-zA-Z0-9-]+$/.test(s.id)&&member(s.from)&&ids.includes(s.to)&&
  (s.from===raw.me||s.to===raw.me)&&s.from!==s.to&&ranks.includes(s.rank)&&normal.some(x=>x.id===s.item));
 return {me:raw.me,personal:valid(raw.personal),shared,published:raw.published,revision:raw.revision,others,suggestions};
}
function syncLabel(){
 const issue=offline||demo&&!api.saved();
 const caption=pending?'Salvataggio…':offline?'Riprova':demo?(issue?'In memoria':'Prova locale'):state?'Sincronizzato':'';
 status.hidden=!state;status.classList.toggle('warn',issue);
 status.innerHTML=ico(issue?'alert':demo?'book':'saved')+'<span>'+caption+'</span>';
 status.setAttribute('aria-label',caption+'. Aggiorna liste');status.title=caption+'. Aggiorna liste';
 $('#app').classList.toggle('writing',pending);
}
function display(){
 hideTip();
 if(!selectedList())selected=state?.others[0]?.who||null;
 entries=!state?[]:view==='shared'?state.shared:view==='personal'?state.personal:selectedList()?.entries||[];
 $('#views').hidden=!state;
 $$('[data-view-mode]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.viewMode===view)));
 $('#mail').hidden=!state;
 $('#shareBtn').hidden=!state||view==='others';
 const incoming=state?.suggestions.filter(s=>s.to===state.me).length||0;
 $('#pending').textContent=incoming||'';
 $('#mail').setAttribute('aria-label','Suggerimenti ricevuti in attesa, '+incoming);
 $('#account').innerHTML=state?pic(state.me)+'<b>'+member(state.me).short+'</b>'+ico('down'):(api.type==='disabled'?'Configura':'Accedi');
 $('#account').setAttribute('aria-label',state?(demo?'Cambia profilo di prova':'Account')+' · '+member(state.me).short:'Accesso');
 $('#account').classList.toggle('logged',!!state);
 $('#account').classList.toggle('trying',demo);
 const opts=$('#viewOptions');
 opts.hidden=!state||view==='shared'||(view==='others'&&!state.others.length);
 opts.innerHTML=opts.hidden?'':view==='personal'?
  '<span>'+ico(state.published?'group':'lock')+(state.published?'Visibile al gruppo':'Privata')+'</span><button class="textbtn" data-act="visibility">'+(state.published?'Rendi privata':'Pubblica nel gruppo')+'</button>':
  '<div class="authorPick">'+state.others.map(o=>'<button data-author="'+o.who+'" aria-pressed="'+(o.who===selected)+'">'+pic(o.who)+member(o.who).short+'</button>').join('')+'</div>';
 $('#hint').innerHTML=!state?'':view==='shared'?(state.me==='dm'?'Suggerisci un oggetto a un personaggio. Decide il giocatore.':'Scegli per <strong>'+member(state.me).short+'</strong>. Agli altri puoi suggerire oggetti.'):
  view==='personal'?'Decidi per tutti. <kbd>⇧ Shift</kbd> copia, un tocco apre la scheda.':selected?(selected==='dm'?'Lista del DM':'Lista di '+member(selected).short)+' · Sola lettura':'';
 $('#hint').parentElement.hidden=!state||(view==='others'&&!selected);
 $('#undo').hidden=view!=='personal';
 $('#undo').disabled=!undoStack.length;
 $('#mobileCount').textContent=entries.length;
 syncLabel();renderStock();renderBoard();
 if(mode==='item'&&current&&!current.psi)updateAssign();
 if(mode==='inbox'&&state)mail();
}
function switchView(next,who=null){
 if(!state||!['shared','personal','others'].includes(next)||pending)return;
 view=next;if(who)selected=who;
 display();$('#boardScroll').scrollTop=0;tab('lists');
}
function forget(){
 pollId++;state=null;view='shared';selected=null;undoStack=[];offline=false;staged=null;
 if(!overlay.hidden)close();
 $('#file').value='';
 $('#tip').replaceChildren();current=null;opener=null;
 endDrag(true);clearTimeout(toastTimer);$('#toast').hidden=true;
}
function adopt(s,ownEdit=false){
 const newUser=state&&state.me!==s.me;
 if(newUser)forget();
 if(state&&!ownEdit&&state.revision!==s.revision){
  undoStack=[];
  if(mode==='visibility'||mode==='reset'||mode==='choose'){
   close();notify('La lista è cambiata. Controllala prima di proseguire.');
  }
 }
 if(state&&state.published!==s.published&&!pending&&(mode==='confirm'||mode==='visibility')){
  close();notify('La visibilità è cambiata su un altro dispositivo.');
 }
 if(view==='others'&&selected&&!s.others.some(o=>o.who===selected)){
  if(!overlay.hidden)close();
  notify('Questa lista non è più pubblicata.');
  selected=null;
 }
 if(mode==='confirm'&&state&&state.revision!==s.revision&&!ownEdit){close();notify('La tua lista è cambiata. Controllala prima di importare.')}
 const repaint=JSON.stringify(s)!==JSON.stringify(state)||offline;
 state=s;ready=true;offline=false;accountError='';sessionKnown=true;
 if(repaint)display();else syncLabel();
}
function report(err,writing=false){
 const code=err?.code;
 if(['PT403','DENIED','SESSION','PGRST301','PGRST303','refresh_token_not_found','refresh_token_already_used'].includes(code)){
  forget();sessionKnown=code==='PT403'||code==='DENIED';
  accountError=sessionKnown?'Account non associato al gruppo. Verifica gli abbinamenti in Supabase.':'Sessione scaduta. Accedi di nuovo.';
  display();notify(accountError,4800);return;
 }
 if(code==='PT400'||code==='PT409'){notify(err.message,4200);return}
 const reason=code==='PGRST202'?'La funzione catalogo manca in Supabase. Verifica lo schema SQL.':
  writing?'Salvataggio non confermato. Aggiorna le liste prima di riprovare.':'Connessione non disponibile. Riprova tra poco.';
 if(!state){accountError=reason;display()}
 if(!offline||writing)notify(reason,4500);
 offline=true;syncLabel();
}
// Una lettura avviata prima di una scrittura o del logout non deve sostituire i nuovi dati.
async function refresh(manual=false){
 if(api.type==='disabled'||pending||drag||hold||polling)return;
 polling=true;const ticket=++pollId;
 try{
  const fresh=verified(await api.run('read'));
  if(ticket!==pollId||pending||drag||hold)return;
  adopt(fresh);if(manual)notify('Liste aggiornate');
 }catch(err){if(ticket===pollId)report(err)}
 finally{polling=false}
}
async function write(action,args,message,history=''){
 if(pending){notify('Attendi il salvataggio in corso.');return false}
 if(!state||(view==='others'&&action!=='resolve'))return false;
 pending=true;const ticket=++pollId;syncLabel();
 let reload=false;
 try{
  const s=verified(await api.run(action,args));
  if(ticket!==pollId)return false;
  if(s.me!==state.me){forget();display();return false}
  if(history==='undo')undoStack.pop();
  if(history==='push'){undoStack.push(state.personal);if(undoStack.length>60)undoStack.shift()}
  adopt(s,Boolean(history));notify(message);return true;
 }catch(err){if(ticket!==pollId)return false;reload=err?.code==='PT409'||!err?.code;report(err,true);return false}
 finally{pending=false;syncLabel();if(reload&&state)refresh()}
}
function commit(next,msg,remember=true){
 if(!state||view!=='personal')return;
 next=decode({version:1,entries:next});
 if(JSON.stringify(next)===JSON.stringify(entries)){notify('La lista è già aggiornata.');return}
 return write('set_personal',{revision:state.revision,entries:next},msg,remember?'push':'undo');
}
function undo(){
 if(!undoStack.length||view!=='personal')return;
 return commit(undoStack[undoStack.length-1],'Ultima modifica annullata',false);
}
function remove(id,who){
 if(!isMine(who))return;
 if(view==='shared')return write('set_shared',{item:id,rank:null},'Oggetto rimosso dalla tua lista');
 return commit(entries.filter(e=>!(e.item===id&&e.who===who)),person(who).short+' · Oggetto rimosso');
}
// Una proposta non sposta mai l'originale e non modifica il destinatario.
function sharedChoice(id,who,rank,byDrop=false){
 if(!writable()||view!=='shared'||!ids.includes(who)||!normal.some(x=>x.id===id)||!ranks.includes(rank))return;
 const prev=of(id,who);
 if(prev?.rank===rank){
  if(byDrop||who!==state.me){notify('Già tra gli oggetti '+rank+' di '+person(who).short);return}
  return remove(id,who);
 }
 if(who===state.me)return write('set_shared',{item:id,rank},person(who).short+' · '+rankName(rank));
 const sent=pendingFor(id,who);
 if(sent?.rank===rank){notify('Suggerimento già inviato a '+person(who).short);return}
 return write('suggest',{to:who,item:id,rank},'Suggerimento '+(sent?'aggiornato per ':'inviato a ')+person(who).short);
}

function choose(id,who,rank){
 if(!writable())return;
 if(view==='shared')return sharedChoice(id,who,rank);
 if(!item(id)||item(id).psi||!person(who)||!ranks.includes(rank))return;
 const prev=of(id,who);
 if(prev?.rank===rank){remove(id,who);return}
 const rec={item:id,who,rank};
 commit(prev?entries.map(e=>e===prev?rec:e):[...entries,rec],person(who).short+' · '+rankName(rank));
}
function place(d,who,rank,copy){
 if(!writable())return;
 if(view==='shared')return sharedChoice(d.id,who,rank,true);
 const id=d.id;
 if(!item(id)||item(id).psi||!person(who)||!ranks.includes(rank)||d.from&&!of(id,d.from))return;
 const orig=d.from?of(id,d.from):null, dest=of(id,who), others=assigned(id);
 if(dest){
  if(copy||orig&&orig!==dest||dest.rank===rank){notify('Già tra gli oggetti '+dest.rank+' di '+person(who).short);return}
  choose(id,who,rank);return;
 }
 if(!copy&&!orig&&others.length>1){
  askOrigin(id,who,rank,others);return;
 }
 const source=copy?null:orig||others[0];
 commit([...entries.filter(e=>e!==source),{item:id,who,rank}],(source?'Spostato':copy&&others.length?'Copiato':'Aggiunto')+' · '+person(who).short+' · '+rankName(rank));
}
const selectedTags=new Set();
const scales={8:1.32,9:1.16,10:1.29,11:1.26,12:1.19,13:1.31,14:1.18,15:1.26,16:1.27,18:1.47,19:1.46,20:1.61,21:1.34,22:1.48,24:1.22,25:1.40,26:1.2,28:1.62,29:1.47,30:1.26,31:1.31,33:1.27,34:1.25,35:1.23,39:1.36,41:1.61,44:1.11,45:1.21};
function card(x){
 const owners=assigned(x.id), rarity=x.rarity==='Leggendario'?' legend':x.rarity==='Molto raro'?' very':'';
 const portraits=owners.length?'<span class="holders">'+owners.map(e=>pic(e.who)).join('')+'</span>':'';
 const label=x.name+', '+pdc(x.price)+', sintonia '+x.att.toLowerCase()+(owners.length?', nelle liste di '+owners.map(e=>person(e.who).short).join(', '):'');
 return '<button class="card'+rarity+tall(x)+'" data-item="'+x.id+'" draggable="'+(writable()&&!x.psi)+'" aria-label="'+html(label)+'" aria-haspopup="dialog"><span class="art" style="--scale:'+(scales[x.id]||1.045)+'">'+pic(x.id)+portraits+'</span><span class="stone"></span>'+
 (x.att!=='Non richiesta'?'<span class="chain">'+ico('chain')+'</span>':'')+'<span class="cardname">'+html(x.name)+'</span>'+cost(x)+'</button>';
}
function renderStock(reset=false){
 const q=$('#query').value,att=$('#att').value,tier=$('#tier').value,avail=$('#avail').value,sort=$('#sort').value;
 const found=normal.filter(x=>matches(x,q)&&(!att||(att==='yes'?x.att!=='Non richiesta':att===x.att))&&(!tier||x.tier===tier)&&
  (!avail||(avail==='fund'?x.price<=2300:avail==='free'?!assigned(x.id).length:assigned(x.id).length))&&
  (!selectedTags.size||x.tags.some(t=>selectedTags.has(t))));
 const raritySort=['Raro','Molto raro','Leggendario'];
 const sorters={low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,alpha:(a,b)=>a.name.localeCompare(b.name,'it'),rarity:(a,b)=>raritySort.indexOf(b.rarity)-raritySort.indexOf(a.rarity)||a.price-b.price};
 found.sort(sorters[sort]);
 $('#visibleCount').textContent=found.length===normal.length?normal.length:found.length+' / '+normal.length;
 $('#nf').textContent=selectedTags.size+[att,tier,avail].filter(Boolean).length||'';
 stock.innerHTML=found.length?found.map(card).join(''):'<div class="empty">Nessun oggetto corrisponde alla ricerca.<button class="btn" data-act="clear">Azzera filtri e ricerca</button></div>';
 if(reset)$('#stockScroll').scrollTop=0;
}
function clearFilters(){
 ['#att','#tier','#avail','#query'].forEach(s=>$(s).value='');
 selectedTags.clear();$$('[data-tag]').forEach(n=>n.setAttribute('aria-pressed','false'));renderStock(true);
}
function zone(c,rank){
 const list=entries.filter(e=>e.who===c.id&&e.rank===rank),canEdit=isMine(c.id),propose=isProposal(c.id);
 const label=(propose?'Suggerisci a ':'Aggiungi a ')+c.short+' · '+rankName(rank);
 const sent=propose?state.suggestions.filter(s=>s.to===c.id&&s.from===state.me&&s.rank===rank).length:0;
 const tokens=list.map(e=>{
  const x=item(e.item);
  return '<button class="token'+tall(x)+'" draggable="'+writable()+'" data-item="'+x.id+'" data-from="'+c.id+'" aria-label="'+html(x.name)+' · '+c.short+' · '+rankName(rank)+'" aria-haspopup="dialog">'+pic(x.id)+(canEdit?'<span class="remove" data-remove title="Rimuovi">'+ico('x')+'</span>':'')+'</button>';
 }).join('');
 const add=writable()?'<button class="add" title="'+label+'" aria-label="'+label+'">'+ico(propose?'send':'plus')+(propose&&!list.length?'<span>Suggerisci</span>':'')+'</button>':(!list.length?'<span class="none">—</span>':'');
 return '<div class="zone '+rank+(list.length?' filled':'')+(propose?' proposal':'')+(writable()?'':' readonly')+'" '+(writable()?'data-zone="'+rank+'" ':'')+'data-who="'+c.id+'" role="group" aria-label="'+c.short+' · '+rankName(rank)+'"><div class="zhead">'+ico(rank)+rankName(rank)+(sent?'<b title="Suggerimenti in attesa">'+ico('mail')+sent+'</b>':'')+(list.length?'<small>'+list.length+'</small>':'')+'</div><div class="tokens">'+tokens+add+'</div></div>';
}
function blank(title,body,act='',label=''){
 return '<div class="welcome">'+pic('tutti')+'<h3>'+title+'</h3><p>'+html(body)+'</p>'+(act?'<button class="btn primary" data-act="'+act+'">'+label+'</button>':'')+'</div>';
}
function renderBoard(){
 board.setAttribute('data-mode',view);
 if(!state){
  if(api.type==='disabled')board.innerHTML=blank('Catalogo in consultazione','Il collegamento a Supabase non è configurato.','account','Dettagli');
  else if(!ready)board.innerHTML=blank('Un momento…','Controllo della sessione in corso.');
  else board.innerHTML=blank('I Senza Nome',accountError||'Accedi per aprire la lista del gruppo, suggerire oggetti ai compagni e creare la tua personale.','account',sessionKnown?'Gestisci accesso':'Accedi');
  return;
 }
 if(view==='others'&&!selected){
  board.innerHTML=blank('Ancora nessuna lista','Le liste personali dei compagni appariranno qui quando decideranno di pubblicarle.','personal','Apri la tua personale');return;
 }
 board.innerHTML=listPeople().map(c=>'<div class="row'+(state.me===c.id&&view==='shared'?' mine':'')+'"><button class="facebutton" data-profile="'+c.id+'" aria-label="Scheda di '+c.name+'" aria-haspopup="dialog"><span class="frame">'+pic(c.id)+'</span>'+c.short+(state.me===c.id&&view==='shared'?'<small>Tu</small>':'')+'</button>'+ranks.map(r=>zone(c,r)).join('')+'</div>').join('');
}

function profile(c){
 if(c.id==='dm')return '<div class="profile">'+pic('dm')+'<div><div class="eyebrow">Dungeon Master</div><h3>Il Collezionista</h3><div>XV titolare del museo di Valthes</div></div></div><div class="profiletext">Nella Condivisa puoi suggerire oggetti ai quattro giocatori. Nella Personale puoi fare le tue scelte per ciascun personaggio e per Tutti.</div>';
 return '<div class="profile">'+pic(c.id)+'<div><div class="eyebrow">'+(c.id==='tutti'?'Gruppo':'Livello 9')+'</div><h3>'+c.name+'</h3><div>'+c.job+'</div></div></div><div class="profiletext">'+(c.id==='tutti'?'':'<span class="eyebrow">Equipaggiamento</span>')+c.gear+'</div>'+
 (c.pet?'<div class="companion">'+pic(c.pet[0])+'<div><b>'+c.pet[1]+'</b><div class="small">'+c.pet[2]+'</div></div></div>':'');
}
function detail(x,preview=false){
 const title=preview?'<div class="hero">'+pic(x.id)+'</div>':'<button class="hero" data-act="zoom" aria-label="Ingrandisci illustrazione">'+pic(x.id)+ico('zoom')+'</button>';
 return '<div class="info">'+title+'<div class="eyebrow">'+x.family+' · '+x.rarity+'</div><h3>'+html(x.name)+'</h3>'+cost(x)+
 '<div class="meta">'+ico('chain')+'Sintonia '+x.att.toLowerCase()+'</div><div class="tags">'+x.tags.map(t=>'<span>'+t+'</span>').join('')+'</div>'+
 '<div class="desc">'+x.paras.map(p=>'<p>'+html(p).replace(/^([^:]{1,41}:)/,'<strong>$1</strong>')+'</p>').join('')+'</div>'+
 (x.id===13?'<div class="note">'+ico('lock')+'Il catalogo indica sintonia ordinaria. Per attivare i bracciali servono punti psionici.</div>':'')+
 (x.id===48?'<div class="note">'+ico('check')+'Il DM ha confermato che la spada corta non richiede sintonia.</div>':'')+
 (preview?'':'<div class="origin"><b>'+x.tier+'</b> · '+x.access+'<br>'+x.grade+' · Pagina '+x.id+'</div>')+'</div>';
}
let opener=null,current=null,mode='',archiveY=0,lastY=0,staged=null;
function modal(type,title,content,width='',back=''){
 hideTip();
 if(overlay.hidden)opener=document.activeElement;
 mode=type;
 $('#app').setAttribute('inert','');
 overlay.hidden=false;dialog.className=width;
 dialog.innerHTML='<div class="mhead">'+(back?'<button class="textbtn" data-act="'+back+'">'+ico('back')+'Indietro</button>':'')+'<h2 id="dialogTitle">'+html(title)+'</h2><button class="btn iconbtn" data-act="close" aria-label="Chiudi">'+ico('x')+'</button></div><div class="mbody">'+content+'</div>';
 dialog.scrollTop=0;dialog.focus({preventScroll:true});
}
function close(){
 hideTip();overlay.hidden=true;mode='';$('#app').removeAttribute('inert');
 dialog.replaceChildren();staged=null;
 if(opener?.isConnected)opener.focus({preventScroll:true});
 else if(current&&!current.psi)stock.querySelector('[data-item="'+current.id+'"]')?.focus({preventScroll:true});
}
function back(){
 if(mode==='letter'){mail();return}
 if(mode==='zoom'){openItem(current.id);dialog.scrollTop=lastY}
 else if(mode==='item'&&current.psi)psy(true);
 else close();
}
function psy(resume=false){
 if(!resume)archiveY=0;
 modal('psy','Oggetti psionici','<p>Questi nove oggetti sono solo da consultare. Nessuno dei Senza Nome è uno psion.</p><div class="note">'+ico('lock')+'Otto richiedono sintonia psionica. I Bracciali dell’Impulso Cinetico richiedono sintonia ordinaria e consumano punti psionici.</div><div class="grid">'+psionics.map(card).join('')+'</div>','archive');
 dialog.scrollTop=archiveY;
}
function openItem(id){
 const x=current=item(id);
 if(mode==='psy')archiveY=dialog.scrollTop;
 modal('item',x.psi?'Solo consultazione':'Scheda oggetto','<div class="detail'+(x.psi?' single':'')+'">'+detail(x)+
 (x.psi?'':'<div class="assignbox"></div>')+'</div>'+
 '<div class="actionrow">'+(x.psi?'<button class="btn" data-act="back">Tutti gli psionici</button>':'<button class="textbtn" data-act="undo" id="undoItem">'+ico('undo')+'Annulla modifica</button><button class="btn primary" data-act="close">Fatto</button>')+'</div>',x.psi?'':'wide',x.psi?'back':'');
 updateAssign();
}
function updateAssign(){
 if(mode!=='item'||current.psi)return;
 const box=$('.assignbox');
 $('#undoItem').hidden=view!=='personal'||!state;
 $('#undoItem').disabled=!undoStack.length;
 if(!state){box.innerHTML='<h3>Liste dei desideri</h3><p>Accedi per assegnare gli oggetti o inviare suggerimenti.</p><div class="actionrow"><button class="btn primary" data-act="account">Accesso</button></div>';return}
 const heading=view==='personal'?'A chi lo assegneresti?':view==='shared'?'Lista condivisa':selected==='dm'?'Scelte del DM':'Scelte di '+(member(selected)?.short||'un compagno');
 const intro=view==='shared'?(state.me==='dm'?'Scegli a chi suggerire l’oggetto. Entrerà nella lista solo se il giocatore accetta.':'Scegli per il tuo PG o invia un suggerimento agli altri. Solo chi lo riceve può accettarlo.'):view==='personal'?'Puoi scegliere più persone. Tocca di nuovo una voce selezionata per rimuoverla.':'Questa lista è in sola lettura.';
 const rows=listPeople().map(c=>{
  const isOther=isProposal(c.id),s=isOther?pendingFor(current.id,c.id):null;
  const title=isOther?(s?'Inviato · '+rankName(s.rank):'Suggerisci'):view==='shared'?'Tu':'';
  return '<div class="assign">'+pic(c.id)+'<b>'+c.short+(title?'<small>'+title+'</small>':'')+'</b>'+ranks.map(r=>{
   const selectedRank=of(current.id,c.id)?.rank===r,proposed=s?.rank===r;
   const action=isOther?(proposed?'Già suggerito a ':'Suggerisci a '):'';
   return '<button class="rank '+r+(proposed?' sent':'')+'" data-assign="'+c.id+'" data-rank="'+r+'" aria-pressed="'+selectedRank+'" aria-label="'+action+c.short+' · '+rankName(r)+'" '+(!writable()||isOther&&(selectedRank||proposed)?'disabled':'')+'>'+ico(selectedRank?'check':isOther?'send':r)+rankName(r)+'</button>';
  }).join('')+'</div>';
 }).join('');
 box.innerHTML='<h3>'+heading+'</h3><p>'+intro+'</p>'+rows;
}

function zoom(){
 lastY=dialog.scrollTop;modal('zoom',current.name,pic(current.id,'zoomed'),'zoom','back');
 $('.mbody').style.padding='0';
}
function picker(who,rank){
 if(!writable())return;
 const c=person(who),propose=isProposal(who);
 modal('pick',(propose?'Suggerisci a ':'')+c.short+' · '+rankName(rank),'<label class="search">'+ico('search')+'<input type="search" autocomplete="off" id="pickq" placeholder="Cerca nel catalogo" aria-label="Cerca nel catalogo"></label><div class="choices"></div>');
 const list=$('.choices'), q=$('#pickq');
 function show(){
  list.innerHTML=normal.filter(x=>of(x.id,who)?.rank!==rank&&(!propose||pendingFor(x.id,who)?.rank!==rank)&&matches(x,q.value)).map(x=>'<button class="pickrow" data-pick="'+x.id+'" data-who="'+who+'" data-rank="'+rank+'" data-peek="'+x.id+'">'+pic(x.id)+'<span>'+html(x.name)+(of(x.id,who)?'<small>'+(propose?'Ora in ':'Sposta da ')+rankName(of(x.id,who).rank)+'</small>':'')+'</span>'+cost(x)+'</button>').join('')||'<div class="empty">Nessun altro oggetto disponibile.</div>';
  list.scrollTop=0;
 }
 show();q.addEventListener('input',show);if(innerWidth>860)q.focus();
}
function askOrigin(id,who,rank,others){
 modal('choose','Da quale lista?','<p><strong>'+html(item(id).name)+'</strong> compare in più liste. Scegli quale spostare in <strong>'+person(who).short+' · '+rankName(rank)+'</strong> oppure lascia le altre copie al loro posto.</p>'+
 others.map(e=>'<button class="pickrow" data-origin="'+e.who+'">'+pic(e.who)+'<span>'+person(e.who).short+' · '+rankName(e.rank)+'</span></button>').join('')+'<div class="actionrow"><button class="btn primary" data-origin="copy">Crea una copia</button></div>');
 $$('[data-origin]').forEach(n=>n.onclick=()=>{const from=n.dataset.origin;close();place({id,from:from==='copy'?null:from},who,rank,from==='copy')});
}
function shareLine(act,icon,head,desc,primary=false){
 return '<button class="shareitem'+(primary?' strong':'')+'" data-act="'+act+'">'+ico(icon)+'<span><b>'+head+'</b><span class="small">'+desc+'</span></span></button>';
}
function share(){
 if(!state||view==='others')return;
 const personal=view==='personal';
 modal('share',personal?'La mia lista personale':'La lista del gruppo','<p>Esporta una copia delle scelte visibili. I suggerimenti in attesa rimangono nella tua posta.</p>'+
 shareLine('json','download','Scarica le scelte','File JSON da reimportare nella lista personale.',true)+
 shareLine('text','copy','Testo per WhatsApp','Copia il riepilogo diviso per personaggio, con i prezzi.')+
 (personal?shareLine('import','upload','Importa nella personale','Accetta anche una copia HTML esportata dal catalogo portatile.')+
 '<div class="actionrow"><button class="textbtn danger" data-act="reset" '+(!entries.length?'disabled':'')+'>Svuota la personale</button></div>':''));
}
function help(){
 modal('help','Come funziona','<div class="explain"><p><strong>Condivisa</strong> raccoglie le scelte dei quattro giocatori. Ogni giocatore modifica solo il proprio personaggio. Il DM può suggerire oggetti a tutti e quattro. Per inviare una proposta, trascina un oggetto sulla riga del destinatario o scegli Forti o Utili dalla scheda.</p><p><strong>Suggerimenti</strong> mostra le proposte ricevute e inviate. Puoi accettare o rifiutare le proposte ricevute e ritirare quelle inviate. Accettando una nuova categoria sposti l’oggetto senza duplicarlo.</p><p><strong>Personale</strong> è il tuo spazio per valutare ogni personaggio, compresa la voce Tutti. Trascina per spostare e tieni premuto Shift per copiare. Resta privata finché decidi di pubblicarla. A quel punto il gruppo, DM incluso, vede anche gli aggiornamenti successivi.</p><p><strong>Compagni</strong> mostra in sola lettura le personali pubblicate dal resto del gruppo.</p><p><strong>Da telefono</strong> tocca una scheda e scegli Forti o Utili. Tocca la categoria attiva per togliere l’oggetto. Puoi anche tenere premuto e trascinare.</p><p>Il rombo indica la rarità. È azzurro per Raro, viola per Molto raro e oro per Leggendario. La catena '+ico('chain')+' segnala la sintonia. Gli oggetti psionici sono solo consultabili.</p>'+
 (demo?'<p><strong>Prova locale.</strong> Cambia personaggio in alto per provare le varie identità sullo stesso dispositivo. Questi dati di prova restano qui.</p>':'<p>Con il collegamento attivo le liste si aggiornano anche quando torni sulla pagina e ogni 15 secondi mentre è visibile.</p>')+
 '</div><div class="actionrow"><button class="btn primary" data-act="close">Ho capito</button></div>');
}
function mail(){
 if(!state)return;
 const y=mode==='inbox'?dialog.scrollTop:0;
 function section(received){
  const list=state.suggestions.filter(s=>received?s.to===state.me:s.from===state.me);
  return '<div class="post"><h3>'+(received?'Ricevuti':'Inviati')+' · '+list.length+'</h3>'+
   (list.length?list.map(s=>{
    const x=item(s.item),other=member(received?s.from:s.to),dest=state.shared.find(e=>e.who===s.to&&e.item===s.item);
    const change=dest?(dest.rank===s.rank?'Già in lista':'Ora tra gli oggetti '+dest.rank):'';
    const action=(what,label)=>'<button class="btn '+(what==='accept'?'primary':'')+'" data-decision="'+what+'" data-id="'+s.id+'">'+label+'</button>';
    return '<div class="letter"><button class="mailitem" data-letter="'+s.id+'" data-peek="'+s.item+'">'+pic(s.item)+'<span><small>'+(other.id==='dm'?pic('dm')+'Dal DM':(received?'Da ':'Per ')+other.short)+' · '+rankName(s.rank)+'</small><b>'+html(x.name)+'</b><small>'+pdc(x.price)+(change?' · '+change:'')+'</small></span></button><div class="buttons">'+
      (received?action('reject','Rifiuta')+action('accept',dest&&dest.rank!==s.rank?'Accetta e sposta':'Accetta'):action('cancel','Ritira'))+'</div></div>';
   }).join(''):'<p class="small">Nessun suggerimento in attesa.</p>')+'</div>';
 }
 modal('inbox','Suggerimenti','<p>Le proposte sono visibili solo a chi le invia e a chi le riceve. Tocca un oggetto per leggerne la scheda.</p>'+(state.me==='dm'?'':section(true))+section(false));
 dialog.scrollTop=y;
}
function readLetter(id){
 const proposal=state?.suggestions.find(s=>s.id===id);
 if(!proposal)return;
 const x=item(proposal.item);
 modal('letter','Suggerimento','<div class="detail single">'+detail(x)+'</div><div class="actionrow"><button class="btn" data-act="mail">Torna ai suggerimenti</button></div>','','mail');
}
async function resolve(id,decision){
 if(!state||pending)return;
 const proposal=state.suggestions.find(s=>s.id===id);
 if(!proposal)return;
 if(state.me==='dm'&&decision!=='cancel')return;
 if((decision==='cancel'?proposal.from:proposal.to)!==state.me)return;
 await write('resolve',{id,decision},{accept:'Aggiunto alla tua lista condivisa',reject:'Suggerimento rifiutato',cancel:'Suggerimento ritirato'}[decision]);
}
function visibility(){
 if(view!=='personal'||!state)return;
 const pub=state.published;
 modal('visibility',pub?'Rendere privata la lista?':'Pubblicare nel gruppo?',
  '<p>'+(pub?'La tua personale sparirà dalla vista Compagni al prossimo aggiornamento. Le scelte nella condivisa restano intatte.':'Il gruppo, DM incluso, potrà leggere le tue valutazioni e le modifiche future nella vista Compagni. Puoi tornare alla modalità privata quando vuoi.')+'</p><div class="actionrow"><button class="btn" data-act="close">Annulla</button><button class="btn primary" data-act="'+(pub?'hideList':'publishList')+'">'+(pub?'Rendi privata':'Pubblica nel gruppo')+'</button></div>');
}
async function publish(published){
 if(view!=='personal'||!state||pending)return;
 if(await write('publish',{published},published?'Lista pubblicata nel gruppo':'Lista personale privata'))if(mode==='visibility')close();
}
function account(){
 if(api.type==='disabled'){
  modal('config','Collegamento non attivo','<p>Per attivare le liste occorrono il Project URL e la chiave pubblicabile in <strong>config.js</strong>. Sul sito pubblico la simulazione è disabilitata.</p>');return;
 }
 if(demo){
  modal('demo','Prova locale','<p>Simula un giocatore. I dati di prova sono separati da Supabase e restano su questo dispositivo.</p>'+
   '<div class="identities">'+accounts.map(c=>'<button data-as="'+c.id+'" aria-pressed="'+(c.id===state?.me)+'">'+pic(c.id)+c.short+(c.id===state?.me?ico('check'):'')+'</button>').join('')+'</div>'+
   '<p class="small">Quando collegherai Supabase, il profilo dipenderà dall’account autenticato.</p>');return;
 }
 if(!state&&!sessionKnown){authForm(false);return}
 modal('account','Account', (state?profile(member(state.me)):'<p>'+html(accountError||'Ripeti l’accesso per scaricare le liste.')+'</p>')+
 '<div class="actionrow"><button class="textbtn danger" data-act="logout">Esci</button>'+
 (state?'<button class="btn" data-act="password">Cambia password</button>':'')+
 '<button class="btn primary" data-act="refresh">Aggiorna liste</button></div>');
}
// Un nome di cinque lettere viene completato solo al confine con Supabase.
// Il suffisso è pubblico e non aggiunge segretezza.
const shortNameAllowed=pg=>pg==='arwen'||pg==='greytsch';
const storyName=pwd=>/^\p{L}{5}$/u.test(pwd);
const authPassword=(pg,pwd)=>shortNameAllowed(pg)&&storyName(pwd)?pwd+'!':pwd;
function authForm(change){
 const title=change?'Cambia password':'Accedi ai Senza Nome';
 const allowName=change&&shortNameAllowed(state.me);
 const min=allowName?5:12;
 const guidance=allowName?'Usa un nome di cinque lettere o una password di almeno 12 caratteri.':'Usa almeno 12 caratteri.';
 modal('auth',title,'<form id="auth" autocomplete="on">'+
 (change?'':'<label for="loginName">Nome utente<input id="loginName" type="text" name="username" required autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="Nome del personaggio o DM" aria-describedby="loginNames"></label><p id="loginNames" class="small">Shinkei, Arwen, Greytsch, Tharok o DM</p>')+
 '<label>'+(change?'Nuova password':'Password')+'<input type="password" name="pwd" required aria-describedby="pwdHint" '+(change?'minlength="'+min+'" autocomplete="new-password"':'autocomplete="current-password"')+'></label>'+
 (change?'<label>Conferma nuova password<input type="password" name="confirmation" required minlength="'+min+'" autocomplete="new-password"></label><p id="pwdHint" class="small">'+guidance+'</p>':'<p id="pwdHint" class="small">Nome importante per il tuo background</p>')+
 '<p class="authError" role="alert"></p><div class="actionrow"><button type="submit" class="btn primary">'+(change?'Aggiorna password':'Accedi')+'</button></div></form>');
 const form=$('#auth');
 if(!change){
  const hint=$('#pwdHint'), playerHint=hint.textContent;
  form.elements.username.addEventListener('input',()=>{
   hint.textContent=norm(form.elements.username.value)==='dm'?'Usa la password del DM.':playerHint;
  });
 }
 form.onsubmit=async ev=>{
  ev.preventDefault();if(pending)return;
  const feedback=$('.authError'),pwd=form.elements.pwd.value;
  if(change&&form.elements.confirmation.value!==pwd){feedback.textContent='Le password non coincidono.';return}
  if(change&&pwd.length<12&&!(allowName&&storyName(pwd))){feedback.textContent=guidance;return}
  feedback.textContent='Attendi…';pending=true;const ticket=++pollId;syncLabel();
  try{
   if(change){await api.password(authPassword(state.me,pwd));if(ticket!==pollId)return;notify('Password aggiornata')}
   else{
    const username=norm(form.elements.username.value);
    if(username!=='dm'&&!/^[a-z]{3,30}$/.test(username)){feedback.textContent='Inserisci il nome del tuo personaggio o DM.';return}
    await api.login(username+'@catalogo.invalid',authPassword(username,pwd));
    if(ticket!==pollId)return;
    sessionKnown=true;view='shared';
    const snapshot=verified(await api.run('read'));
    if(ticket!==pollId)return;
    adopt(snapshot);tab('lists');
    if(!api.persistent)notify('Il browser limita il salvataggio dell’accesso a questa scheda.',4500);
   }
   if(mode==='auth')close();
  }catch(err){
   if(ticket!==pollId)return;
   if(!change&&sessionKnown){if(mode==='auth')close();report(err)}
   else feedback.textContent=change?'Modifica non riuscita. Controlla i requisiti della password o accedi di nuovo.':
    err.code==='invalid_credentials'?'Nome utente o password errati.':err.code==='email_not_confirmed'?'Account da attivare. Contatta il gestore del catalogo.':'Accesso non riuscito. Controlla la connessione e riprova.';
  }finally{pending=false;syncLabel()}
 };
}
async function logout(){
 if(api.type!=='cloud'||pending)return;
 pending=true;forget();sessionKnown=false;accountError='';display();
 try{await api.logout();notify('Disconnessione effettuata')}
 catch{location.reload()}
 finally{pending=false;syncLabel()}
}
async function changeDemo(id){
 if(!demo||pending||!member(id))return;
 forget();api.as(id);adopt(verified(await api.run('read')));tab('lists');notify('Prova locale · '+member(id).short);
}
// Se cambia il giocatore in un'altra scheda, nascondi subito liste e finestre
// del precedente. Ignora anche eventuali risposte arrivate in ritardo.
async function sessionChanged(connected){
 forget();sessionKnown=connected;accountError='';ready=!connected;display();
 if(!connected)return;
 const ticket=pollId;
 try{
  const fresh=verified(await api.run('read'));
  if(ticket===pollId)adopt(fresh);
 }catch(err){if(ticket===pollId){ready=true;report(err)}}
}
async function start(){
 display();
 if(api.type==='disabled'){ready=true;return}
 try{
  sessionKnown=await api.hasSession();ready=true;
  api.watchSession?.(sessionChanged);
  if(sessionKnown)await refresh();else display();
 }catch(err){ready=true;report(err)}
}

function fund(){
 const chosen=normal.filter(x=>assigned(x.id).length),total=chosen.reduce((t,x)=>t+x.price,0);
 modal('fund','Conto dei Senza Nome','<div class="explain"><p>Alla fine della sessione 10 il gruppo dispone di <strong>2.300 Punti del Collezionista</strong>.</p><p>Il valore delle liste è di <strong>'+pdc(total)+'</strong> per '+chosen.length+' oggett'+(chosen.length===1?'o':'i')+', contando una sola volta ogni pezzo anche quando compare in più liste.</p><p>Inserire gli oggetti nelle liste non spende punti. Per i pezzi riservati serve anche il consenso del Collezionista.</p></div><div class="actionrow"><button class="btn" data-act="close">Chiudi</button><button class="btn primary" data-act="budget">Vedi fino a 2.300 PdC</button></div>');
}
function textVersion(){
 const lines=['*I Senza Nome · '+(view==='personal'?(state.me==='dm'?'Lista del DM':'Lista di '+member(state.me).short):'Lista condivisa')+'*'];
 for(const c of people){
  const own=entries.filter(e=>e.who===c.id);
  if(!own.length)continue;
  lines.push('','*'+c.short+'*');
  for(const r of ranks){
   const list=own.filter(e=>e.rank===r);if(!list.length)continue;
   lines.push('_'+rankName(r)+'_');
   list.forEach(e=>{const x=item(e.item);lines.push('• '+x.name+' ('+pdc(x.price)+')')});
  }
 }
 if(!entries.length)lines.push('Nessuna scelta.');
 return lines.join('\n');
}
function textDialog(){
 modal('text','Testo per WhatsApp','<textarea rows="11" readonly aria-label="Riepilogo delle liste"></textarea><div class="actionrow"><button class="btn" data-act="share">Indietro</button><button class="btn primary" data-act="copy">'+ico('copy')+'Copia testo</button></div>');
 $('textarea').value=textVersion();
}
async function copyText(){
 const box=$('textarea');box.focus();box.select();
 try{await navigator.clipboard.writeText(box.value);notify('Riepilogo copiato')}
 catch{let ok=false;try{ok=document.execCommand('copy')}catch{}notify(ok?'Riepilogo copiato':'Testo selezionato. Usa Copia sul dispositivo.')}
}

function download(blob,name){
 const link=document.createElement('a'), url=URL.createObjectURL(blob);
 link.href=url;link.download=name;link.rel='noopener';document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function exportFile(){
 if(!state||view==='others')return;
 download(new Blob([JSON.stringify({version:1,entries},null,2)],{type:'application/json'}),'Liste - '+(view==='shared'?'Senza Nome':member(state.me).short)+'.json');
}
function promptReset(){
 if(view!=='personal')return;
 modal('reset','Svuotare la personale?','<p>Vuoi togliere tutti gli oggetti dalla tua lista personale? La condivisa rimane invariata.</p><div class="actionrow"><button class="btn" data-act="close">Indietro</button><button class="btn primary" data-act="clearLists">Svuota</button></div>');
}
async function readFile(file){
 if(!file||view!=='personal'||!state)return;
 const owner=state.me;
 try{
  if(file.size>18*1024*1024)throw Error('Il file è troppo grande.');
  const raw=(await file.text()).trim();
  const match=raw.match(/<script id="snapshot" type="application\/json">([^<]+)<\/script>/);
  let d;
  try{d=JSON.parse(match?match[1]:raw)}catch{throw Error('Scegli un file JSON o una pagina HTML esportata dal catalogo.')}
  const valid=decode(d);if(view!=='personal'||!state||state.me!==owner)return;
  modal('confirm','Importa le liste','<p>Il file contiene <strong>'+valid.length+(valid.length===1?' scelta':' scelte')+'</strong>. La lista importata sostituirà la tua personale.'+(state.published?' È visibile anche ai compagni.':'')+' Puoi tornare indietro con Annulla.</p><div class="actionrow"><button class="btn" data-act="close">Annulla</button><button class="btn primary" data-act="apply">Importa</button></div>');
  staged=valid;
 }catch(e){notify(e.message||'Il file non è leggibile.',4000)}
}
let tipTarget=null,tipWait=0,drag=null,hold=null,ghost=null,blockClick=0,shift=false;
let hoverZone=null,scrollFrame=0,edgeSpeed=0,lastPos=null,keyboard=false;
function tab(view){
 hideTip();$('main').dataset.view=view;
 $$('[data-tab]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.tab===view)));
}
function hideTip(){
 clearTimeout(tipWait);tip.hidden=true;tipTarget=null;tip.classList.remove('cropped');
}
function showTip(el){
 if(!el||drag||hold||tipTarget===el)return;
 hideTip();tipTarget=el;
 tipWait=setTimeout(()=>{
  if(!el.isConnected||drag||hold||tipTarget!==el)return;
  const c=person(el.dataset.profile),x=item(el.dataset.item||el.dataset.peek);
  if(!c&&!x)return;
  tip.innerHTML=c?profile(c):detail(x,true);tip.hidden=false;
  tip.style.left='0px';tip.style.top='0px';
  const b=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  let left=b.right+12;
  if(left+w>innerWidth-12)left=b.left-12-w;
  let top=b.top+(b.height-h)/2;
  if(left<12){
   left=(b.left+b.right-w)/2;
   top=b.bottom+h+12<innerHeight?b.bottom+10:b.top-h-10;
  }
  tip.style.left=Math.max(12,Math.min(left,innerWidth-w-12))+'px';
  tip.style.top=Math.max(12,Math.min(top,innerHeight-h-12))+'px';
  if(tip.scrollHeight>tip.clientHeight+1)tip.classList.add('cropped');
 },155);
}
const tipSel='[data-item],[data-profile],[data-peek]';
document.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch'||drag||hold)return;
 const target=e.target.closest(tipSel);if(target)showTip(target);
});
document.addEventListener('pointerout',e=>{if(tipTarget&&!tipTarget.contains(e.relatedTarget))hideTip()});
document.addEventListener('focusin',e=>{if(keyboard)showTip(e.target.closest(tipSel))});
document.addEventListener('focusout',hideTip);
document.addEventListener('pointerdown',()=>{keyboard=false;hideTip()},{capture:true});
document.addEventListener('scroll',hideTip,true);
window.addEventListener('resize',hideTip);
// Trascinamento del mouse e pressione prolungata su schermi tattili.
function identify(el){
 if(!writable()||pending||!el||!overlay.hidden||el.draggable!==true)return null;
 const x=item(el.dataset.item);
 return x&&!x.psi?{id:x.id,from:el.dataset.from||null,el}:null;
}
function revealLists(){
 if(!drag||innerWidth>860||drag.startView!=='shop')return;
 document.body.classList.add('receiving');
 $$('[data-tab]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.tab==='lists')));
}
function begin(d,touch,copy){
 hideTip();drag={...d,touch,copy,startView:$('main').dataset.view};
 document.body.classList.add('dragging');d.el.classList.add('source');
 if(touch){
  ghost=document.createElement('div');ghost.className='ghost';ghost.innerHTML=pic(d.id);document.body.append(ghost);
  revealLists();
 }else if(innerWidth<=860)requestAnimationFrame(revealLists);
}
function highlight(z,copy){
 if(hoverZone)hoverZone.classList.remove('highlight','invalid');
 hoverZone=z;
 if(!z||!drag)return;
 const dest=of(drag.id,z.dataset.who);
 const invalid=dest&&(dest.rank===z.dataset.zone||view==='personal'&&(copy||drag.from&&drag.from!==z.dataset.who));
 z.classList.add(invalid?'invalid':'highlight');
}
function at(x,y){return document.elementFromPoint(x,y)?.closest('[data-zone]')||null}
function scrollBoard(){
 scrollFrame=0;if(!drag||!edgeSpeed||!lastPos)return;
 const panel=$('#boardScroll'),prev=panel.scrollTop;panel.scrollTop+=edgeSpeed;
 if(prev!==panel.scrollTop){
  highlight(at(lastPos.x,lastPos.y),lastPos.copy);scrollFrame=requestAnimationFrame(scrollBoard);
 }
}
function edges(x,y,copy){
 const b=$('#boardScroll').getBoundingClientRect();lastPos={x,y,copy};
 edgeSpeed=x>b.left&&x<b.right&&y>b.top-24&&y<b.bottom+24?(y<b.top+40?-7:y>b.bottom-40?7:0):0;
 if(edgeSpeed&&!scrollFrame)scrollFrame=requestAnimationFrame(scrollBoard);
}
function cancelHold(){if(hold)clearTimeout(hold.timer);hold=null}
function endDrag(cancel=false){
 cancelHold();if(!drag)return;
 if(scrollFrame)cancelAnimationFrame(scrollFrame);
 scrollFrame=0;edgeSpeed=0;lastPos=null;
 if(drag.touch)blockClick=Date.now()+350;
 if(document.body.classList.contains('receiving')){
  document.body.classList.remove('receiving');tab(cancel?drag.startView:'lists');
 }
 highlight(null,false);ghost?.remove();ghost=null;
 drag.el.classList.remove('source');document.body.classList.remove('dragging');drag=null;
}
function drop(z,copy){
 const d=drag;endDrag(!z);
 if(d&&z)place(d,z.dataset.who,z.dataset.zone,copy);
}
document.addEventListener('dragstart',e=>{
 const d=identify(e.target.closest('[data-item]'));
 if(drag||hold||!d||!e.dataTransfer){e.preventDefault();return}
 begin(d,false,Boolean(e.shiftKey||shift));
 e.dataTransfer.effectAllowed='copyMove';
 e.dataTransfer.setData('text/plain',item(d.id).name);
});
document.addEventListener('dragover',e=>{
 if(!drag||drag.touch)return;
 e.preventDefault();
 const z=e.target.closest('[data-zone]'),copy=drag.copy||shift||e.shiftKey;
 highlight(z,copy);edges(e.clientX,e.clientY,copy);
 if(e.dataTransfer)e.dataTransfer.dropEffect=z?(copy?'copy':'move'):'none';
});
document.addEventListener('drop',e=>{
 if(!drag||drag.touch)return;
 e.preventDefault();drop(e.target.closest('[data-zone]'),drag.copy||shift||e.shiftKey);
});
document.addEventListener('dragend',()=>{if(!drag?.touch)endDrag(true)});
document.addEventListener('dragleave',e=>{if(drag&&!e.relatedTarget){edgeSpeed=0;highlight(null,false)}});
document.addEventListener('contextmenu',e=>{if((hold||drag?.touch)&&e.target.closest('[data-item]'))e.preventDefault()});
function finger(t){
 if(!ghost)return;
 if(Math.hypot(t.clientX-drag.x,t.clientY-drag.y)>10)drag.moved=true;
 ghost.style.left=t.clientX+'px';ghost.style.top=t.clientY+'px';
 if(drag.moved){highlight(at(t.clientX,t.clientY),drag.copy);edges(t.clientX,t.clientY,drag.copy)}
}
document.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){endDrag(true);return}
 const d=identify(e.target.closest('[data-item]'));if(!d||e.target.closest('[data-remove]'))return;
 const t=e.touches[0];cancelHold();hideTip();
 hold={x:t.clientX,y:t.clientY,timer:setTimeout(()=>{
  hold=null;begin({...d,x:t.clientX,y:t.clientY,moved:false},true,Boolean(e.shiftKey||shift));finger(t);
 },340)};
},{passive:true});
document.addEventListener('touchmove',e=>{
 const t=e.touches[0];if(!t)return;
 if(hold&&Math.hypot(t.clientX-hold.x,t.clientY-hold.y)>9)cancelHold();
 if(!drag?.touch)return;
 if(e.cancelable)e.preventDefault();finger(t);
},{passive:false});
document.addEventListener('touchend',e=>{
 cancelHold();if(!drag?.touch)return;
 if(e.cancelable)e.preventDefault();
 const t=e.changedTouches[0];if(t)finger(t);
 if(!drag.moved){endDrag(true);return}
 drop(t?at(t.clientX,t.clientY):hoverZone,drag.copy||e.shiftKey);
},{passive:false});
document.addEventListener('touchcancel',()=>endDrag(true));
window.addEventListener('blur',()=>{shift=false;hideTip();endDrag(true)});
document.addEventListener('keydown',e=>{
 keyboard=true;if(e.key==='Shift')shift=true;
 if(e.key==='Escape'){
  if(drag||hold)endDrag(true);
  else if(!overlay.hidden)back();
  else if(!tip.hidden)hideTip();
  else if(!$('#filters').hidden)toggleFilters();
  return;
 }
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey&&!e.target.matches('input,textarea')&&(overlay.hidden||mode==='item'&&!current.psi)){
  e.preventDefault();undo();updateAssign();
 }
 if(e.key==='Tab'&&!overlay.hidden){
  const buttons=Array.from(dialog.querySelectorAll('button:not(:disabled),input,textarea,select'));
  const first=buttons[0],last=buttons[buttons.length-1];
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog)){e.preventDefault();last?.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
 }
});
document.addEventListener('keyup',e=>{if(e.key==='Shift')shift=false});
function toggleFilters(){
 const f=$('#filters');f.hidden=!f.hidden;$('#filterButton').setAttribute('aria-expanded',String(!f.hidden));hideTip();
}
function perform(act){
 switch(act){
 case 'close':close();break;
 case 'back':back();break;
 case 'help':help();break;
 case 'psy':psy();break;
 case 'filters':toggleFilters();break;
 case 'clear':clearFilters();break;
 case 'undo':undo();updateAssign();break;
 case 'fund':fund();break;
 case 'budget':close();clearFilters();$('#avail').value='fund';renderStock(true);tab('shop');if($('#filters').hidden)toggleFilters();break;
 case 'share':share();break;
 case 'account':account();break;
 case 'password':authForm(true);break;
 case 'logout':logout();break;
 case 'visibility':visibility();break;
 case 'publishList':publish(true);break;
 case 'hideList':publish(false);break;
 case 'mail':mail();break;
 case 'personal':close();switchView('personal');break;
 case 'refresh':if(mode==='account')close();refresh(true);break;
 case 'json':exportFile();break;
 case 'text':textDialog();break;
 case 'copy':copyText();break;
 case 'zoom':zoom();break;
 case 'reset':promptReset();break;
 case 'clearLists':commit([],'Liste svuotate');close();break;
 case 'import':$('#file').value='';$('#file').click();break;
 case 'apply':if(staged){commit(staged,'Liste importate');close();tab('lists')}break;
 }
}
document.addEventListener('click',e=>{
 if(Date.now()<blockClick||drag){e.preventDefault();return}
 hideTip();
 const el=e.target;
 if(el===overlay){back();return}
 const btn=el.closest('button'),data=btn?.dataset||{};
 if(btn?.disabled)return;
 if(pending&&!['close','help'].includes(data.act)&&!data.tab&&!data.item){notify('Attendi il salvataggio in corso.');return}
 if(data.act){perform(data.act);return}
 if(data.viewMode){switchView(data.viewMode);return}
 if(data.author){switchView('others',data.author);return}
 if(data.as){changeDemo(data.as);return}
 if(data.decision){resolve(data.id,data.decision);return}
 if(data.letter){readLetter(data.letter);return}
 if(data.tab){tab(data.tab);return}
 if(data.profile){modal('profile',data.profile==='tutti'?'Lista condivisa':'Personaggio',profile(person(data.profile)));return}
 if(data.item){
  if(el.closest('[data-remove]')&&data.from)remove(+data.item,data.from);
  else openItem(+data.item);
  return;
 }
 if(data.tag){
  if(selectedTags.has(data.tag))selectedTags.delete(data.tag);else selectedTags.add(data.tag);
  btn.setAttribute('aria-pressed',String(selectedTags.has(data.tag)));renderStock(true);return;
 }
 if(data.assign){choose(current.id,data.assign,data.rank);return}
 if(data.pick){close();choose(+data.pick,data.who,data.rank);return}
 const z=el.closest('[data-zone]');if(z)picker(z.dataset.who,z.dataset.zone);
});
$('#file').addEventListener('change',e=>readFile(e.target.files[0]));
$('#query').addEventListener('input',()=>renderStock(true));
['#att','#tier','#avail','#sort'].forEach(s=>$(s).addEventListener('change',()=>renderStock(true)));
$$('[data-icon]').forEach(el=>{el.outerHTML=ico(el.dataset.icon)});
$$('[data-pic]').forEach(el=>el.src=src(el.dataset.pic));
$('.mural').style.backgroundImage='url("'+src('banner')+'")';
$('#psyCount').textContent=psionics.length;
$('#tier').insertAdjacentHTML('beforeend',[...new Set(normal.map(x=>x.tier))].map(s=>'<option>'+s+'</option>').join(''));
$('#tagFilters').innerHTML=tags.map(t=>'<button data-tag="'+t+'" aria-pressed="false">'+t+'</button>').join('');
function poll(){
 if(ready&&sessionKnown&&(state||offline)&&document.visibilityState!=='hidden'&&!pending&&!drag&&!hold)refresh();
}
setInterval(poll,15000);
document.addEventListener('visibilitychange',poll);
window.addEventListener('online',poll);
window.addEventListener('focus',poll);
if(demo)window.addEventListener('storage',e=>{if(e.key==='senzanome:simulazione:v1')poll()});
start();
})();
