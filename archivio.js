/* La simulazione locale non usa account reali. Su un dominio pubblico il
   selettore di personaggio non è disponibile. È il database a stabilire il PG. */
window.apriArchivio = function (pg, allowed, accounts) {
  'use strict';
  const cfg = window.CATALOGO_CONFIG || {};
  const url = (cfg.url || '').trim().replace(/\/+$/, '');
  const key = (cfg.publishableKey || '').trim();
  const here = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const local = !url && !key && here;
  const valid = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && /^sb_publishable_[a-zA-Z0-9_-]+$/.test(key);
  const error = (code, message) => Object.assign(new Error(message), {code});

  if (!local) {
    if (!valid || !window.supabase?.createClient || (!here && location.protocol !== 'https:')) {
      return {type:'disabled'};
    }
    const prefix = 'sn-' + new URL(url).hostname + '-';
    // I due indirizzi Pages condividono la sessione originale anche durante
    // la rinomina. Le altre applicazioni sullo stesso dominio restano isolate.
    const sessionPath = location.origin === 'https://salvatoremuro.github.io'
      ? location.pathname.replace(/^\/(?:senza-nome-dnd|catalogo-senza-nome)(?:\/(index\.html)?)?$/, '/catalogo-senza-nome/$1')
      : location.pathname;
    const storageKey = prefix + sessionPath.replace(/\/index\.html$/i, '/');
    function available(name) {
      try {
        const store = window[name];
        store.setItem(storageKey + '-check', '1');
        store.removeItem(storageKey + '-check');
        return store;
      } catch { return null; }
    }
    const shared = available('localStorage');
    const tab = available('sessionStorage');
    const storage = shared || tab;
    // Migra al primo aggiornamento della scheda già autenticata. Dopo Esci
    // una vecchia scheda non deve ripristinare la sua copia della sessione.
    const migrated = storageKey + '-migrated';
    if (shared && tab) {
      try {
        const legacyKey = prefix + sessionPath;
        const previous = tab.getItem(legacyKey);
        if (previous && !shared.getItem(migrated) && !shared.getItem(storageKey)) {
          shared.setItem(storageKey, previous);
        }
        if (shared.getItem(storageKey)) shared.setItem(migrated, '1');
        tab.removeItem(legacyKey);
        tab.removeItem(legacyKey + '-user');
      } catch { /* Il browser può limitare lo spazio disponibile. */ }
    }
    const db = window.supabase.createClient(url, key, {
      auth: {persistSession:!!storage, storage:storage || undefined, storageKey, autoRefreshToken:true, detectSessionInUrl:false},
      global: {fetch:(resource, init={})=>{
        if(init.signal || typeof AbortSignal==='undefined' || !AbortSignal.timeout) return fetch(resource,init);
        // L'indice della wiki è solo testo. Le tavole viaggiano separatamente.
        const illustrato=/\/rpc\/(wiki_immagini|inventari_personali)(?:\?|$)/.test(resource.url || String(resource));
        return fetch(resource,{...init,signal:AbortSignal.timeout(illustrato?120000:20000)});
      }}
    });
    // L'UID serve solo a rilevare un cambio di account. I permessi sono
    // verificati dalla funzione SQL con l'identità autenticata da Supabase.
    let owner = null, changed = () => {};
    async function sessionId() {
      const {data, error:err} = await db.auth.getSession();
      if (err) throw err;
      return data.session?.user?.id ?? null;
    }
    async function checkSession() {
      const id = await sessionId();
      if (id === owner) return true;
      owner = id;
      changed(Boolean(id));
      return false;
    }
    async function requireCurrentUser() {
      if (!await checkSession() || !owner) throw error('SESSION', 'Accesso cambiato.');
    }
    async function memberRpc(...params){
        await requireCurrentUser();
        const reader = owner;
        const result = await db.rpc(...params);
        await requireCurrentUser();
        if (reader !== owner) throw error('SESSION', 'Accesso cambiato.');
        if (result.status === 401) throw error('SESSION', 'Accedi di nuovo.');
        if (result.status === 403 && result.error?.code !== 'PT403') {
          throw error('DENIED', 'Accesso al documento non consentito.');
        }
        if (result.error) throw result.error;
        return result.data;
    }
    return {
      type:'cloud', persistent:!!shared,
      async hasSession() {
        owner = await sessionId();
        return Boolean(owner);
      },
      watchSession(callback) {
        if (!shared) return;
        changed = callback;
        const sync = () => checkSession().catch(() => { /* Riprova alla riattivazione. */ });
        window.addEventListener('storage', e => {
          if (e.key === storageKey || e.key === null) sync();
        });
        window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
        window.addEventListener('focus', sync);
      },
      async login(email, password) {
        const {data, error:err} = await db.auth.signInWithPassword({email, password});
        if (err) throw err;
        owner = data.user.id;
        shared?.setItem(migrated, '1');
      },
      async password(password) {
        await requireCurrentUser();
        const {error:err} = await db.auth.updateUser({password});
        if (err) throw err;
      },
      async logout() {
        if (!await checkSession() || !owner) return;
        const leaving = owner;
        owner = null;
        try {
          const {error:err}=await db.auth.signOut({scope:'local'});
          if(err)throw err;
        } catch (err) {
          if (storage && await sessionId().catch(() => leaving) === leaving) {
            storage.removeItem(storageKey);
            storage.removeItem(storageKey+'-user');
          }
          throw err;
        }
      },
      inventory:()=>memberRpc('inventario'),
      personal:(action='read',args={})=>memberRpc('inventari_personali',{p_action:action,p_args:args}),
      wiki:()=>memberRpc('wiki_indice'),
      wikiArt:(version,keys)=>memberRpc('wiki_immagini',{p_versione:version,p_chiavi:keys}),
      comments:(action='read',args={})=>memberRpc('commenti_wiki',{p_action:action,p_args:args}),
      async run(action, args = {}) {
        if (action !== 'read') await requireCurrentUser();
        const result = await db.rpc('catalogo', {p_action:action, p_args:args});
        if(result.error) {
          const err = result.error;
          if(result.status === 401) throw error('SESSION', 'Accedi di nuovo.');
          if(result.status === 403 && err.code!=='PT403') throw error('DENIED', 'Accesso alle liste non consentito.');
          throw err;
        }
        return result.data;
      }
    };
  }

  // Solo per provare le varie identità sullo stesso dispositivo, prima del collegamento.
  const keyDemo = 'senzanome:simulazione:v1';
  const keyComments = 'senzanome:commenti-wiki:v1';
  const keyImages = 'senzanome:immagini-commenti:v1';
  let fallback, active=pg[0], saved=true, personalStore, epoch=0;
  async function personal(action='read',args={}){
    personalStore??=window.apriBagaglioLocale({pg,author:()=>active,epoch:()=>epoch,error});
    return personalStore(action,args);
  }
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const imageId=id=>typeof id==='string'&&id.length===36&&uuid.test(id)&&id===id.toLowerCase();
  const member = id=>accounts.includes(id)&&(pg.includes(id)||id==='dm');
  function commentTarget(target, wiki){
    if(typeof target!=='string')return false;
    if(/^[a-z0-9-]+$/.test(target))return !wiki||wiki.entries.some(e=>e.id===target);
    const match=/^fonte\/([a-z0-9-]+)\/([1-9]\d{0,8})$/.exec(target);
    if(!match)return false;
    return !wiki||wiki.books.some(b=>b.id===match[1]&&+match[2]>=b.first&&+match[2]<b.first+b.pages.length);
  }
  function commentRows(){
    try {
      const saved=localStorage.getItem(keyComments),rows=JSON.parse(saved??'[]');
      const images=new Set();
      function validImages(ids){
        if(!Array.isArray(ids)||!ids.length||ids.length>4)return false;
        for(const id of ids){
          if(!imageId(id)||images.has(id))return false;
          images.add(id);
        }
        return true;
      }
      if(Array.isArray(rows)&&rows.every(c=>c&&typeof c.id==='string'&&uuid.test(c.id)&&member(c.author)&&commentTarget(c.target)&&
        Number.isSafeInteger(c.revision)&&c.revision>0&&typeof c.text==='string'&&
        (Object.hasOwn(c,'images')?validImages(c.images):c.text.trim())&&
        typeof c.createdAt==='string'&&Number.isFinite(Date.parse(c.createdAt))&&
        typeof c.updatedAt==='string'&&Number.isFinite(Date.parse(c.updatedAt))))return {rows,saved,images};
    } catch { /* Non sovrascrivere una raccolta illeggibile. */ }
    throw error('STORAGE','Non riesco a leggere i commenti salvati nel browser.');
  }
  // IndexedDB conserva il WebP binario, senza l'espansione del Base64.
  function imageBytes(data){
    const bytes=new Uint8Array(data.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=data.charCodeAt(i);
    return bytes;
  }
  function imageUri(bytes){
    const prefix='data:image/webp;base64,';
    if(bytes.toBase64)return prefix+bytes.toBase64();
    let data='';
    for(let i=0;i<bytes.length;i+=32768)data+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return prefix+window.btoa(data);
  }
  // La raccolta delle note contiene solo gli UUID. Le foto si leggono una
  // alla volta e le nuove foto di una nota si salvano in una transazione.
  async function commentImages({read,add=[],remove=[]}){
    try {
      const factory=window.indexedDB;
      if(!factory){
        // Browser senza IndexedDB. Annulla anche una scrittura parziale.
        const key=id=>keyImages+':'+id,written=[];
        if(read)return localStorage.getItem(key(read));
        try {
          for(const {id,uri} of add){
            localStorage.setItem(key(id),uri);
            written.push(id);
          }
        }catch(err){
          for(const id of written)localStorage.removeItem(key(id));
          throw err;
        }
        for(const id of remove)localStorage.removeItem(key(id));
        return;
      }
      const bytes=await new Promise((resolve,reject)=>{
        const open=factory.open(keyImages,1);
        open.onupgradeneeded=()=>open.result.createObjectStore('immagini');
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const db=open.result;
          let tx;
          try{
            tx=db.transaction('immagini',read?'readonly':'readwrite');
            const store=tx.objectStore('immagini');
            tx.onabort=()=>reject(tx.error);
            const request=read&&store.get(read);
            for(const {id,data} of add)store.add(imageBytes(data),id);
            for(const id of remove)store.delete(id);
            tx.oncomplete=()=>resolve(request?.result);
          }catch(err){tx?.abort();reject(err)}
          finally{db.close()}
        };
      });
      if(bytes!=null)return imageUri(bytes);
    }catch{throw error('STORAGE','Impossibile accedere alle immagini dei commenti.')}
  }
  async function comments(action='read',args={}){
    const author=active,session=epoch;
    if(!member(author))throw error('PT403','Accesso non consentito.');
    const fields={read:[],image:['id'],add:['target','text'],edit:['target','id','revision','text'],delete:['target','id','revision']};
    const writing=action!=='read'&&action!=='image',content=action==='add'||action==='edit';
    const current=()=>{if(session!==epoch)throw error('SESSION','Accesso cambiato.')};
    const invalid=()=>{throw error('PT400','Commento non valido.')};
    const conflict=()=>{throw error('PT409','Il commento è cambiato o è stato eliminato.')};
    if(typeof action!=='string'||!Object.hasOwn(fields,action)||!args||typeof args!=='object'||Array.isArray(args))invalid();
    let images;
    if(content&&Object.hasOwn(args,'images')){
      fields[action].push('images');
      if(!Array.isArray(args.images)||args.images.length>4)invalid();
      images=[...args.images];
    }
    if(Object.keys(args).length!==fields[action].length||!fields[action].every(k=>Object.hasOwn(args,k)))invalid();
    const {target,id,revision}=args;
    const text=typeof args.text==='string'?args.text.trim():'';
    if(action==='image'&&!imageId(id))invalid();
    if(writing&&!commentTarget(target,action==='add'?window.WIKI_LOCALE:null))invalid();
    if(content&&(typeof args.text!=='string'||text.includes('\0')||text.length>4000||[...text].length>2000))invalid();
    if((action==='edit'||action==='delete')&&
       (typeof id!=='string'||!uuid.test(id)||!Number.isInteger(revision)||revision<1||revision>9999999999))invalid();
    async function apply(){
      current();
      const {rows,saved,images:attached}=commentRows();
      if(action==='image'){
        if(!attached.has(id))conflict();
        const uri=await commentImages({read:id});
        current();
        if(uri==null||!commentRows().images.has(id))conflict();
        if(!window.immaginiWebP.valida(uri))throw error('STORAGE','Immagine danneggiata.');
        return uri;
      }
      const now=new Date().toISOString();
      let row;
      if(action==='add'){
        row={id:window.crypto.randomUUID(),target,author,text,createdAt:now,updatedAt:now,revision:1};
        rows.unshift(row);
      }else if(action==='edit'||action==='delete'){
        const i=rows.findIndex(c=>c.id===id.toLowerCase());
        row=rows[i];
        if(row&&row.author!==author)throw error('PT403','Puoi modificare solo i tuoi commenti.');
        if(row&&row.target!==target)invalid();
        if(!row||row.revision!==revision)conflict();
        if(action==='delete')rows.splice(i,1);
        else Object.assign(row,{text,updatedAt:now,revision:revision+1});
      }
      rows.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
      if(!writing)return rows;
      const previous=row.images||[],keep=[],add=[];
      if(content){
        for(const value of images??previous){
          if(imageId(value)){
            if(!previous.includes(value)||keep.includes(value))invalid();
            keep.push(value);
          }else{
            const data=window.immaginiWebP.dati(value);
            if(!data)invalid();
            const next=window.crypto.randomUUID();
            add.push({id:next,uri:value,data});
            keep.push(next);
          }
        }
        if(!text&&!keep.length)invalid();
        if(keep.length)row.images=keep;
        else delete row.images;
      }
      // Pubblica gli UUID solo dopo il commit. Senza Web Locks un'altra
      // scheda potrebbe aver salvato durante l'attesa di IndexedDB.
      if(add.length)await commentImages({add});
      try{
        current();
        if(add.length&&localStorage.getItem(keyComments)!==saved)conflict();
        localStorage.setItem(keyComments,JSON.stringify(rows));
      }catch(err){
        if(add.length)await commentImages({remove:add.map(item=>item.id)});
        if(err.code==='SESSION'||err.code==='PT409')throw err;
        throw error('STORAGE','Impossibile salvare il commento nel browser.');
      }
      // Dopo il salvataggio le vecchie immagini non sono più consultabili.
      const remove=previous.filter(id=>!keep.includes(id));
      if(remove.length)await commentImages({remove}).catch(()=>{});
      current();
      return rows;
    }
    // In più schede, rileggi le revisioni dentro lo stesso blocco della scrittura.
    if(writing&&window.navigator?.locks){
      try { return await window.navigator.locks.request(keyComments,apply); }
      catch(err){
        if(err.name==='SecurityError')throw error('STORAGE','Memoria del browser non disponibile.');
        throw err;
      }
    }
    return apply();
  }
  const emptyPage=()=>({entries:[],revision:0,published:false});
  const empty=()=>({shared:[], suggestions:[], pages:Object.fromEntries(accounts.map(id=>[id,emptyPage()]))});
  function read(){
    try {
      const data=JSON.parse((saved?localStorage.getItem(keyDemo):fallback)||'null')||empty();
      for(const id of accounts)data.pages[id]??=emptyPage();
      return data;
    }
    catch { saved=false; return JSON.parse(fallback||'null')||empty(); }
  }
  function store(data){
    fallback=JSON.stringify(data);
    try { if(saved) localStorage.setItem(keyDemo,fallback) } catch { saved=false }
  }
  const rank = s => ['forti','utili'].includes(s);
  function put(data, id, r){
    if(r&&data.shared.some(e=>e.item===id&&e.who===active&&e.rank===r))return;
    data.shared=data.shared.filter(e=>e.item!==id||e.who!==active);
    if(r) data.shared.push({item:id, who:active, rank:r});
  }
  function run(action,args={}){
    const data=read(), self=data.pages[active];
    const invalid=()=>{throw error('PT400','Scelta non valida.')};
    const conflict=()=>{throw error('PT409','La lista è cambiata. Aggiorna e riprova.')};
    if(!['read','publish','resolve','set_personal','reorder_shared'].includes(action) && !allowed.includes(args.item))invalid();
    switch(action){
      case 'read': break;
      case 'set_personal': {
        if(args.revision!==self.revision)conflict();
        const unique=new Set();
        for(const e of args.entries){
          const k=e.who+'-'+e.item;
          if(![...pg,'tutti'].includes(e.who)||!rank(e.rank)||!allowed.includes(e.item)||unique.has(k))invalid();
          unique.add(k);
        }
        self.entries=args.entries; self.revision++; break;
      }
      case 'publish':
        if(typeof args.published!=='boolean')invalid();
        self.published=args.published; break;
      case 'set_shared':
        if(!pg.includes(active))invalid();
        if(args.rank!==null&&!rank(args.rank))invalid();
        put(data, args.item, args.rank);break;
      case 'reorder_shared': {
        const {rank:r,before,order}=args;
        if(!pg.includes(active)||!rank(r)||Object.keys(args).length!==3||
           !Array.isArray(before)||!Array.isArray(order)||order.length<2||
           order.length!==before.length||new Set(order).size!==order.length||
           !order.every(id=>allowed.includes(id)&&before.includes(id)))invalid();
        const own=e=>e.who===active&&e.rank===r;
        const block=data.shared.filter(own);
        if(block.length!==before.length||block.some((e,i)=>e.item!==before[i]))conflict();
        let i=0;
        data.shared=data.shared.map(e=>own(e)?{...e,item:order[i++]}:e);
        break;
      }
      case 'suggest':
        if(!rank(args.rank)||!pg.includes(args.to)||args.to===active)invalid();
        data.suggestions=data.suggestions.filter(e=>e.from!==active||e.to!==args.to||e.item!==args.item);
        data.suggestions.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),from:active,to:args.to,item:args.item,rank:args.rank});break;
      case 'resolve': {
        if(!pg.includes(active)&&args.decision!=='cancel')invalid();
        const s=data.suggestions.find(e=>e.id===args.id);
        if(!s)conflict();
        if(args.decision==='cancel'){if(s.from!==active)invalid()}
        else if(s.to===active&&args.decision==='accept')put(data,s.item,s.rank);
        else if(s.to!==active||args.decision!=='reject')invalid();
        data.suggestions=data.suggestions.filter(e=>e.id!==s.id); break;
      }
      default: invalid();
    }
    if(action!=='read')store(data);
    return {
      me:active,shared:data.shared,personal:self.entries,revision:self.revision,published:self.published,
      others:accounts.filter(id=>id!==active&&data.pages[id].published).map(who=>({who,entries:data.pages[who].entries})),
      suggestions:data.suggestions.filter(e=>e.to===active||e.from===active)
    };
  }
  return {type:'demo',run,comments,personal,hasSession:async()=>true,as(id){
    if(accounts.includes(id)&&id!==active){epoch++;active=id}
  },saved:()=>saved};
};
