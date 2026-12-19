'use strict';
// Solo anteprima. Le schede e le richieste non finiscono mai nell'archivio
// delle liste, nei commenti o nel documento di gruppo.
window.apriBagaglioLocale=function({pg,author,epoch,error}){
  const key='senzanome:inventari-personali:v1';
  const maxItemImages=16000000;
  const imageSize=items=>items.reduce((s,x)=>s+x.image.length,0);
  const categories=['Armi','Armature','Equipaggiamento','Consumabili','Oggetti magici','Attrezzi','Documenti','Varie'];
  const denominations=['mo','ma','mr','mp','me'];
  const spec={read:[],publish:['published'],coins:['coins'],add:['item','request'],edit:['item','request'],
    delete:['id'],submit:['text','image'],cancel:['id']};
  const invalid=()=>{throw error('PT400','Controlla i dati dell’inventario.')};
  const conflict=()=>{throw error('PT409','L’inventario è cambiato. Aggiorna e riprova.')};
  const storage=()=>error('STORAGE','Memoria del browser non disponibile o insufficiente. Nessuna modifica salvata.');
  const fields=(x,keys)=>{
    if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||
       !keys.every(k=>Object.hasOwn(x,k)))invalid();
  };
  function id(x){
    if(typeof x!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x))invalid();
    return x;
  }
  function integer(x,min,max){
    if(!Number.isSafeInteger(x)||x<min||x>max)invalid();
    return x;
  }
  function text(x,limit,required=false){
    if(typeof x!=='string'||x.includes('\0'))invalid();
    const s=x.trim();
    if((required&&!s)||s.length>2*limit||[...s].length>limit)invalid();
    return s;
  }
  const jpegPrefix='data:image/jpeg;base64,';
  function image(uri,kind,allowJpeg=false){
    if(uri===''||window.immaginiWebP.valida(uri,kind))return uri;
    // I JPEG delle vecchie borse conservano i limiti originari.
    const max=kind==='oggetto'?1400000:3000000;
    if(!allowJpeg||typeof uri!=='string'||uri.length>max||!uri.startsWith(jpegPrefix))invalid();
    const encoded=uri.slice(jpegPrefix.length);
    if(encoded.length<8||encoded.length%4||!/^\/9j\/[a-zA-Z0-9+/]*={0,2}$/.test(encoded))invalid();
    // Controlla la fine del JPEG e il padding senza decodificare tutta la foto.
    const tail=encoded.slice(-8),bytes=window.atob(tail);
    if(!bytes.endsWith('\xff\xd9')||window.btoa(bytes)!==tail)invalid();
    return uri;
  }
  function item(x){
    fields(x,['id','name','qty','category','note','image']);
    if(!categories.includes(x.category))invalid();
    return {id:id(x.id),name:text(x.name,100,true),qty:integer(x.qty,1,999999),
      category:x.category,note:text(x.note,2000),image:image(x.image,'oggetto',true)};
  }
  function coins(x){
    fields(x,denominations);
    return Object.fromEntries(denominations.map(k=>[k,integer(x[k],0,999999999)]));
  }
  function params(action,args){
    if(typeof action!=='string'||!Object.hasOwn(spec,action))invalid();
    fields(args,action==='read'?[]:['revision',...spec[action]]);
    if(action==='read')return {};
    const a={revision:integer(args.revision,0,9999999999)};
    switch(action){
      case 'publish':
        if(typeof args.published!=='boolean')invalid();
        a.published=args.published;break;
      case 'coins':a.coins=coins(args.coins);break;
      case 'add':case 'edit':
        a.item=item(args.item);
        a.request=args.request===null?null:text(args.request,2000,true);
        if(a.item.image&&a.request)invalid();
        break;
      case 'cancel':case 'delete':a.id=id(args.id);break;
      case 'submit':
        a.image=image(args.image,'foglio');a.text=text(args.text,12000);
        if(!a.text&&!a.image)invalid();
    }
    return a;
  }

  function fresh(who){
    const base=who==='shinkei'?window.BAGAGLIO_LOCALE:null;
    return {who,revision:base?1:0,published:false,tickets:[],
      coins:base?coins(base.coins):{mo:0,ma:0,mr:0,mp:0,me:0},items:base?base.items.map(item):[]};
  }
  // La lettura mostra le nuove tavole senza scrivere. Alla prima modifica
  // del proprietario salviamo anche il contrassegno, persino se la modifica
  // rimuove un'immagine o annulla una richiesta di illustrazione.
  function initialArt(row){
    if(row.who!=='shinkei'||row.seedArt===1)return row;
    const base=window.BAGAGLIO_LOCALE?.items;
    if(!Array.isArray(base))return row;
    // Le due lame erano illustrate fin dalla prima anteprima.
    const art=new Map(base.filter(x=>x.image&&!['Ryusui','Shizuku'].includes(x.name)).map(x=>[x.id,x]));
    if(!art.size)return row;
    const pending=new Set(row.tickets.filter(t=>t.kind==='art'&&t.status==='pending').map(t=>t.itemId));
    let room=maxItemImages-imageSize(row.items);
    const items=row.items.map(x=>{
      const source=art.get(x.id);
      if(x.image||!source||source.name!==x.name||pending.has(x.id)||source.image.length>room||
         !window.immaginiWebP.valida(source.image,'oggetto'))return x;
      room-=source.image.length;
      return {...x,image:source.image};
    });
    return {...row,items,seedArt:1};
  }
  function limits(row){
    const pending=row.tickets.filter(t=>t.status==='pending');
    if(row.items.length>300||imageSize(row.items)>maxItemImages)
      throw error('PT400','Superato il limite di oggetti o immagini nell’inventario.');
    if(pending.length>40||pending.reduce((s,t)=>s+t.image.length,0)>24000000)
      throw error('PT400','Superato il limite di richieste o foto in attesa.');
  }
  // Un formato sconosciuto o danneggiato non deve diventare una borsa vuota.
  function checkRows(rows){
    if(!Array.isArray(rows)||new Set(rows.map(r=>r.who)).size!==rows.length)invalid();
    for(const row of rows){
      const keys=['who','revision','published','tickets','coins','items'];
      if(row.who==='shinkei'&&row.seedArt===1)keys.push('seedArt');
      fields(row,keys);
      if(!pg.includes(row.who)||typeof row.published!=='boolean'||!Array.isArray(row.items)||
         !Array.isArray(row.tickets))invalid();
      integer(row.revision,0,Number.MAX_SAFE_INTEGER);
      coins(row.coins);
      row.items.forEach(item);
      const ids=new Set(row.items.map(i=>i.id));
      if(ids.size!==row.items.length||new Set(row.tickets.map(t=>t.id)).size!==row.tickets.length)invalid();
      for(const t of row.tickets){
        fields(t,['id','kind','itemId','text','image','status','createdAt','updatedAt']);
        id(t.id);
        if(!['pending','done'].includes(t.status)||!Number.isFinite(Date.parse(t.createdAt))||
           !Number.isFinite(Date.parse(t.updatedAt)))invalid();
        if(t.kind==='art'){
          id(t.itemId);text(t.text,2000,true);
          if(t.image!==''||(t.status==='pending'&&!ids.has(t.itemId)))invalid();
        }else if(t.kind==='photo'){
          if(t.itemId!==null)invalid();
          image(t.image,'foglio',true);text(t.text,12000,!t.image&&t.status==='pending');
        }else invalid();
      }
      limits(row);
    }
  }
  function mutate(row,action,a){
    if(a.revision!==row.revision)conflict();
    const {items}=row;
    const submit=(kind,itemId,text,image='')=>{
      const now=new Date().toISOString();
      row.tickets.unshift({id:window.crypto.randomUUID(),kind,itemId,text,image,status:'pending',createdAt:now,updatedAt:now});
    };
    switch(action){
      case 'coins':row.coins=a.coins;break;
      case 'publish':row.published=a.published;break;
      case 'submit':submit('photo',null,a.text,a.image);break;
      case 'cancel':{
        const i=row.tickets.findIndex(t=>t.id===a.id);
        if(i<0)conflict();
        row.tickets.splice(i,1);break;
      }
      case 'add':case 'edit':case 'delete':{
        const key=a.item?.id||a.id;
        const i=items.findIndex(x=>x.id===key);
        if(action==='add'?(i>=0):(i<0))conflict();
        // Solo una modifica dello stesso oggetto nella propria borsa può
        // mantenere il JPEG già presente al momento della transazione.
        if(a.item?.image.startsWith(jpegPrefix)&&(action!=='edit'||a.item.image!==items[i].image))invalid();
        if(action==='add')items.push(a.item);
        else if(action==='edit')items[i]=a.item;
        else items.splice(i,1);
        row.tickets=row.tickets.filter(t=>t.kind!=='art'||t.itemId!==key||t.status!=='pending');
        if(a.request)submit('art',key,a.request);
      }
    }
    limits(row);
    row.revision++;
  }

  function local(apply,write){
    const run=()=>{
      let rows;
      try{rows=JSON.parse(window.localStorage.getItem(key)??'[]')}catch{throw storage()}
      const result=apply(rows,row=>{
        const i=rows.findIndex(r=>r.who===row.who);
        if(i<0)rows.push(row);else rows[i]=row;
      });
      if(write){
        try{window.localStorage.setItem(key,JSON.stringify(rows))}catch{throw storage()}
      }
      return result;
    };
    return write&&window.navigator?.locks?window.navigator.locks.request(key,run):run();
  }
  // La verifica della revisione e il salvataggio appartengono alla stessa
  // transazione. Una quota esaurita non rende visibile il nuovo stato.
  function indexed(dbFactory,apply,write){
    return new Promise((resolve,reject)=>{
      const open=dbFactory.open(key,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('inventari',{keyPath:'who'});
      open.onerror=()=>reject(storage());
      open.onsuccess=()=>{
        const db=open.result;
        try{
          const tx=db.transaction('inventari',write?'readwrite':'readonly');
          const store=tx.objectStore('inventari');
          let result,failure;
          tx.onabort=()=>reject(failure||storage());
          tx.oncomplete=()=>resolve(result);
          const read=store.getAll();
          read.onsuccess=()=>{
            try{result=apply(read.result,row=>store.put(row))}
            catch(err){failure=err;tx.abort()}
          };
        }catch{reject(storage())}
        finally{db.close()}
      };
    });
  }

  return async function personal(action='read',args={}){
    const me=author(),session=epoch(),write=action!=='read';
    const current=()=>{if(me!==author()||session!==epoch())throw error('SESSION','Profilo cambiato.')};
    if(!pg.includes(me)&&(me!=='dm'||write))throw error('PT403','Accesso non consentito.');
    const a=params(action,args);
    function apply(rows,save){
      current();
      try{checkRows(rows)}catch{throw storage()}
      let row=rows.find(r=>r.who===me);
      if(!row&&me!=='dm')row=fresh(me);
      if(row)row=initialArt(row);
      if(write){mutate(row,action,a);save(row)}
      const mine=row?{revision:row.revision,published:row.published,coins:row.coins,items:row.items}:null;
      const others=rows.filter(r=>r.who!==me&&r.published).sort((a,b)=>a.who.localeCompare(b.who))
        .map(initialArt).map(({who,coins,items})=>({who,coins,items}));
      return {me,mine,others,tickets:row?.tickets||[]};
    }
    try{
      const db=window.indexedDB;
      const result=await (db?indexed(db,apply,write):local(apply,write));
      current();
      return result;
    }catch(err){
      if(['PT400','PT409','SESSION','STORAGE'].includes(err?.code))throw err;
      throw storage();
    }
  };
};
