'use strict';
// Una sola applicazione e una sola sessione. L'inventario non scrive nelle liste.
window.iniziaInventario=function({api,ico,html,pic,src,person,member,accounts,download,norm,modal,close,dialog,tab,hideTip,report,notify,user,ready,mode,blocked}){
 const find=s=>document.querySelector(s), root=find('#inventoryPage'),main=find('main'), app=find('#app');
 const brand=find('.identity>div'), oldBrand=brand.innerHTML, title=document.title;
 const baseTitle=title.startsWith('Prova locale')?'Prova locale · ':'';
 const selectedPage=()=>/^#(?:inventario|wiki)(?:\/|$)/.test(location.hash), active=()=>!root.hidden;
 const comments=window.iniziaCommentiWiki({root,api,user,member,accounts,download,report,pic,html,ico,modal,close,dialog,mode});
 const wiki=window.iniziaWiki({root,html,ico,src,norm,modal,close,dialog,mode,comments,api,report,reload});
 const bags=window.iniziaBagagli({root,api,user,html,pic,member,ico,norm,modal,close,dialog,mode,notify,report,download,blocked,revealSelection});
 let isWiki=false,personal='';
 const categories={tutto:'Tutto',reperti:'Reperti',borse:'Borse',documenti:'Documenti'};
 const icons={
  tutto:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  reperti:'<path d="m2 9 5-6h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6-4 12"/>',
  documenti:'<path d="M6 4h13a2 2 0 0 1 2 2v3h-4V6a2 2 0 1 1 4 0M17 8v11a2 2 0 0 1-2 2H5M6 17V4a2 2 0 0 0-2 2v3h2M3 17h10c0 3 0 4 2 4H5c-2 0-2-2-2-4zM9 9h5m-5 4h4"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1"/>',
  unknown:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.6 1-2 1.5-2 2.8m0 3v.1"/>',
  minus:'<path d="M5 12h14"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  map:'<path d="m2 5 7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16"/>',
  points:'<path d="m12 2 9 10-9 10-9-10zM12 2v20M3 12l9-4 9 4-9 4z"/>'
 };
 const icon=k=>icons[k]?'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>':ico(k==='borse'?'bag':k);
 const number=new Intl.NumberFormat('it-IT',{useGrouping:'always'});
 const currency=(val,key)=>{
  if(key==='points')return number.format(val)+' PdC';
  const rest=val%10, gold=Math.floor(val/10);
  return [gold||!rest?number.format(gold)+' mo':'',rest?rest+' ma':''].filter(Boolean).join(' ');
 };
 const date=d=>new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d));
 const names={gold:'Fondo comune',points:'Conto del Collezionista'};
 const total=key=>data[key].reduce((sum,m)=>sum+m.amount,0);
 const owner=x=>x.keeper?person(x.keeper)?.short:null;
 const byId=id=>data.items.find(x=>x.id===id);
 const mobile=()=>window.innerWidth<=930;
 const sprite=(art,cls='')=>'<span aria-hidden="true" class="invSprite '+cls+'" style="background-position:'+((art%4)*100/3)+'% '+(Math.floor(art/4)*50)+'%"></span>';
 const link=(action,label,title='')=>'<button class="invLink" data-inv="'+action+'">'+icon(action==='map'?'map':action==='catalog'?'book':action==='gold'?'coin':action==='points'?'points':'bag')+'<span>'+html(label)+(title?'<small>'+html(title)+'</small>':'')+'</span>'+icon('arrow')+'</button>';
 let data=null,ticket=0,loading=false,failed=false,viewer=null,category='tutto',keeper='',query='',layout='grid',selected=null,filtered=[],zoom=1;
 const artUrl=name=>'url("'+src(name)+'")';
 app.style.setProperty('--invScene',artUrl('porto'));
 document.documentElement.style.setProperty('--invSheet',artUrl('oggetti'));

 function reset(navigating=false){
  ticket++;loading=false;failed=false;viewer=null;data=null;
  category='tutto';keeper='';query='';selected=null;filtered=[];zoom=1;
  wiki.reset(navigating);bags.reset(navigating);root.replaceChildren();
  if(mode().startsWith('inv'))close();
 }
 function catalog(which='shop'){
  if(mode())close();
  tab(which);
  if(location.hash!=='#catalogo')location.hash='#catalogo';
  route();
 }
 function route(){
  const show=selectedPage(),toWiki=show&&location.hash.startsWith('#wiki');
  const sub=/^#inventario\/(mio|compagni|richieste)$/.exec(location.hash)?.[1]||'';
  if(active()!==show||isWiki!==toWiki||sub!==personal){
   hideTip();if(mode())close();reset(true);
   isWiki=toWiki;personal=sub;
   root.hidden=!show;main.hidden=show;app.classList.toggle('isInventory',show);
   root.classList.toggle('wikiPage',isWiki);
   root.setAttribute('aria-label',isWiki?'Wiki della campagna':personal?'Inventari personali':'Inventario del gruppo');
   brand.innerHTML=show?'<h1>I Senza Nome</h1>':oldBrand;
   document.title=show?baseTitle+(isWiki?'Wiki':'Inventario')+' · I Senza Nome':title;
   find('.switch [data-inv=open]').setAttribute('aria-pressed',String(show&&!isWiki));
   find('.switch [data-inv=wiki]').setAttribute('aria-pressed',String(isWiki));
   document.querySelectorAll('.invNav a').forEach(el=>{
    if(el.hash===(isWiki?'#wiki':show?'#inventario':'#catalogo'))el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
   });
   tab(main.dataset.view);
   root.scrollTop=0;
  }
  if(isWiki&&data){wiki.route();return}
  sync();
 }
 function message(text,button=''){
  root.innerHTML='<div class="invGate">'+pic('tutti')+'<h2>'+(isWiki?'Wiki':'Inventario')+' dei Senza Nome</h2><p>'+html(text)+'</p>'+button+'</div>';
 }
 function sync(){
  if(!active())return;
  if(!user()){
   if(data||loading||viewer)reset();
   message(ready()?'Accedi con il tuo profilo per consultare '+(isWiki?'la wiki.':'i beni del gruppo.'):'Verifica dell’accesso…','<button class="btn primary" data-act="account">Accedi</button>');
   return;
  }
  if(viewer&&viewer!==user())reset();
  if(personal){viewer=user();bags.start(personal);return}
  if(!data&&!loading&&!failed)load();
 }
 async function load(){
  const id=++ticket;
  viewer=user();loading=true;failed=false;message(isWiki?'Apertura della wiki…':'Apertura del registro…');
  try{
   const fresh=isWiki?(api.type==='demo'?window.WIKI_LOCALE:await api.wiki()):
    (api.type==='demo'?window.INVENTARIO_LOCALE:await api.inventory());
   if(id!==ticket||!active()||viewer!==user())return;
   if(isWiki){wiki.start(fresh);data=fresh;return}
   if(!fresh||!Array.isArray(fresh.items)||!Array.isArray(fresh.gold)||!Array.isArray(fresh.points)||
      !fresh.items.every(x=>/^[a-z0-9_-]+$/.test(x.id)&&Number.isInteger(x.art)&&x.art>=0&&x.art<12&&Object.hasOwn(categories,x.category)))throw Error();
   data=fresh;build();
  }catch(err){
   if(id!==ticket)return;
   if(['SESSION','PT403','DENIED'].includes(err.code)){report(err);return}
   failed=true;data=null;
   message((isWiki?'La wiki':'Il registro')+' non è disponibile. Puoi continuare a usare il catalogo.','<button class="btn" data-inv="retry">Riprova</button>');
  }finally{if(id===ticket)loading=false}
 }
 function fund(key){
  const money=key==='gold';
  const art=money?sprite(11):'<span class="invGem">'+icon('points')+'</span>';
  return '<button class="invFund '+key+'" data-inv="'+key+'" title="Vedi i movimenti" aria-haspopup="dialog">'+art+'<span><small>'+names[key]+'</small><b>'+currency(total(key),key)+'</b></span>'+icon('arrow')+'</button>';
 }
 function build(){
  const keepers=[...new Set(data.items.map(owner).filter(Boolean))].sort();
  root.innerHTML='<div class="invScape"><div class="invWidth"><div class="invYear">'+html(data.era)+'</div><h2>Inventario</h2>'+
   '<div class="invUpdated">'+icon('calendar')+'Sessione '+html(data.session)+' <i></i> '+html(date(data.updated))+'</div>'+
   '<div class="invWallet">'+fund('gold')+fund('points')+'</div></div></div>'+bags.nav('gruppo')+
   '<div class="invWidth invBody"><div class="invToolbar"><nav aria-label="Categorie dell’inventario">'+Object.entries(categories).map(([k,name])=>
    '<button data-inv="filter" data-category="'+k+'" aria-pressed="'+(k===category)+'">'+icon(k)+name+'<span>'+data.items.filter(x=>k==='tutto'||x.category===k).length+'</span></button>').join('')+
   '</nav><div class="invTools"><label>'+icon('search')+'<input id="invSearch" type="search" autocomplete="off" placeholder="Cerca nell’inventario" aria-label="Cerca nell’inventario"></label>'+
   '<label><select aria-label="Filtra per custode" id="invKeeper"><option value="">Tutti i custodi</option>'+keepers.map(x=>'<option>'+html(x)+'</option>').join('')+'<option value="unknown">Non indicato</option></select></label>'+
   '<div class="invLayout">'+['grid','list'].map((l,i)=>'<button data-inv="'+l+'" aria-pressed="'+(layout===l)+'" aria-label="'+(i?'Vista elenco':'Vista griglia')+'" title="'+(i?'Elenco':'Griglia')+'">'+icon(i?'list':'tutto')+'</button>').join('')+'</div></div></div>'+
   '<div class="invSplit"><div id="invGoods"></div><aside id="invInspector" aria-label="Scheda del bene" aria-live="polite"></aside></div></div>';
  find('#invSearch').addEventListener('input',e=>{query=e.target.value;render()});
  find('#invKeeper').addEventListener('change',e=>{keeper=e.target.value;render()});
  render();
 }
 function custody(x){
  const who=owner(x);
  if(!who)return '<span class="invHolder">'+icon('group')+'Del gruppo</span>';
  return '<span class="invHolder">'+pic(x.keeper)+html(who)+(x.uncertain?'<span class="invMaybe" title="Custodia da confermare">'+icon('unknown')+'<span>Da confermare</span></span>':'')+'</span>';
 }
 function tile(x){
  const quantity=x.qty==='Ignota'?'?':x.qty;
  return '<button class="invTile" data-inv="select" data-id="'+x.id+'" aria-pressed="'+(selected===x.id)+'">'+
   '<span class="invIllustration">'+sprite(x.art)+'</span><span class="invQty" title="Quantità" aria-label="Quantità '+html(x.qty)+'">'+(typeof x.qty==='number'?'× ':'')+html(quantity)+'</span>'+
   '<span class="invItemName">'+html(x.name)+'</span><span class="invKind">'+html(x.kind)+'</span>'+custody(x)+'</button>';
 }
 function render(){
  const words=norm(query).split(' ');
  filtered=data.items.filter(x=>(category==='tutto'||category===x.category)&&(!keeper||(owner(x)||'unknown')===keeper)&&
   words.every(w=>norm([x.name,x.kind,x.category,x.summary,x.detail,owner(x),x.session?'Sessione '+x.session:''].join(' ')).includes(w)));
  if(!filtered.some(x=>x.id===selected))selected=filtered[0]?.id;
  const goods=find('#invGoods');
  goods.className='invGoods '+layout;
  goods.innerHTML=filtered.length?filtered.map(tile).join(''):'<div class="invNothing"><p>Nessun oggetto corrisponde alla ricerca.</p><button class="btn" data-inv="clear">Azzera filtri</button></div>';
  find('.invSplit').classList.toggle('nothing',!filtered.length);
  root.querySelectorAll('[data-category]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.category===category)));
  root.querySelectorAll('.invLayout button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.inv===layout)));
  inspect();
 }
 function clear(){
  category='tutto';keeper=query='';
  find('#invSearch').value=find('#invKeeper').value='';
 }
 function description(x){
  let links='';
  if(x.bag&&byId(x.bag))links+=link('item-'+x.bag,byId(x.bag).name,x.uncertain?'Collocazione da confermare':'Contenitore');
  for(const other of data.items.filter(y=>y.bag===x.id))links+=link('item-'+other.id,other.name,other.uncertain?'Contenuto da confermare':'Contenuto');
  if(x.id==='mappa'&&data.map)links+=link('map','Apri la mappa');
  if(x.id==='catalogo')links+=link('catalog','Sfoglia il catalogo');
  if(x.id==='ricevuta')links+=link('points','Movimenti del conto');
  const pagination=filtered.length>1?'<div class="invCycle"><button data-inv="prev" aria-label="Oggetto precedente">'+icon('arrow')+'</button><button data-inv="next" aria-label="Oggetto successivo">'+icon('arrow')+'</button></div>':'';
  return '<div class="invDetailHead"><div class="invEyebrow">'+icon(x.category)+html(x.kind)+'</div>'+pagination+'</div>'+
   '<button class="invLarge" data-inv="enlarge" aria-label="Ingrandisci illustrazione">'+sprite(x.art)+icon('zoom')+'</button>'+
   '<div class="invSheetText"><h3>'+html(x.name)+'</h3><div class="invTraits"><span>Quantità <b>'+html(x.qty)+'</b></span>'+
   (x.session?'<span>Sessione <b>'+html(x.session)+'</b></span>':'')+'</div>'+
   '<div class="invKeeperRow"><span>Custode</span>'+(owner(x)?custody(x):'<span>Non indicato</span>')+'</div>'+
   '<p>'+html(x.summary)+'</p><p>'+html(x.detail)+'</p>'+links+'</div>';
 }
 function inspect(popup=false){
  const x=byId(selected), panel=find('#invInspector');
  panel.innerHTML=x?description(x):'';
  panel.scrollTop=0;
  if(x&&popup)modal('invItem','Dettagli',description(x),'invItem');
 }
 function select(id,popup){
  if(!byId(id))return;
  selected=id;
  if(!filtered.some(x=>x.id===id)){clear();render()}
  else root.querySelectorAll('.invTile').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.id===id)));
  inspect(popup);
  if(!popup)revealSelection();
 }
 function revealSelection(){
  const tile=root.querySelector('.invTile[aria-pressed=true]');
  if(!tile)return;
  const rect=tile.getBoundingClientRect(),top=root.getBoundingClientRect().top;
  if(rect.top<top||rect.bottom>window.innerHeight){tile.scrollIntoView?.({block:'nearest'});return}
  if(find('#invInspector').getBoundingClientRect().bottom<=window.innerHeight)return;
  const shift=find('.invSplit').getBoundingClientRect().top-top-16;
  if(shift>0)root.scrollBy?.({top:shift,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 }
 function ledger(key){
  let rolling=0;
  const rows=data[key].map(m=>{
   rolling+=m.amount;
   return '<div class="invMove"><small>S'+html(m.session)+'</small><span>'+html(m.label)+'</span><b class="'+(m.amount<0?'minus':'plus')+'">'+(m.amount<0?'−':'+')+currency(Math.abs(m.amount),key)+'</b><span>'+currency(rolling,key)+'</span></div>';
  });
  const point=key==='points';
  modal('invLedger',names[key],'<div class="invLedgerHead '+key+'">'+(point?icon('points'):sprite(11))+'<div><small>Saldo attuale</small><strong>'+currency(total(key),key)+'</strong></div>'+
    '<button class="btn" data-inv="'+(point?'gold':'points')+'">'+(point?'Fondo comune':'Conto PdC')+icon('arrow')+'</button></div>'+
    '<div class="invMove heads"><small>Ses.</small><span>Movimento</span><span>Importo</span><span>Saldo</span></div>'+rows.join('')+
    (point?link('catalog','Sfoglia il catalogo'):'<p class="invFoot">Il fondo comune è custodito da Shinkei. Una moneta d’oro vale dieci monete d’argento.</p>'),'invLedger');
 }
 function enlarge(map=false){
  const x=byId(selected);
  if(map&&x.id==='mappa'&&/^data:image\/(?:webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(data.map||'')){
   zoom=1;
   modal('invMap',x.name,'<div class="invMapTools"><button data-inv="less" aria-label="Riduci">'+icon('minus')+'</button><button data-inv="fit">100%</button><button data-inv="more" aria-label="Aumenta">'+icon('plus')+'</button></div>'+
    '<div class="invMapView" tabindex="0"><img alt="Carta di Lumerys" src="'+data.map+'"></div>','invMap',mobile()?'back':'');
   scale(1);
  }else modal('invArt',x.name,sprite(x.art),'invArt',mobile()?'back':'');
 }
 function scale(z){
  const box=find('.invMapView'),img=box.querySelector('img');
  const scaleFactor=z/zoom;zoom=z;
  const left=(box.scrollLeft+box.clientWidth/2)*scaleFactor-box.clientWidth/2;
  const top=(box.scrollTop+box.clientHeight/2)*scaleFactor-box.clientHeight/2;
  img.style.width='min('+(zoom*100)+'%, '+(zoom*49)+'dvh)';
  box.scrollLeft=left;box.scrollTop=top;
  find('[data-inv=fit]').textContent=(100*z)+'%';
  find('[data-inv=less]').disabled=z<=1;find('[data-inv=more]').disabled=z>=4;
 }
 function reload(){
  if(!active()||!user()||loading)return;
  if(personal&&viewer===user()){bags.reload();return}
  reset(true);sync();
 }
 function back(page){
  if(bags.back(page))return true;
  if(mobile()&&['invMap','invArt'].includes(page)&&data){inspect(true);return true}
  return false;
 }
 function help(){
  if(isWiki){modal('invHelp','Wiki della campagna','<div class="explain"><p>Cerca un nome o una frase nelle voci e nelle pagine dei dossier. Dall’indice puoi anche scegliere una categoria o limitare la ricerca alle sessioni o ai dossier.</p><p>I nomi sottolineati aprono le voci corrispondenti. Nelle biografie puoi seguire i legami fra i personaggi e ingrandire illustrazioni e documenti. In fondo alle voci trovi le sessioni o le pagine di riferimento. La biblioteca raccoglie le trascrizioni delle guide per il gruppo.</p><p>Usa <strong>Commenti</strong> in alto nella voce per proporre una correzione o aggiungere un ricordo. Con <strong>Allega immagini</strong> puoi inviare fino a quattro foto anche senza testo. Il browser le converte in WebP. Apri una miniatura per ingrandirla o scaricarla. Puoi modificare ed eliminare i tuoi commenti e gli allegati. Nel menu della wiki, <strong>Commenti</strong> raccoglie tutte le note per la revisione e permette di scaricarle in un file di testo.</p></div>');return}
  modal('invHelp','Inventari','<div class="explain"><p>Il registro del gruppo è in sola lettura. Seleziona un oggetto per vedere chi lo custodisce o apri un conto per consultarne i movimenti.</p><p>In <strong>Il mio</strong> puoi inserire oggetti, caricare immagini e aggiornare le monete. Il tuo inventario nasce privato. Se lo pubblichi, i compagni e il DM possono consultarlo. Puoi renderlo di nuovo privato in qualsiasi momento.</p><p>In <strong>Richieste</strong> puoi inviare foto o appunti per far trascrivere il tuo inventario e seguire le illustrazioni richieste dalla scheda di un oggetto. Questi materiali sono riservati a te e a chi prepara gli aggiornamenti. L’elaborazione avviene al prossimo rilascio, dopo una verifica.</p></div>');
 }
 document.addEventListener('click',e=>{
  const nav=e.target.closest('.invNav a,.piNav a');
  if(active()&&nav&&nav.hash===location.hash&&!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault();root.scrollTop=0;return;
  }
  const btn=e.target.closest('[data-inv]');
  if(!btn||blocked())return;
  const command=btn.dataset.inv;
  if(command==='wiki'||command==='open'){
   const next=command==='wiki'?'#wiki':'#inventario';
   if(location.hash===next){root.scrollTop=0;return}
   location.hash=next;route();return;
  }
  if(!active())return;
  if(command==='retry'){load();return}
  if(!data)return;
  switch(command){
   case 'catalog':catalog();break;
   case 'gold':case 'points':ledger(command);break;
   case 'filter':category=btn.dataset.category;render();break;
   case 'clear':clear();render();break;
   case 'list':case 'grid':layout=command;render();break;
   case 'select':select(btn.dataset.id,mobile());break;
   case 'prev':case 'next':{
    const index=filtered.findIndex(x=>x.id===selected)+(command==='next'?1:-1);
    const wasOpen=mode()==='invItem';
    select(filtered[(index+filtered.length)%filtered.length].id,wasOpen);
    (wasOpen?dialog:find('#invInspector')).querySelector('[data-inv="'+command+'"]')?.focus({preventScroll:true});
    break;
   }
   case 'map':enlarge(true);break;
   case 'enlarge':enlarge();break;
   case 'less':case 'more':case 'fit':scale(command==='fit'?1:Math.max(1,Math.min(4,zoom+(command==='more'?0.5:-0.5))));break;
   default:if(command.startsWith('item-'))select(command.slice(5),mode()==='invItem');
  }
 });
 window.addEventListener('hashchange',route);
 queueMicrotask(route);
 return {sync,active,reset,back,catalog,help,reload};
};

