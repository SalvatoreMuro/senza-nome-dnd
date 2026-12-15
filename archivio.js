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
    const storageKey = prefix + location.pathname.replace(/\/index\.html$/i, '/');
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
        const legacyKey = prefix + location.pathname;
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
        return fetch(resource,{...init,signal:AbortSignal.timeout(20000)});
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
  let fallback, active=pg[0], saved=true;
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
    data.shared=data.shared.filter(e=>e.item!==id||e.who!==active);
    if(r) data.shared.push({item:id, who:active, rank:r});
  }
  function run(action,args={}){
    const data=read(), self=data.pages[active];
    const invalid=()=>{throw error('PT400','Scelta non valida.')};
    const conflict=()=>{throw error('PT409','La lista è cambiata. Aggiorna e riprova.')};
    if(!['read','publish','resolve','set_personal'].includes(action) && !allowed.includes(args.item))invalid();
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
  return {type:'demo',run,hasSession:async()=>true,as(id){if(accounts.includes(id))active=id},saved:()=>saved};
};
