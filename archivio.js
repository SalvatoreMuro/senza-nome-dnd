/* La simulazione locale non usa account reali. Su un dominio pubblico il
   selettore di personaggio non è disponibile. È il database a stabilire il PG. */
window.apriArchivio = function (pg, allowed) {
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
    const storageKey = 'sn-' + new URL(url).hostname + '-' + location.pathname;
    let storage;
    try {
      sessionStorage.setItem(storageKey + '-check', '1');
      sessionStorage.removeItem(storageKey + '-check');
      storage = sessionStorage;
    } catch { storage = null; }
    const db = window.supabase.createClient(url, key, {
      auth: {persistSession:!!storage, storage:storage || undefined, storageKey, autoRefreshToken:true, detectSessionInUrl:false},
      global: {fetch:(resource, init={})=>{
        if(init.signal || typeof AbortSignal==='undefined' || !AbortSignal.timeout) return fetch(resource,init);
        return fetch(resource,{...init,signal:AbortSignal.timeout(20000)});
      }}
    });
    return {
      type:'cloud',
      async hasSession() {
        const {data, error:err} = await db.auth.getSession();
        if (err) throw err;
        return Boolean(data.session);
      },
      async login(email, password) {
        const {error:err} = await db.auth.signInWithPassword({email, password});
        if (err) throw err;
      },
      async password(password) {
        const {error:err} = await db.auth.updateUser({password});
        if (err) throw err;
      },
      async logout() {
        try {
          const {error:err}=await db.auth.signOut({scope:'local'});
          if(err)throw err;
        } finally {
          storage?.removeItem(storageKey);
          storage?.removeItem(storageKey+'-user');
        }
      },
      async run(action, args = {}) {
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
  const empty=()=>({shared:[], suggestions:[], pages:Object.fromEntries(pg.map(id=>[id,{entries:[],revision:0,published:false}]))});
  function read(){
    try { if(!saved) return JSON.parse(fallback||'null')||empty(); return JSON.parse(localStorage.getItem(keyDemo)||'null')||empty(); }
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
        if(args.rank!==null&&!rank(args.rank))invalid();
        put(data, args.item, args.rank);break;
      case 'suggest':
        if(!rank(args.rank)||!pg.includes(args.to)||args.to===active)invalid();
        data.suggestions=data.suggestions.filter(e=>e.from!==active||e.to!==args.to||e.item!==args.item);
        data.suggestions.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),from:active,to:args.to,item:args.item,rank:args.rank});break;
      case 'resolve': {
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
      others:pg.filter(id=>id!==active&&data.pages[id].published).map(who=>({who,entries:data.pages[who].entries})),
      suggestions:data.suggestions.filter(e=>e.to===active||e.from===active)
    };
  }
  return {type:'demo',run,hasSession:async()=>true,as(id){if(pg.includes(id))active=id},saved:()=>saved};
};
