'use strict';
// L'archivio viene fornito solo dopo l'accesso, oppure dal file di prova offline.
window.iniziaWiki=function({root,html,ico,src,norm,modal,close,dialog,mode,comments,api,report,reload}){
 const categories=['Sessioni','Personaggi','Luoghi','Fazioni','Creature','Oggetti','Tradizioni','Divinità'];
 const paths={
  indice:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  Luoghi:'<path d="M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16"/>',
  Fazioni:'<path d="M5 22V3m0 1c6-5 8 4 15 0v10c-6 4-9-5-15 0"/>',
  Creature:'<path d="M8 13c-3 3-6 6-2 8 2 1 4-1 6-1s4 2 6 1c4-2 1-5-2-8-2-3-6-3-8 0Z"/><ellipse cx="4" cy="10" rx="1.7" ry="2.5"/><ellipse cx="9" cy="5.5" rx="1.7" ry="2.5"/><ellipse cx="15" cy="5.5" rx="1.7" ry="2.5"/><ellipse cx="20" cy="10" rx="1.7" ry="2.5"/>',
  Tradizioni:'<path d="M3 21 17 7m-5 9H8V9l6-6a5 5 0 0 1 7 7l-4 4h-5m5 0-5 2"/>',
  Divinità:'<path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="4"/>',
  next:'<path d="M4 12h16m-7-7 7 7-7 7"/>',chev:'<path d="m9 6 6 6-6 6"/>'
 };
 const icon=k=>paths[k]?'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>':ico(({Sessioni:'book',Personaggi:'group',Oggetti:'crystal'})[k]||k);
 const $=q=>root.querySelector(q);
 const label=id=>'Sessione '+id.slice(1).replace('-','.');
 const origin=e=>e.scope==='sessioni'?'Sessioni':books.get(e.sources[0].split(':')[0]).title;
 const categoryHref=c=>'#wiki/c/'+norm(c);
 const bookHref=(b,p=b.first)=>'#wiki/fonte/'+b.id+'/'+p;
 const portraits={shinkei:'shinkei',arwen:'arwen',tharok:'tharok',greytsch:'greytsch',bennson:'benn',rowan:'rowan',collezionista:'dm',senzanome:'tutti'};
 const plates={'echi-oscuri':'echi','gilda-avventurieri':'gilda','regno-di-nessuno':'nessuno',s1:'mastino',s2:'mastino',s4:'velociraptor',s5:'tirannosauro',s6:'deinonychus',s7:'caelith',s9:'barbarossa'};
 const image=(key,cls='')=>'<img data-wpic="'+html(key)+'" alt="" class="'+cls+'" decoding="async">';
 const hasArt=id=>Object.hasOwn(data.art,id)||Object.hasOwn(portraits,id);
 const interpreted=key=>data.interpretedArt?.includes(key);
 const artNote=id=>'<small class="wkArtNote" id="'+id+'">Interpretazione grafica basata sulla descrizione del Pantheon. I dossier non includono un’illustrazione ufficiale.</small>';
 // In memoria solo per questo account e questa edizione. Il file offline ha già tutte le tavole.
 const stored=new Map();
 const validImage=v=>typeof v==='string'&&/^data:image\/(?:jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(v);
 let edition=null,loader=null;
 function loadPictures(version){
  const pending=new Set(),busy=new Set();
  let stopped=false,scheduled=false,requests=0;
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(changes=>{
   for(const {target,isIntersecting} of changes){
    if(isIntersecting){observer.unobserve(target);enqueue(target)}
   }
  },{rootMargin:'180px 0px'}):null;
  function enqueue(img){
   if(stopped||!img.isConnected||img.hasAttribute('src'))return;
   const key=img.dataset.wpic;
   if(stored.has(key)){img.src=stored.get(key);return}
   pending.add(img);
   if(!scheduled){scheduled=true;queueMicrotask(pump)}
  }
  function pump(){
   scheduled=false;
   if(stopped)return;
   for(const img of pending)if(!img.isConnected)pending.delete(img);
   const keys=[...new Set([...pending].map(img=>img.dataset.wpic))].filter(k=>!busy.has(k));
   while(requests<2&&keys.length)fetchBatch(keys.splice(0,6));
  }
  function problem(container,changed){
   if(container.querySelector('.wkRetry'))return;
   const button=document.createElement('button');
   button.className='wkRetry wkControl';
   button.textContent=changed?'Nuova versione disponibile · Ricarica la wiki':'Riprova a caricare le immagini';
   button.onclick=()=>{
    if(changed){reload();return}
    button.remove();illustrate(container===root?root:dialog);
   };
   (container===root?$('#wkContent'):container.querySelector('.wkStage'))?.prepend(button);
  }
  async function fetchBatch(keys){
   requests++;
   for(const k of keys)busy.add(k);
   let result,changed=false;
   try{result=await api.wikiArt(version,keys)}
   catch(err){
    if(stopped)return;
    if(['SESSION','DENIED','PT403','PGRST301','PGRST303'].includes(err.code)){report(err);return}
    changed=err.code==='PT409';
   }
   if(stopped)return;
   requests--;
   for(const key of keys){
    busy.delete(key);
    const url=result?.[key],ok=validImage(url);
    if(ok){
     stored.set(key,url);
     if(stored.size>48)stored.delete(stored.keys().next().value);
    }
    for(const img of pending){
     if(img.dataset.wpic!==key)continue;
     pending.delete(img);
     if(!img.isConnected)continue;
     if(ok)img.src=url;
     else problem(dialog.contains(img)?dialog:root,changed);
    }
   }
   pump();
  }
  return {
   watch(img){
    if(observer&&!img.closest('.wkStage,.wkPanorama'))observer.observe(img);
    else enqueue(img);
   },
   disconnect(){observer?.disconnect()},
   stop(){stopped=true;observer?.disconnect();pending.clear()}
  };
 }
 function illustrate(el){
  // Quando cambia la pagina o la ricerca, smetti di osservare le vecchie miniature.
  if(loader&&el!==dialog){loader.disconnect();el=root}
  for(const img of el.querySelectorAll('img[data-wpic]:not([src])')){
   const k=img.dataset.wpic;
   if(img.closest('.wkPrint,.wkThumb'))img.loading='lazy';
   if(Object.hasOwn(portraits,k))img.src=src(portraits[k]);
   else if(!hasArt(k))img.remove();
   else if(!loader)img.src=data.art[k];
   else if(stored.has(k))img.src=stored.get(k);
   else loader.watch(img);
  }
 }
 let data,entries,books,all,sessions,pages,query='',scope='',limit=24,searchFrom='#wiki',lastHash='',returnTo='';
 function reset(navigating=false){
  loader?.stop();loader=null;
  if(!navigating){stored.clear();edition=null}
  comments.reset();
  if(mode()==='invWikiArt')close();
  if(data)root.replaceChildren();
  data=entries=books=all=sessions=pages=null;
  activeGallery=[];albums=null;
  scope=query=lastHash=returnTo='';limit=24;searchFrom='#wiki';
 }
 function start(fresh){
  const remote=api.type==='cloud';
  if(!Array.isArray(fresh?.entries)||!Array.isArray(fresh.books)||!fresh.art||
    (remote?typeof fresh.artVersion!=='string'||!fresh.artVersion||!Object.values(fresh.art).every(v=>v===null):!Object.values(fresh.art).every(validImage))||
    ![...fresh.entries,...fresh.books].every(e=>/^[a-z0-9-]+$/.test(e.id)))throw Error('Archivio non valido');
  if(edition!==fresh.artVersion)stored.clear();
  edition=fresh.artVersion;
  loader?.stop();
  loader=remote?loadPictures(edition):null;
  data=fresh;
  books=new Map(data.books.map(b=>[b.id,b]));
  entries=new Map(data.entries.map(e=>[e.id,e]));
  sessions=data.entries.filter(e=>e.category==='Sessioni');
  const index=(title,body,more)=>{
   const name=norm(title),content=norm(body);
   return {name,body,content,terms:[name,content,norm(more)].join(' ')};
  };
  const captions=pics=>(pics||[]).map(([,caption])=>caption).join(' ');
  all=data.entries.map(e=>({e,...index((e.category==='Sessioni'?label(e.id)+' ':'')+e.title,
   [e.intro,...e.sections.flatMap(s=>[s.title,s.text,...(s.forms||[]).flat()])].join(' '),
   [e.category,origin(e),e.profile?.role,captions(e.tavole),captions(e.profile?.gallery),...(aliases[e.id]||[])].join(' '))}));
  pages=data.books.flatMap(b=>b.pages.map((t,i)=>({b,p:b.first+i,...index(b.title,t,b.sub+' '+captions(b.tavole?.[b.first+i]))})));
  comments.start(data,label);
  route();
 }
 const link=(href,txt,cls='wkMore')=>'<a class="'+cls+'" href="'+html(href)+'">'+html(txt)+icon('next')+'</a>';
 const head=(title,right='')=>'<div class="wkHead"><h3>'+html(title)+'</h3>'+right+'</div>';
 function header(home){
  return '<div class="wkHero'+(home?'':' wkMini')+'">'+image('eldrakar','wkPanorama')+'<div class="wkWidth">'+
   (home?'<div class="wkOver">Wiki dei Senza Nome</div><h2>Cronache di Elaris</h2>':'<a class="wkUp" href="#wiki">'+icon('back')+'Cronache di Elaris</a>')+
   '<div class="wkFinder">'+ico('search')+'<input id="wkQuery" type="search" aria-label="Cerca nella wiki" autocomplete="off" spellcheck="false" maxlength="120" placeholder="Cerca tra voci, sessioni e dossier…" value="'+html(query)+'">'+
   '<button data-wclear aria-label="Cancella ricerca" '+(query?'':'hidden')+'>'+ico('x')+'</button></div></div></div>';
 }
 function nav(active){
  const item=(key,href,text,count)=>'<a href="'+href+'"'+(active===key?' aria-current="page"':'')+'>'+icon(key)+html(text)+(count?'<small>'+count+'</small>':'')+'</a>';
  return '<nav class="wkNav" aria-label="Esplora la wiki"><div class="wkOver">Esplora</div>'+
   item('indice','#wiki','Panoramica')+item('bookmark','#wiki/voci','Tutte le voci',entries.size)+
   comments.nav(active==='commenti')+
   categories.map(c=>item(c,categoryHref(c),c,all.filter(x=>x.e.category===c).length)).join('')+
   item('library','#wiki/fonti','Biblioteca',books.size)+'</nav>';
 }
 function cover(b){
  const key=b.id==='miralune'?'atl-miralune':b.id;
  return '<a class="wkCover wkBook-'+b.id+'" href="'+bookHref(b)+'">'+(hasArt(key)?image(key):'<span class="wkGlyph">'+icon('library')+'</span>')+
   '<span class="wkPages">'+ico('book')+b.pages.length+' pagine</span><strong>'+html(b.title)+'</strong></a>';
 }
 function chapter(e){
  return '<a class="wkChapter" href="#wiki/'+e.id+'"><span>'+label(e.id)+'</span><div><h3>'+html(e.title)+'</h3><p>'+html(e.intro)+'</p></div>'+icon('chev')+'</a>';
 }
 function overview(){
  return head('Dalla biblioteca',link('#wiki/fonti','Tutti i dossier'))+
   '<div class="wkShelf">'+['echi','vaelis','thalassar','gilda'].map(k=>cover(books.get(k))).join('')+'</div>'+
   '<div class="wkColumns"><div>'+head('Ultime sessioni',link('#wiki/c/sessioni','Cronologia'))+
   sessions.slice(-4).reverse().map(chapter).join('')+'</div><div>'+head('I Senza Nome',link('#wiki/senzanome','Il gruppo'))+
   '<div class="wkParty">'+['shinkei','arwen','greytsch','tharok'].map(k=>'<a href="#wiki/'+k+'">'+image(k)+'<span>'+html(entries.get(k).title)+'</span>'+icon('chev')+'</a>').join('')+'</div></div></div>'+
   (data.maps?.length?'<section class="wkMaps">'+head('Carte di Elaris')+atlas(data.maps,'Carte geografiche')+'</section>':'');
 }
 function library(){
  return head('Biblioteca')+'<p class="wkInfo">'+books.size+' dossier · '+pages.length+' pagine trascritte. I numeri di pagina seguono i PDF originali.</p><div class="wkLibrary">'+
   [...books.values()].map(b=>'<div>'+cover(b)+'<p>'+html(b.sub)+'</p></div>').join('')+'</div>';
 }
 function excerpt(t,words){
  const line=t.replace(/\s+/g,' '),pairs=[...line.matchAll(/[\p{L}\d+]+/gu)];
  const hit=w=>words.some(a=>norm(w).includes(a));
  const first=pairs.find(m=>hit(m[0]))?.index||0,from=Math.max(first-50,0);
  let clip=line.slice(from,from+180);
  if(from)clip='…'+clip.replace(/^\S*\s/,'');
  if(line.length>from+180)clip=clip.replace(/\s\S*$/,'')+'…';
  return clip.split(/([\p{L}\d+]+)/gu).map(w=>hit(w)?'<mark>'+html(w)+'</mark>':html(w)).join('');
 }
 function row(x,words=[]){
  const {e,b,p}=x;
  const title=e?e.title:b.title;
  const plate=e?.plate||b?.plates?.[p];
  const people=e?.portraits||b?.portraits?.[p]||b?.symbols?.[p];
  const pictures=e?.tavole||b?.tavole?.[p]||[];
  const matched=words.length&&pictures.find(([,name])=>words.every(w=>norm(name).includes(w)));
  const match=words.length&&people?.find(([,name])=>words.every(w=>norm(name).includes(w)));
  const key=plate?.[0]||match?.[0]||matched?.[0]||(e?(plates[e.id]||(hasArt(e.id)?e.id:e.profile?.gallery[0]?.[0])):'')||pictures[0]?.[0]||
   (b||e.id.startsWith('cattedra-di-')||e.id==='accademia-di-miralune'?people?.[0]?.[0]:'');
  const sub=e?(e.category==='Sessioni'?label(e.id):e.category+' · '+origin(e)):'Dossier · Pagina '+p;
  const hint=interpreted(key)?' · <span class="wkArtHint">Simbolo interpretato</span>':'';
  return '<a class="wkRow" href="'+(e?'#wiki/'+e.id:bookHref(b,p))+'"><span class="wkThumb'+(plate?' wkPlateThumb':'')+'">'+(hasArt(key)?image(key):icon(e?e.category:'book'))+'</span><div><small>'+html(sub)+hint+'</small><h3>'+html(title)+'</h3><p>'+
    (words.length||b?excerpt(matched?matched[1]+' · '+x.body:x.body,words):html(e.intro))+'</p></div>'+icon('chev')+'</a>';
 }
 function list(cat){
  if(cat==='Sessioni')return head('Cronologia')+sessions.map(chapter).join('');
  const chosen=all.filter(x=>!cat||x.e.category===cat).sort((a,b)=>a.e.title.localeCompare(b.e.title,'it'));
  return head(cat||'Tutte le voci')+'<div class="wkIndex">'+chosen.map(x=>row(x)).join('')+'</div>';
 }
 function search(){
  const q=norm(query),words=q?q.split(' '):[];
  const score=x=>{
   // Il titolo di un libro dà precedenza alla copertina. Le pagine successive
   // rimangono reperibili senza oscurare i passi pertinenti di altri dossier.
   const title=(x.e||x.p===x.b.first)?x.name:'';
   if(title===q)return x.e?110:100;
   if(x.e?.aliases?.some(a=>norm(a)===q))return 90;
   const heading=title.startsWith(q)?45:title.includes(q)?28:0;
   return heading+words.filter(w=>title.includes(w)).length*5+(x.e?10:0)+(x.content.includes(q)?15:0);
  };
  const hits=q?[...all,...pages].filter(x=>(!scope||(x.e?.scope||'dossier')===scope)&&words.every(w=>x.terms.includes(w))).sort((a,b)=>score(b)-score(a)):[];
  return '<div class="wkHead"><h3 aria-live="polite">'+hits.length+(hits.length===1?' risultato':' risultati')+'</h3><div class="wkScopes">'+
   [['','Tutto'],['sessioni','Sessioni'],['dossier','Dossier']].map(([s,name])=>'<button data-wscope="'+s+'" aria-pressed="'+(s===scope)+'">'+name+'</button>').join('')+
   '</div></div>'+(hits.length?hits.slice(0,limit).map(x=>row(x,words)).join(''):'<p class="wkInfo">Nessuna corrispondenza. Prova con un altro nome o cambia la fonte.</p>')+
   (limit<hits.length?'<button class="wkControl" data-wmore>Mostra altri risultati '+icon('down')+'</button>':'');
 }
 function source(s){
  if(entries.has(s))return '<a href="#wiki/'+s+'">'+icon('book')+label(s)+'</a>';
  const [id,range]=s.split(':'),b=books.get(id),p=Number(range.split('-')[0]);
  return '<a href="'+bookHref(b,p)+'">'+icon('library')+html(b.title)+(range.includes('-')?' · pp. ':' · p. ')+html(range)+'</a>';
 }
 const previous=(href,name)=>'<a class="wkBack" href="'+html(href)+'">'+ico('back')+html(name)+'</a>';
 function back(defaultHref,name){
  if(returnTo==='#wiki/commenti')return previous(returnTo,'Tutti i commenti');
  return returnTo==='#wiki/cerca'&&query?previous('#wiki/cerca','Risultati della ricerca'):previous(defaultHref,name);
 }
 // I collegamenti riguardano solo nomi espliciti. L'almanacco resta indipendente.
 const aliases={
  bennson:['Benn','Bennson','Bënn'],tharok:['Tharok'],franco:['Franco 2','Franco'],
  'corvin-hale':['Corvin'],valder:['Valder'],'lyria-ves':['Lyria'],krenko:['Krenko'],
  'calien-dhor':['Calien'],'maelis-veyran':['Veyran'],
  kragmor:['Kragmor','Bastione di Namerat'],'lanterna-68':['lanterna 68'],senzanome:['Senza Nome'],
  'cuore-del-kraken':['Cuore del Kraken'],araldo:['Araldo di Neraktul'],
  collezionista:['Collezionista'],'museo-di-valthes':['museo di Valthes','museo del Collezionista','palazzo del Collezionista'],
  katashiro:['Katashiro','uomo dalle mani fredde','giovane incontrato nella radura'],matrona:['matrona'],'bestia-sei-zampe':['bestia a sei zampe','creatura a sei zampe'],
  'echi-oscuri':['Echi Oscuri'],'gilda-avventurieri':['Gilda degli Avventurieri'],
  'cacciatori-di-echi':['cacciatori di Echi']
 };
 const folklore=e=>e.sources.some(s=>s.startsWith('almanacco:'));
 function makeProse(e){
  if(folklore(e))return html;
  const names=new Map(),seen=new Set();
  for(const other of entries.values()){
   if(other.id===e.id||other.category==='Sessioni'||folklore(other))continue;
   if(e.scope==='dossier'&&(other.scope!=='dossier'||!e.sources.some(a=>other.sources.some(b=>a.split(':')[0]===b.split(':')[0]))))continue;
   if(e.scope==='sessioni'&&['arken-terre','aioneth','aioneth-terre'].includes(other.id))continue;
   for(const name of [other.title,...(aliases[other.id]||[]),...(other.aliases||[])]){
    if(/^[\p{L}\d ’'-]+$/u.test(name)&&!names.has(name.toLowerCase()))names.set(name.toLowerCase(),other.id);
   }
  }
  if(!names.size)return html;
  const match=new RegExp('(^|[^\\p{L}\\d])('+[...names.keys()].sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\d])','giu');
  return text=>{
   let out='',at=0;
   for(const m of text.matchAll(match)){
    const name=m[2],id=names.get(name.toLowerCase()),pos=m.index+m[1].length;
    if(!id||seen.has(id))continue;
    if(id==='collezionista'&&(!name.includes('Collezionista')||/(?:primo|prima|nona|nono|precedente|preceduta da un altro)\s+$/i.test(text.slice(0,pos))))continue;
    out+=html(text.slice(at,pos))+'<a class="wkMention" href="#wiki/'+id+'">'+html(name)+'</a>';
    seen.add(id);at=pos+name.length;
   }
   return out+html(text.slice(at));
  };
 }
 function face(e){
  if(e.id==='bennson'&&hasArt('figura-greytsch'))return '<span class="wkFacePic">'+image('figura-greytsch','wkBennson')+'</span>';
  const key=hasArt(e.id)?e.id:e.profile?.gallery[0]?.[0]||e.plate?.[0]||e.tavole?.[0]?.[0];
  if(key)return '<span class="wkFacePic">'+image(key)+'</span>';
  return '<span class="wkInitial" aria-hidden="true">'+html(e.title[0])+'</span>';
 }
 function tie(id,caption){
  const who=entries.get(id);
  if(!who)return '';
  return '<a href="#wiki/'+who.id+'">'+face(who)+'<span><b>'+html(who.title)+'</b><small>'+html(caption)+'</small></span>'+icon('chev')+'</a>';
 }
 function artButton([key,label],i=0){
  const note=interpreted(key)?'wkArtNote-'+i:'';
  return '<button class="wkPrint" data-wart="'+i+'" aria-haspopup="dialog" aria-label="Ingrandisci · '+html(label)+'"'+
   (note?' aria-describedby="'+note+'"':'')+'>'+image(key)+'<span>'+html(label)+ico('zoom')+'</span></button>'+(note?artNote(note):'');
 }
 const plateCard=plate=>'<aside class="wkPlate">'+artButton(plate)+'</aside>';
 function gallery(e){
  if(!e.profile.gallery.length)return '';
  const paired=e.profile.gallery.some(([key])=>key.startsWith('lama-'));
  return '<aside class="wkGallery'+(paired?' wkPaired':'')+'" aria-label="Galleria di '+html(e.title)+'">'+e.profile.gallery.map(artButton).join('')+'</aside>';
 }
 function peopleStrip(people,label='Ritratti'){
  if(!people?.length)return '';
  return '<aside class="wkPeople" aria-label="'+html(label)+'">'+people.map(([key,name,id],i)=>
   '<div>'+artButton([key,name],i)+(id&&entries.has(id)?'<a href="#wiki/'+id+'" aria-label="Scheda di '+html(name)+'">Scheda '+icon('next')+'</a>':'')+'</div>'
  ).join('')+'</aside>';
 }
 const core=['shinkei','arwen','greytsch','tharok','bennson','rowan'];
 function bio(e,prose,refs){
  const {role,peers,gallery:pictures}=e.profile;
  const roster=core.includes(e.id)||e.id==='mardred'?core:all.filter(x=>x.e.category==='Personaggi'&&x.e.scope===e.scope&&!core.includes(x.e.id)).map(x=>x.e.id);
  const links=roster.filter(k=>k!==e.id&&entries.has(k)).map(k=>{
   const other=entries.get(k);
   return '<a href="#wiki/'+other.id+'">'+face(other)+html(other.title)+'</a>';
  }).join('');
  const heading='<div class="wkIdentity">'+face(e)+'<div><div class="wkOver">'+html(role)+'</div><h2>'+html(e.title)+'</h2></div></div>';
  const ties='<nav class="wkTies" aria-label="Legami e incontri">'+peers.map(([id,text])=>tie(id,text)).join('')+'</nav>';
  const intro=prose(e.intro);
  const battle=e.sections.findIndex(s=>s.battle);
  const contents=e.sections.length>=5||battle>=0?'<details class="wkChapters"><summary>'+icon('book')+'Indice della biografia'+ico('down')+'</summary><ol>'+
   e.sections.map((s,i)=>'<li><a href="#wiki/'+e.id+'/'+(i+1)+'">'+html(s.title)+'</a></li>').join('')+'</ol></details>':'';
  const jump=battle<0?'':link('#wiki/'+e.id+'/battaglia','In battaglia','wkBattleLink');
  const story=e.sections.map((s,i)=>{
   const forms=s.forms?'<dl class="wkForms">'+s.forms.map(([name,detail])=>'<div><dt>'+html(name)+'</dt><dd>'+prose(detail)+'</dd></div>').join('')+'</dl>':'';
   return '<section data-wchapter="'+(i+1)+'"'+(s.battle?' class="wkBattle"':'')+'>'+
    (i===battle?'<div class="wkOver">Capacità in battaglia</div>':'')+
    '<h3 tabindex="-1">'+html(s.title)+'</h3><p>'+prose(s.text)+'</p>'+forms+
    (s.sources?'<div class="wkEvidence">'+s.sources.map(source).join('')+'</div>':'')+'</section>';
  }).join('');
  return '<article class="wkArticle wkBio">'+back(categoryHref('Personaggi'),'Personaggi')+comments.button(e.id)+
   '<div class="wkPaper"><div class="wkBioGrid'+(pictures.length?'':' wkTextOnly')+'">'+
   '<header class="wkIntro">'+heading+'<p class="wkLead">'+intro+'</p>'+ties+
   (contents?'<div class="wkShortcuts">'+contents+jump+'</div>':'')+'</header>'+
   gallery(e)+'<div class="wkStory">'+story+'</div></div>'+refs+
   '<footer><h4>'+(roster===core?'I Senza Nome e i loro compagni':'Altri personaggi')+'</h4><nav class="wkRoster">'+links+'</nav></footer></div></article>';
 }
 let slide=0,activeGallery=[],albums=null;
 function atlas(pictures,label='Illustrazioni',layout=''){
  if(!pictures?.length)return '';
  const cards=pictures.map(pic=>artButton(pic,activeGallery.indexOf(pic))).join('');
  return '<aside class="wkAtlas '+layout+'" aria-label="'+html(label)+'">'+cards+'</aside>';
 }
 const albumNames={sale:'Sale',dipinti:'Dipinti',ritratti:'Collezionisti'};
 function selectAlbum(name){
  activeGallery=albums.get(name);
  const hint=name==='ritratti'?'I tre ritratti senza numero sono identificati dal soggetto. La loro posizione nella successione è incerta.':
   name==='dipinti'?'Le didascalie descrivono le opere quando non se ne conosce il titolo.':'';
  return (hint?'<small class="wkArtNote">'+hint+'</small>':'')+atlas(activeGallery,albumNames[name],'wkAlbum-'+name);
 }
 function museum(pictures){
  albums=new Map(Object.keys(albumNames).map(k=>[k,pictures.filter(pic=>pic[2]===k)]));
  const words=norm(query).split(' ').filter(Boolean);
  const current=pictures.find(([,name])=>words.every(w=>norm(name).includes(w)))?.[2]||'sale';
  const controls=[...albums].map(([key,pics])=>'<button data-walbum="'+key+'" aria-controls="wkExhibit" aria-pressed="'+(current===key)+'">'+albumNames[key]+' <small>'+pics.length+'</small></button>').join('');
  return '<section class="wkMuseum" tabindex="-1" aria-label="Galleria del museo"><div class="wkOver">Galleria del museo</div>'+
   '<div class="wkAlbums" role="group" aria-label="Sezione della galleria">'+controls+'</div>'+
   '<div id="wkExhibit">'+selectAlbum(current)+'</div></section>';
 }
 function showArt(idx){
  const gallery=activeGallery;
  if(!gallery?.length||!Number.isInteger(idx))return;
  slide=(idx+gallery.length)%gallery.length;
  const [key,title]=gallery[slide];
  const control=(n,k,txt)=>'<button data-wslide="'+n+'" aria-label="'+txt+'">'+icon(k)+'</button>';
  const bar='<div class="wkTools">'+(gallery.length>1?control(-1,'back','Immagine precedente')+'<span>'+(slide+1)+' / '+gallery.length+'</span>'+control(1,'next','Immagine successiva'):'')+
   '<button data-wzoom aria-pressed="false">'+ico('zoom')+'<span>Ingrandisci</span></button></div>';
  const note=interpreted(key)?'wkStageNote':'';
  modal('invWikiArt',title,'<div class="wkStage" tabindex="0" aria-label="'+html(title)+'"'+(note?' aria-describedby="'+note+'"':'')+'>'+
   image(key)+'</div>'+(note?artNote(note):'')+bar,'wkViewer');
  illustrate(dialog);
  dialog.querySelector('.wkStage img').alt=title;
 }
 dialog.addEventListener('click',ev=>{
  if(mode()!=='invWikiArt'||!data)return;
  const step=ev.target.closest('[data-wslide]');
  if(step){showArt(slide+Number(step.dataset.wslide));return}
  if(!ev.target.closest('[data-wzoom],.wkStage img'))return;
  const area=dialog.querySelector('.wkStage'),toggle=dialog.querySelector('[data-wzoom]');
  const enlarged=area.classList.toggle('enlarged');
  toggle.setAttribute('aria-pressed',String(enlarged));
  toggle.querySelector('span').textContent=enlarged?'Adatta':'Ingrandisci';
  const raiju=enlarged&&area.querySelector('img').dataset.wpic==='raiju';
  // Sul Raiju lascia un margine davanti al muso, sulla sinistra della tavola.
  const centre=(area.scrollWidth-area.clientWidth)/2;
  area.scrollLeft=raiju?Math.min(centre,area.scrollWidth*.08):centre;
  area.scrollTop=raiju?Math.max(0,area.scrollHeight*.44-area.clientHeight/2):0;
 });
 dialog.addEventListener('keydown',ev=>{
  if(mode()!=='invWikiArt'||!data||dialog.querySelector('.wkStage.enlarged'))return;
  if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){
   ev.preventDefault();showArt(slide+(ev.key==='ArrowRight'?1:-1));
  }
 });

 function article(e){
  const chapterId=sessions.indexOf(e);
  const key=plates[e.id]||e.id;
  const group=e.category==='Sessioni';
  const pictures=e.tavole||[],hasAlbums=pictures.some(pic=>pic[2]);
  const inset=pictures.length&&!e.plate&&!hasAlbums&&e.id!=='lanterna-di-contenimento';
  const photos=e.plate?plateCard(e.plate):inset?'<aside class="wkInset">'+artButton(pictures[0],activeGallery.indexOf(pictures[0]))+'</aside>':
   !pictures.length&&hasArt(key)?image(key,Object.hasOwn(portraits,key)||['barbarossa','valder'].includes(key)?'wkPortrait':'wkScene'):'';
  const refs=group?'':'<footer><h4>Fonti</h4><div class="wkSources">'+e.sources.map(source).join('')+'</div></footer>';
  const related=group?all.filter(x=>x.e.category!=='Sessioni'&&x.e.sources.includes(e.id)):[];
  const prose=makeProse(e);
  if(e.profile)return bio(e,prose,refs);
  const extra=hasAlbums?museum(pictures):atlas(inset?pictures.slice(1):pictures);
  return '<article class="wkArticle'+(e.plate||inset?' wkIllustrated':'')+'">'+back(categoryHref(e.category),group?'Cronologia':e.category)+comments.button(e.id)+
   '<div class="wkPaper"><div class="wkOver">'+html(group?label(e.id):e.category+' · '+origin(e))+'</div>'+photos+'<h2>'+html(e.title)+'</h2><p class="wkLead">'+prose(e.intro)+'</p>'+
   (hasAlbums?'<button class="wkMuseumLink" data-wmuseum>Vai alla galleria · '+pictures.length+' immagini '+ico('down')+'</button>':'')+
   e.sections.map(s=>'<h3>'+html(s.title)+'</h3><p>'+prose(s.text)+'</p>').join('')+peopleStrip(e.portraits)+extra+refs+
   (related.length?'<footer><h4>Voci che citano questa sessione</h4><div class="wkSources">'+related.map(x=>'<a href="#wiki/'+x.e.id+'">'+html(x.e.title)+'</a>').join('')+'</div></footer>':'')+
   '</div>'+(group?'<div class="wkPager">'+(chapterId?previous('#wiki/'+sessions[chapterId-1].id,label(sessions[chapterId-1].id)):'<span></span>')+
    (chapterId<sessions.length-1?link('#wiki/'+sessions[chapterId+1].id,label(sessions[chapterId+1].id)):'')+'</div>':'')+'</article>';
 }
 // Ogni riga conserva le proprie parole e il suo a capo. Le continuazioni
 // tipografiche del PDF restano nello stesso paragrafo anche su schermi stretti.
 const parts={
  T:['h3','wkPageTitle'],S:['p','wkSubtitle'],K:['div','wkRubric'],
  H:['h4','wkSectionTitle'],L:['div','wkField'],C:['p','wkCaption'],
  P:['p','wkParagraph'],Q:['blockquote','wkQuote'],F:['div','wkFolio'],
  R:['div','wkRecord'],A:['div','wkTableTitle'],I:['div','wkContentsLine']
 };
 function bookTable(rows,widths,mark){
  const cells=rows.map(({text},i)=>{
   let start=0;
   const words=text.match(/\S+\s*/g);
   const fields=widths[i].map(count=>{
    const value=words.slice(start,start+count).join('');
    start+=count;
    return value;
   });
   return [...fields,words.slice(start).join('')];
  });
  const row=(values,i)=>'<tr>'+values.map((value,j)=>{
   const field=i&&j?'td':'th',attr=i&&j?'data-label="'+html(cells[0][j].trim())+'"':'scope="'+(i?'row':'col')+'"';
   return '<'+field+' '+attr+'><span>'+mark(value)+'</span></'+field+'>';
  }).join('')+'</tr>';
  return '<div class="wkSheet"><table><thead>'+row(cells[0],0)+'</thead>\n<tbody>'+
   cells.slice(1).map((cells,i)=>row(cells,i+1)).join('\n')+'</tbody></table></div>';
 }
 function contentsLine(b,text,mark){
  // Gli indici di Vaelis e dei chierici stampano il numero su lati opposti.
  const last=text.match(/^(.+?)( \.{3,} )(\d+)$/);
  const first=text.match(/^((?:\. )*)(\d+)( .+)$/);
  if(!last&&!first)return mark(text);
  const page=Number(last?last[3]:first[2]);
  if(!b.pages[page-b.first])return mark(text);
  const dots=s=>'<span class="wkLeaders" aria-hidden="true">'+html(s)+'</span>';
  const num=s=>'<b>'+mark(s)+'</b>';
  const line=last?'<span>'+mark(last[1])+'</span>'+dots(last[2])+num(last[3]):
   dots(first[1])+num(first[2])+'<span>'+mark(first[3])+'</span>';
  return '<a href="'+bookHref(b,page)+'"'+(first?.[1]?' class="wkIndented"':'')+'>'+line+'</a>';
 }
 function readText(b,i,mark){
  const page=b.first+i,layout=b.layout?.[i],columns=b.columns?.[page];
  const blocks=[];
  b.pages[i].split('\n').forEach((text,n)=>{
   const role=layout?.[n]||(n===0?'T':'P');
   if(role==='+'&&blocks.length)blocks.at(-1).text+='\n'+text;
   else blocks.push({role,text,cut:b.fields?.[page]?.[n]});
  });
  function compose(items){
   const out=[];
   for(let j=0;j<items.length;j++){
    const {role,text,cut}=items[j];
    if(role==='A'&&columns){
     out.push(bookTable(items.slice(j,j+columns.length),columns,mark));
     j+=columns.length-1;
    }else if(role==='B'){
     const list=[];
     while(items[j]?.role==='B'){
      const line=items[j].text,bullet=line.match(/^[•◆-]\s/);
      list.push('<li>'+(bullet?'<span aria-hidden="true">'+html(bullet[0])+'</span>'+mark(line.slice(2)):mark(line))+'</li>');
      j++;
     }
     j--;
     out.push('<ul class="wkBookList">'+list.join('\n')+'</ul>');
    }else if(role==='L'&&items[j+1]?.role==='P'&&items[j+2]?.role==='L'){
     const pairs=[];
     while(items[j]?.role==='L'&&items[j+1]?.role==='P'){
      pairs.push('<div><dt>'+mark(items[j].text)+'</dt>\n<dd>'+mark(items[j+1].text)+'</dd></div>');
      j+=2;
     }
     j--;
     out.push('<dl class="wkFacts">'+pairs.join('\n')+'</dl>');
    }else{
     const [tag,cls]=parts[role]||parts.P;
     let value=mark(text);
     if(role==='I')value=contentsLine(b,text,mark);
     if(role==='R'&&cut)value='<strong>'+mark(text.slice(0,cut))+'</strong><span>'+mark(text.slice(cut))+'</span>';
     if(role==='H'&&text.includes('↔')){
      const tone=text.match(/ [\p{Lu} ]{4,}$/u);
      if(tone)value=mark(text.slice(0,tone.index))+'<span class="wkQualifier">'+mark(tone[0])+'</span>';
     }
     if(role==='K')value='<span>'+value+'</span>';
     out.push('<'+tag+' class="'+cls+'">'+value+'</'+tag+'>');
    }
   }
   return out.join('\n');
  }
  // Nella Guida per chierici una divinità può iniziare a metà pagina.
  // Il simbolo deve affiancare il nome a cui appartiene.
  const start=b.id==='chierici'&&b.plates?.[page]?blocks.findLastIndex(x=>x.role==='T'):-1;
  if(start>0){
   const before=compose(blocks.slice(0,start)),rest=compose(blocks.slice(start));
   return '<div class="wkText wkSplit"><div class="wkBefore">'+before+'</div>\n<div class="wkAfter">'+rest+'</div></div>';
  }
  return '<div class="wkText">'+compose(blocks)+'</div>';
 }
 function readBook(b,n){
  const i=Number.isInteger(n)&&n>=b.first&&n<b.first+b.pages.length?n-b.first:0,p=i+b.first;
  const step=(delta,name)=>i+delta>=0&&i+delta<b.pages.length?'<a class="wkControl" href="'+bookHref(b,p+delta)+'" aria-label="'+name+'">'+icon(delta===1?'next':'back')+'</a>':'<button class="wkControl" disabled aria-label="'+name+'">'+icon(delta===1?'next':'back')+'</button>';
  const pager='<div class="wkPager">'+step(-1,'Pagina precedente')+'<select aria-label="Pagina nel dossier" data-wpage="'+b.id+'">'+b.pages.map((_,j)=>'<option value="'+(j+b.first)+'" '+(i===j?'selected':'')+'>Pagina '+(j+b.first)+' di '+(b.first+b.pages.length-1)+'</option>').join('')+'</select>'+step(1,'Pagina successiva')+'</div>';
  const references=all.filter(x=>x.e.sources.some(s=>s.startsWith(b.id+':')));
  const directory=references.length?'<details class="wkDirectory"><summary>Voci tratte dal dossier ('+references.length+')</summary><div class="wkSources">'+references.map(({e})=>'<a href="#wiki/'+e.id+'">'+html(e.title)+'</a>').join('')+'</div></details>':'';
  const words=norm(query).split(' ').filter(Boolean);
  const mark=t=>!words.length?html(t):t.split(/([\p{L}\d+]+)/gu).map(w=>words.some(a=>norm(w).includes(a))?'<mark>'+html(w)+'</mark>':html(w)).join('');
  const body=readText(b,i,mark);
  const illustrated=b.plates?.[p]?'<div class="wkIllustratedPage">'+plateCard(b.plates[p])+body+'</div>':
   b.portraits?.[p]?'<div class="wkPortraitPage">'+peopleStrip(b.portraits[p])+body+'</div>':
   b.symbols?.[p]?body+peopleStrip(b.symbols[p],'Simboli sacri'):body;
  const pictures=b.tavole?.[p];
  return '<article class="wkArticle wkReader">'+back('#wiki/fonti','Biblioteca')+comments.button('fonte/'+b.id+'/'+p)+'<div class="wkPaper"><div class="wkOver">Dossier · Trascrizione</div><h2>'+html(b.title)+'</h2><span class="wkSub">'+html(b.sub)+'</span>'+directory+pager+illustrated+atlas(pictures)+(b.pages[i].length>600||pictures?.length?pager:'')+'</div></article>';
 }
 function jumpChapter(id){
  if(id!=='battaglia'&&!/^[1-9]\d*$/.test(id))return false;
  const chapter=id==='battaglia'?$('.wkStory .wkBattle'):$('[data-wchapter="'+id+'"]');
  if(!chapter)return false;
  const index=$('.wkChapters');
  if(index)index.open=false;
  chapter.querySelector('h3').focus({preventScroll:true});
  chapter.scrollIntoView?.({block:'start',inline:'nearest'});
  return true;
 }
 function route(){
  if(!data)return;
  if(mode()==='invWikiArt'||mode()==='invWikiNotes')close();
  const hash=location.hash;
  const [,key,id,n]=hash.split('/');
  const cat=key==='c'&&categories.find(c=>norm(c)===id);
  const e=entries.get(key),b=key==='fonte'&&books.get(id);
  // Mantieni in pagina la biografia e la galleria quando cambia solo il capitolo.
  if(e?.profile&&hash!==lastHash&&lastHash.split('/')[1]===key&&jumpChapter(id)){
   lastHash=hash;
   return;
  }
  const page=b&&Number(n)>=b.first&&Number(n)<b.first+b.pages.length&&Number.isInteger(Number(n))?Number(n):b?.first;
  const plate=e?.plate||b?.plates?.[page];
  const primary=e?.profile?.gallery||e?.portraits||b?.portraits?.[page]||b?.symbols?.[page]||(plate?[plate]:[]);
  const searching=key==='cerca'&&query;
  const home=!cat&&!e&&!b&&!searching&&!['voci','fonti','commenti'].includes(key);
  albums=null;
  activeGallery=[...primary,...(e?.tavole||b?.tavole?.[page]||(home&&data.maps)||[])];
  if(hash!==lastHash){
   if(e||b){if(lastHash==='#wiki/cerca'||lastHash==='#wiki/commenti')returnTo=lastHash}
   else if(!searching){returnTo='';scope=query='';limit=24}
   lastHash=hash;
  }
  const active=home?'indice':cat||e?.category||(key==='fonti'||b?'library':key==='voci'?'bookmark':key==='commenti'?'commenti':'');
  const body=e?article(e):b?readBook(b,Number(n)):searching?search():key==='fonti'?library():key==='commenti'?comments.index():home?overview():list(cat);
  const field=$('#wkQuery');
  const typing=field&&field===document.activeElement;
  const caret=typing?field.selectionStart:null;
  root.innerHTML=header(home)+'<div class="wkWidth wkLayout">'+nav(active)+'<div id="wkContent">'+body+'</div></div>';
  illustrate(root);
  root.scrollTop=0;
  if(typing){
   const input=$('#wkQuery');input.focus({preventScroll:true});
   if(caret!==null)input.setSelectionRange(caret,caret);
  }
  const bar=$('.wkNav'),selected=bar.querySelector('[aria-current]');
  if(selected&&bar.scrollWidth>bar.clientWidth)bar.scrollLeft=selected.offsetLeft-30;
  if(e?.profile)jumpChapter(id);
 }
 function results(){
  const content=$('#wkContent');
  content.innerHTML=search();illustrate(content);
 }
 root.addEventListener('input',ev=>{
  if(!data||ev.target.id!=='wkQuery')return;
  query=ev.target.value;limit=24;
  if(!query.trim()){clearSearch();return}
  $('[data-wclear]').hidden=false;
  if(location.hash!=='#wiki/cerca'){searchFrom=location.hash;location.hash='#wiki/cerca'}
  else if(!$('#wkContent .wkScopes'))route();
  else results();
 });
 function clearSearch(){
  query=scope='';limit=24;returnTo='';
  $('#wkQuery').value='';$('[data-wclear]').hidden=true;
  if(location.hash==='#wiki/cerca')location.hash=searchFrom==='#wiki/cerca'?'#wiki':searchFrom;
  else if($('.wkArticle'))route();
 }
 root.addEventListener('click',ev=>{
  if(!data)return;
  // Se l'indirizzo è invariato il browser non emette hashchange.
  const same=ev.target.closest('a[href^="#wiki"]');
  if(same&&same.hash===location.hash&&!ev.defaultPrevented&&ev.button===0&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){
   ev.preventDefault();
   if(!jumpChapter(same.hash.split('/')[2]))root.scrollTop=0;
   return;
  }
  const btn=ev.target.closest('button');
  if(!btn)return;
  if(btn.hasAttribute('data-wmuseum')){
   const section=$('.wkMuseum');
   section.focus({preventScroll:true});
   section.scrollIntoView?.({block:'start'});
   return;
  }
  if(albums?.has(btn.dataset.walbum)){
   for(const tab of root.querySelectorAll('[data-walbum]'))tab.setAttribute('aria-pressed',String(tab===btn));
   const exhibit=$('#wkExhibit');
   exhibit.innerHTML=selectAlbum(btn.dataset.walbum);
   illustrate(exhibit);
   return;
  }
  if(btn.hasAttribute('data-wart')){showArt(Number(btn.dataset.wart));return}
  if(btn.hasAttribute('data-wclear')){clearSearch();$('#wkQuery').focus()}
  if(btn.hasAttribute('data-wscope')){scope=btn.dataset.wscope;limit=24;results();$('[data-wscope="'+scope+'"]').focus({preventScroll:true})}
  if(btn.hasAttribute('data-wmore')){
   const old=limit;limit+=24;results();$('#wkContent').querySelectorAll('.wkRow')[old]?.focus({preventScroll:true});
  }
 });
 root.addEventListener('change',ev=>{
  if(data&&ev.target.hasAttribute('data-wpage'))location.hash=bookHref(books.get(ev.target.dataset.wpage),Number(ev.target.value));
 });
 return {start,route,reset};
};

