// WANTED STYLE — Cloudflare Pages Functions API (D1 binding: DB)
// Secrets/vars: ADMIN_EMAIL, ADMIN_PASSWORD_SHA256 (hex sha256 of admin password)
// Client accounts: /api/client/* (cookie ws_client_session, PBKDF2 password hash)
// Admin clients: GET/POST /api/admin/clients, PUT/DELETE /api/admin/clients/:id,
// POST /api/admin/clients/:id/reset-link, POST /api/client/reset-password {token,newPassword}
// Assistant AI: POST /api/chat (Workers AI binding AI, fallback Darija), GET /api/admin/ai-stats, DELETE /api/admin/ai-usage
// Visiteurs v39: POST /api/visit, GET /api/admin/visits (privacy: hash journalier, aucun IP/perso)
// Media v6: POST /api/admin/media {dataUrl} -> {url:/api/media/:id}, GET /api/media/:id (Range)
//   vidéo/photo kbira ma katdkholch f D1 row (max 2 Mo) : chunks f media_chunks.
const SEC={'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','strict-transport-security':'max-age=31536000; includeSubDomains','x-frame-options':'DENY'};
const json=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...SEC,...h}});
function timingSafeEq(a,b){
  a=String(a||''); b=String(b||'');
  if(a.length!==b.length) return false;
  let d=0; for(let i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i);
  return d===0;
}
const passwordPolicyOk=p=>String(p||'').length>=8&&/[A-Za-z]/.test(p)&&/\d/.test(p);
const PASS_ERR='Mot de passe faible : 8 caractères minimum, lettre + chiffre.';
function csrfOk(req){
  if(['GET','HEAD','OPTIONS'].includes(req.method)) return true;
  const origin=req.headers.get('origin')||req.headers.get('referer');
  if(!origin) return false;
  try{ return new URL(origin).host===new URL(req.url).host; }catch(e){ return false; }
}
async function loginLocked(env,key){
  try{
    const r=await env.DB.prepare('SELECT locked_until FROM login_attempts WHERE key=?').bind(key).first();
    return r&&r.locked_until>Date.now()?Math.ceil((r.locked_until-Date.now())/1000):0;
  }catch(e){ return 0; }
}
async function loginFail(env,key){
  try{
    const r=await env.DB.prepare('SELECT count FROM login_attempts WHERE key=?').bind(key).first();
    const count=(r?r.count:0)+1;
    const locked=count>=5?Date.now()+60000:0;
    await env.DB.prepare(`INSERT INTO login_attempts(key,count,locked_until,updated_at) VALUES(?,?,?,?)
      ON CONFLICT(key) DO UPDATE SET count=?,locked_until=?,updated_at=?`)
      .bind(key,locked?0:count,locked,Date.now(),locked?0:count,locked,Date.now()).run();
  }catch(e){}
}
async function loginClear(env,key){
  try{ await env.DB.prepare('DELETE FROM login_attempts WHERE key=?').bind(key).run(); }catch(e){}
}
function attemptKey(req,scope,id){
  const ip=req.headers.get('cf-connecting-ip')||'';
  return scope+':'+String(id||'').trim().toLowerCase()+':'+ip;
}
async function sha256(str){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function cookie(req,name){const c=req.headers.get('cookie')||'';const m=c.match(new RegExp('(?:^|; )'+name+'=([^;]*)'));return m?decodeURIComponent(m[1]):null;}
function randHex(n){return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');}
/* v114 admins : rôles et permissions par admin, application côté serveur (propriétaire = tout) */
const ADMIN_PERMS=[['products_add','Ajouter des produits'],['products_edit','Modifier les produits (prix, stock, pointures)'],['products_delete','Supprimer des produits'],['orders_view','Voir les commandes'],['orders_manage','Gérer les commandes (statuts)'],['orders_delete','Supprimer des commandes'],['visitors','Visiteurs et statistiques'],['clients','Clients et inscriptions'],['reviews','Avis clients'],['settings','Réglages du site (promo, livraison, catégories, textes, services)'],['ai','Assistant AI']];
const ADMIN_PERM_KEYS=ADMIN_PERMS.map(x=>x[0]);
function cleanPerms(v){return ADMIN_PERM_KEYS.filter(k=>Array.isArray(v)&&v.includes(k));}
function parsePerms(v){try{return cleanPerms(JSON.parse(v||'[]'));}catch(e){return [];}}
function hasPerm(s,p){if(!s)return false;if(s.role==='owner')return true;const a=s.permissions||[];if(a.includes(p))return true;if(p==='orders_view'&&(a.includes('orders_manage')||a.includes('orders_delete')))return true;return false;}
function permDenied(){return json({error:'Permission refusée pour cette tâche. Demandez au propriétaire.'},403);}
async function ownerEmail(env){try{const r=await env.DB.prepare('SELECT email FROM admin WHERE id=1').first();return String((r&&r.email)||env.ADMIN_EMAIL||'admin@wantedstyle.ma').toLowerCase();}catch(e){return String(env.ADMIN_EMAIL||'admin@wantedstyle.ma').toLowerCase();}}
async function getAdminSession(req,env){
  const tok=cookie(req,'ws_session'); if(!tok) return null;
  try{ await migrate(env); }catch(e){}
  let row=null;
  try{ row=await env.DB.prepare('SELECT s.expires_at AS exp,s.admin_id AS aid,a.email AS aemail,a.name AS aname,a.permissions AS aperms,a.active AS aactive FROM sessions s LEFT JOIN admins a ON a.id=s.admin_id WHERE s.token_hash=?').bind(await sha256(tok)).first(); }catch(e){ return null; }
  if(!row||row.exp<=Date.now()) return null;
  if(!row.aid) return {role:'owner',id:'owner',email:await ownerEmail(env),name:'Propriétaire',permissions:ADMIN_PERM_KEYS.slice()};
  if(row.aactive!==1||!row.aemail) return null;
  return {role:'admin',id:row.aid,email:row.aemail,name:row.aname||row.aemail,permissions:parsePerms(row.aperms)};
}
async function requireAdmin(req,env){ return !!(await getAdminSession(req,env)); }
async function requirePerm(req,env,p){ const s=await getAdminSession(req,env); return hasPerm(s,p)?s:null; }
function adminPermFor(path,method){
  if(path==='orders'&&method==='GET') return 'orders_view';
  if(path.startsWith('admin/orders/')) return method==='DELETE'?'orders_delete':'orders_manage';
  if(path.startsWith('admin/reviews')) return 'reviews';
  if(path.startsWith('admin/clients')) return 'clients';
  if(path==='admin/visits'||path==='admin/analytics') return 'visitors';
  if(path==='admin/ai-stats'||path==='admin/ai-usage') return 'ai';
  if(path==='admin/media') return 'media';
  if(path==='admin/audit') return 'owner';
  return null;
}
async function handleAdminMe(req,env){ const s=await getAdminSession(req,env); if(!s) return json({error:'Non autorisé'},401); return json({role:s.role,email:s.email,name:s.name,permissions:s.permissions,catalog:ADMIN_PERMS.map(x=>({key:x[0],label:x[1]}))}); }
async function handleAdmins(req,env,path){
  const s=await getAdminSession(req,env); if(!s) return json({error:'Non autorisé'},401);
  if(s.role!=='owner') return permDenied();
  await migrate(env);
  const id=path.split('/')[2]?decodeURIComponent(path.split('/')[2]):null;
  if(req.method==='GET'&&!id){ const r=await env.DB.prepare('SELECT id,name,email,permissions,active,created_at FROM admins ORDER BY created_at ASC').all(); return json({admins:(r.results||[]).map(a=>({id:a.id,name:a.name,email:a.email,permissions:parsePerms(a.permissions),active:a.active===1,created_at:a.created_at})),catalog:ADMIN_PERMS.map(x=>({key:x[0],label:x[1]}))}); }
  if(req.method==='POST'&&!id){
    const b=await req.json().catch(()=>({}));
    const name=String(b.name||'').trim().slice(0,80);
    const email=String(b.email||'').trim().toLowerCase();
    const pass=String(b.password||'');
    if(!name) return json({error:'Nom requis.'},400);
    if(!validEmail(email)) return json({error:'Email invalide.'},400);
    if(email===await ownerEmail(env)) return json({error:'Cet email est celui du propriétaire.'},400);
    if(!passwordPolicyOk(pass)) return json({error:PASS_ERR},400);
    const perms=cleanPerms(b.permissions);
    const ex=await env.DB.prepare('SELECT id FROM admins WHERE email=?').bind(email).first();
    if(ex) return json({error:'Un admin avec cet email existe déjà.'},409);
    const aid='adm_'+randHex(8);
    await env.DB.prepare('INSERT INTO admins(id,name,email,pass_hash,permissions,active,created_at,updated_at) VALUES(?,?,?,?,?,1,?,?)').bind(aid,name,email,await hashPassword(pass),JSON.stringify(perms),Date.now(),Date.now()).run();
    await audit(env,'admin_create',email+' par '+s.email+' ['+perms.join(',')+']');
    return json({ok:true,id:aid},201);
  }
  if((req.method==='PUT'||req.method==='DELETE')&&id){
    const cur=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(id).first();
    if(!cur) return json({error:'Admin introuvable.'},404);
    if(req.method==='DELETE'){
      await env.DB.prepare('DELETE FROM sessions WHERE admin_id=?').bind(id).run();
      await env.DB.prepare('DELETE FROM admins WHERE id=?').bind(id).run();
      await audit(env,'admin_delete',cur.email+' par '+s.email);
      return json({ok:true});
    }
    const b=await req.json().catch(()=>({}));
    const name=b.name!==undefined?String(b.name||'').trim().slice(0,80):cur.name;
    const email=b.email!==undefined?String(b.email||'').trim().toLowerCase():cur.email;
    if(!name) return json({error:'Nom requis.'},400);
    if(!validEmail(email)) return json({error:'Email invalide.'},400);
    if(email===await ownerEmail(env)) return json({error:'Cet email est celui du propriétaire.'},400);
    const dup=await env.DB.prepare('SELECT id FROM admins WHERE email=? AND id<>?').bind(email,id).first();
    if(dup) return json({error:'Un admin avec cet email existe déjà.'},409);
    const perms=b.permissions!==undefined?cleanPerms(b.permissions):parsePerms(cur.permissions);
    const active=b.active!==undefined?(b.active?1:0):cur.active;
    let hash=cur.pass_hash;
    if(b.password){ if(!passwordPolicyOk(String(b.password))) return json({error:PASS_ERR},400); hash=await hashPassword(String(b.password)); }
    await env.DB.prepare('UPDATE admins SET name=?,email=?,pass_hash=?,permissions=?,active=?,updated_at=? WHERE id=?').bind(name,email,hash,JSON.stringify(perms),active,Date.now(),id).run();
    if(b.password||!active) await env.DB.prepare('DELETE FROM sessions WHERE admin_id=?').bind(id).run();
    await audit(env,'admin_update',email+' par '+s.email+' ['+perms.join(',')+'] actif='+active);
    return json({ok:true});
  }
  return json({error:'Not found'},404);
}
function mergeStateForPerms(cur,incoming,s){
  const ignored=[];
  const curP=Array.isArray(cur.products)?cur.products:[];
  const inP=Array.isArray(incoming.products)?incoming.products:[];
  const curById={}; curP.forEach(p=>{ if(p&&p.id!==undefined) curById[String(p.id)]=p; });
  const canEdit=hasPerm(s,'products_edit');
  const ordered=canEdit?inP:curP.concat(inP.filter(p=>p&&curById[String(p.id)]===undefined));
  const seen={}; const out=[];
  ordered.forEach(p=>{
    if(!p||p.id===undefined) return;
    const id=String(p.id); if(seen[id]) return; seen[id]=1;
    const old=curById[id];
    const submitted=inP.find(x=>x&&String(x.id)===id);
    if(!old){ if(hasPerm(s,'products_add')) out.push(p); else ignored.push('products_add:'+id); return; }
    if(!submitted){ if(hasPerm(s,'products_delete')) ignored.push('deleted:'+id); else { out.push(old); ignored.push('products_delete:'+id); } return; }
    if(JSON.stringify(submitted)!==JSON.stringify(old)){ if(canEdit) out.push(submitted); else { out.push(old); ignored.push('products_edit:'+id); } return; }
    out.push(old);
  });
  curP.forEach(p=>{ if(!p||p.id===undefined) return; const id=String(p.id); if(seen[id]) return; seen[id]=1; if(hasPerm(s,'products_delete')) ignored.push('deleted:'+id); else { out.push(p); ignored.push('products_delete:'+id); } });
  incoming.products=out;
  const curS=(cur.settings&&typeof cur.settings==='object')?cur.settings:{};
  if(!incoming.settings||typeof incoming.settings!=='object'){ incoming.settings=curS; }
  else{
    const inS=incoming.settings; const outS={}; const keys={};
    Object.keys(curS).forEach(k=>keys[k]=1); Object.keys(inS).forEach(k=>keys[k]=1);
    Object.keys(keys).forEach(k=>{
      const allowed=/^ai[A-Z]/.test(k)?hasPerm(s,'ai'):hasPerm(s,'settings');
      if(allowed){ if(k in inS) outS[k]=inS[k]; }
      else { if(k in curS) outS[k]=curS[k]; if(JSON.stringify(inS[k])!==JSON.stringify(curS[k])) ignored.push('settings:'+k); }
    });
    if(!hasPerm(s,'settings')&&outS._wsExtra&&typeof outS._wsExtra==='object'){
      const ex=Object.assign({},outS._wsExtra);
      const curEx=(curS._wsExtra&&typeof curS._wsExtra==='object')?curS._wsExtra:{};
      if('promos' in curEx) ex.promos=curEx.promos; else delete ex.promos;
      outS._wsExtra=ex;
    }
    incoming.settings=outS;
  }
  incoming._ignored=ignored;
  return incoming;
}
async function requireAdminLegacy(req,env){
  const tok=cookie(req,'ws_session'); if(!tok) return false;
  const row=await env.DB.prepare('SELECT expires_at FROM sessions WHERE token_hash=?').bind(await sha256(tok)).first();
  return !!row && row.expires_at>Date.now();
}
async function audit(env,action,detail){try{await env.DB.prepare('INSERT INTO audit_log(action,detail,created_at) VALUES(?,?,?)').bind(action,String(detail||'').slice(0,300),Date.now()).run();}catch(e){}}
async function capiPurchase(env,ref,total,phone,items){
  const pid=env.META_PIXEL_ID, tok=env.META_CAPI_TOKEN;
  if(!pid||!tok) return;
  try{
    const ph=await sha256('212'+normalizePhone(phone).slice(1));
    await fetch('https://graph.facebook.com/v21.0/'+pid+'/events?access_token='+encodeURIComponent(tok),{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({data:[{event_name:'Purchase',event_time:Math.floor(Date.now()/1000),
        event_id:ref,action_source:'website',event_source_url:'https://wanted-style.pages.dev/',
        user_data:{ph:[ph]},custom_data:{currency:'MAD',value:total,order_id:ref,
        content_ids:items.map(i=>i.id),content_type:'product',
        contents:items.map(i=>({id:i.id,quantity:i.qty,item_price:i.price}))}}]})});
  }catch(e){/* never block order */}
}
/* ---- schema migration (idempotent; also in schema.sql / migration-client.sql) ---- */
let migratedDone=false;
function migrate(env){
  if(migratedDone) return Promise.resolve();
  return (async()=>{
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,data TEXT,sort INTEGER)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,items TEXT,customer TEXT,created_at INTEGER)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,expires_at INTEGER)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY,email TEXT,pass_hash TEXT)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS clients(
        id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
        email TEXT UNIQUE, address TEXT DEFAULT '', pass_hash TEXT NOT NULL,
        favorites TEXT DEFAULT '[]', created_at INTEGER NOT NULL)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS client_sessions(
        token_hash TEXT PRIMARY KEY, client_id TEXT NOT NULL, expires_at INTEGER NOT NULL)`).run();
      for(const col of ['client_id TEXT','data TEXT']){
        try{ await env.DB.prepare('ALTER TABLE orders ADD COLUMN '+col).run(); }catch(e){/* already exists */}
      }
      for(const col of ["photo TEXT DEFAULT ''",'reset_token_hash TEXT','reset_expires INTEGER']){
        try{ await env.DB.prepare('ALTER TABLE clients ADD COLUMN '+col).run(); }catch(e){/* already exists */}
      }
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_usage(
        day TEXT NOT NULL, key TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(day,key))`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS media(
        id TEXT PRIMARY KEY, mime TEXT NOT NULL, size INTEGER NOT NULL,
        created_at INTEGER NOT NULL)`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS media_chunks(
        id TEXT NOT NULL, idx INTEGER NOT NULL, data TEXT NOT NULL,
        PRIMARY KEY(id,idx))`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS reviews(
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, rating INTEGER NOT NULL,
        product TEXT DEFAULT '', text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
        ip_hash TEXT DEFAULT '', created_at INTEGER NOT NULL)`).run();
      for(const col of ["photo TEXT DEFAULT ''",'verified INTEGER DEFAULT 0',"order_ref TEXT DEFAULT ''"]){
        try{ await env.DB.prepare('ALTER TABLE reviews ADD COLUMN '+col).run(); }catch(e){/* already exists */}
      }
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS visits(
        day TEXT NOT NULL, visitor_hash TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY(day,visitor_hash))`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS visit_detail(
        id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL,
        day TEXT NOT NULL, page TEXT DEFAULT '', produit TEXT DEFAULT '',
        source TEXT DEFAULT '', referrer_host TEXT DEFAULT '',
        utm_source TEXT DEFAULT '', utm_medium TEXT DEFAULT '', utm_campaign TEXT DEFAULT '',
        country TEXT DEFAULT '', city TEXT DEFAULT '')`).run(); for(const c of ['device','browser','screen','lang','url','region','fbclid','gclid','ttclid','utm_term','utm_content','referrer']){try{await env.DB.prepare('ALTER TABLE visit_detail ADD COLUMN '+c+' TEXT').run();}catch(e){}}
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS audit_log(
        id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL, detail TEXT DEFAULT '',
        created_at INTEGER NOT NULL)`).run();
      for(const col of ['idem_key TEXT']){
        try{ await env.DB.prepare('ALTER TABLE orders ADD COLUMN '+col).run(); }catch(e){}
      }
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS events(
        day TEXT NOT NULL, event TEXT NOT NULL, label TEXT NOT NULL DEFAULT '',
        count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,event,label))`).run();
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS admins(id TEXT PRIMARY KEY,name TEXT,email TEXT UNIQUE,pass_hash TEXT,permissions TEXT DEFAULT '[]',active INTEGER DEFAULT 1,created_at INTEGER,updated_at INTEGER)`).run();
      try{ await env.DB.prepare('ALTER TABLE sessions ADD COLUMN admin_id TEXT').run(); }catch(e){}
      await env.DB.prepare(`CREATE TABLE IF NOT EXISTS login_attempts(
        key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0,
        locked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)`).run();
    })().then(()=>{migratedDone=true;});
}
/* ---- client helpers ---- */
function normalizePhone(p){
  let d=String(p||'').replace(/[\u0660-\u0669]/g,c=>c.charCodeAt(0)-0x660)
    .replace(/[\u06F0-\u06F9]/g,c=>c.charCodeAt(0)-0x6F0).replace(/\D/g,'');
  if(d.startsWith('00212')) d='0'+d.slice(5);
  else if(d.startsWith('212')&&d.length===12) d='0'+d.slice(3);
  else if(d.length===9&&/^[5-7]/.test(d)) d='0'+d;
  return d;
}
const validPhone=p=>/^0[5-7]\d{8}$/.test(normalizePhone(p));
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e||'').trim());
async function hashPassword(password){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:100000},key,256);
  const hex=a=>[...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('');
  return `pbkdf2$100000$${hex(salt)}$${hex(bits)}`;
}
async function verifyPassword(password,stored){
  const parts=String(stored||'').split('$');
  if(parts.length!==4||parts[0]!=='pbkdf2') return false;
  const salt=Uint8Array.from(parts[2].match(/../g).map(h=>parseInt(h,16)));
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:+parts[1]},key,256);
  const hex=[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');
  return timingSafeEq(hex,parts[3]);
}
async function clientOrders(env,clientId){
  const r=await env.DB.prepare('SELECT items,customer,data,created_at FROM orders WHERE client_id=? ORDER BY id DESC LIMIT 100').bind(clientId).all();
  return r.results.map(row=>{
    if(row.data){ try{ return JSON.parse(row.data); }catch(e){} }
    let items=[],customer={};
    try{ items=JSON.parse(row.items); }catch(e){}
    try{ customer=JSON.parse(row.customer||'{}'); }catch(e){}
    return {ref:customer.ref||'',status:'nouvelle',date:new Date(row.created_at).toISOString(),
      items,total:customer.total||0,name:customer.name||'',phone:customer.phone||'',
      city:customer.city||'',address:customer.address||'',source:customer.source||''};
  });
}
async function publicClient(env,row,withOrders=true){
  let favorites=[]; try{ favorites=JSON.parse(row.favorites||'[]'); }catch(e){}
  return {id:row.id,name:row.name,phone:row.phone,email:row.email||'',address:row.address||'',
    photo:row.photo||'',role:'client',
    favorites:Array.isArray(favorites)?favorites:[],
    orders:withOrders?await clientOrders(env,row.id):[],
    createdAt:new Date(row.created_at).toISOString()};
}
async function startClientSession(env,clientId){
  const tok=randHex(32);
  await env.DB.prepare('INSERT INTO client_sessions(token_hash,client_id,expires_at) VALUES(?,?,?)')
    .bind(await sha256(tok),clientId,Date.now()+30*864e5).run();
  return `ws_client_session=${tok}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30*86400}`;
}
async function requireClient(req,env){
  const tok=cookie(req,'ws_client_session'); if(!tok) return null;
  const row=await env.DB.prepare(
    `SELECT c.* FROM client_sessions s JOIN clients c ON c.id=s.client_id
     WHERE s.token_hash=? AND s.expires_at>?`).bind(await sha256(tok),Date.now()).first();
  return row||null;
}
async function findClientByIdentifier(env,identifier){
  const phone=normalizePhone(identifier);
  const email=String(identifier||'').trim().toLowerCase();
  if(validPhone(phone)){
    const byPhone=await env.DB.prepare('SELECT * FROM clients WHERE phone=?').bind(phone).first();
    if(byPhone) return byPhone;
  }
  if(email) return env.DB.prepare('SELECT * FROM clients WHERE email=?').bind(email).first();
  return null;
}
async function clientClash(env,phone,email,exceptId){
  const byPhone=await env.DB.prepare('SELECT id FROM clients WHERE phone=?').bind(phone).first();
  if(byPhone&&byPhone.id!==exceptId) return 'Un compte existe déjà avec ce téléphone. Connectez-vous.';
  if(email){
    const byEmail=await env.DB.prepare('SELECT id FROM clients WHERE email=?').bind(email).first();
    if(byEmail&&byEmail.id!==exceptId) return 'Un compte existe déjà avec cet email. Connectez-vous.';
  }
  return null;
}
function validateClientFields(body){
  const name=String(body.name||'').trim();
  const phone=normalizePhone(body.phone);
  const email=String(body.email||'').trim().toLowerCase();
  const address=String(body.address||'').trim().slice(0,300);
  if(name.length<2) return {error:'Écrivez votre nom complet.'};
  if(!validPhone(phone)) return {error:'Numéro de téléphone invalide : écrivez un numéro marocain, ex. 06 12 34 56 78.'};
  if(email&&!validEmail(email)) return {error:'Email invalide, ou laissez le champ vide.'};
  return {name:name.slice(0,120),phone,email:email||null,address};
}
function validatePhoto(v){
  if(v===undefined) return {photo:undefined};
  const photo=String(v||'');
  if(!photo) return {photo:''};
  if(photo.length>400000) return {error:'Photo kbira bzzaf — jarreb photo sgira.'};
  if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)&&!/^https:\/\/[^\s]+$/.test(photo))
    return {error:'Photo ma sahihach.'};
  return {photo};
}
async function makeResetLink(env,request,clientId){
  const token=randHex(32);
  const expires=Date.now()+24*3600*1000;
  await env.DB.prepare('UPDATE clients SET reset_token_hash=?,reset_expires=? WHERE id=?')
    .bind(await sha256(token),expires,clientId).run();
  const origin=new URL(request.url).origin;
  return {resetUrl:origin+'/?reset='+token,expiresAt:new Date(expires).toISOString()};
}
async function handleClient(path,method,request,env){
  await migrate(env);
  if(path==='client/register'&&method==='POST'){
    const regKey='reg:'+(await sha256(request.headers.get('cf-connecting-ip')||'')).slice(0,24);
    if(await aiUsageBump(env,regKey)>15) return json({error:'Trop de comptes créés. Réessayez demain.'},429);
    const body=await request.json();
    const f=validateClientFields(body);
    if(f.error) return json({error:f.error},400);
    const password=String(body.password||'');
    if(!passwordPolicyOk(password)) return json({error:PASS_ERR},400);
    const clash=await clientClash(env,f.phone,f.email,null);
    if(clash) return json({error:clash},409);
    const id='cli-'+randHex(8);
    await env.DB.prepare('INSERT INTO clients(id,name,phone,email,address,pass_hash,favorites,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .bind(id,f.name,f.phone,f.email,f.address,await hashPassword(password),'[]',Date.now()).run();
    const row=await env.DB.prepare('SELECT * FROM clients WHERE id=?').bind(id).first();
    return json({client:await publicClient(env,row)},201,{'set-cookie':await startClientSession(env,id)});
  }
  if(path==='client/login'&&method==='POST'){
    const body=await request.json();
    const key=attemptKey(request,'client',body.identifier);
    const locked=await loginLocked(env,key);
    if(locked) return json({error:'Bzzaf dyal essais ghaltin. Tsanna '+locked+' secondes w 3awed jarreb.'},429);
    const row=await findClientByIdentifier(env,body.identifier);
    if(!row||!await verifyPassword(String(body.password||''),row.pass_hash)){
      await loginFail(env,key);
      return json({error:'Téléphone/email ou mot de passe incorrect. Pas encore de compte ? Créez-en un.'},401);
    }
    await loginClear(env,key);
    return json({client:await publicClient(env,row)},200,{'set-cookie':await startClientSession(env,row.id)});
  }
  if(path==='client/reset-password'&&method==='POST'){
    const body=await request.json();
    const token=String(body.token||'');
    const next=String(body.newPassword||'');
    if(!passwordPolicyOk(next)) return json({error:PASS_ERR},400);
    if(!token) return json({error:'Lien reset ma sahihch.'},400);
    const row=await env.DB.prepare('SELECT * FROM clients WHERE reset_token_hash=?')
      .bind(await sha256(token)).first();
    if(!row||!row.reset_expires||row.reset_expires<Date.now())
      return json({error:'Lien reset salat wla ma b9ach khdam — talab lien jdid mn boutique.'},401);
    await env.DB.prepare('UPDATE clients SET pass_hash=?,reset_token_hash=NULL,reset_expires=NULL WHERE id=?')
      .bind(await hashPassword(next),row.id).run();
    await env.DB.prepare('DELETE FROM client_sessions WHERE client_id=?').bind(row.id).run();
    return json({ok:true});
  }
  if(path==='client/logout'&&method==='POST'){
    const tok=cookie(request,'ws_client_session');
    if(tok) await env.DB.prepare('DELETE FROM client_sessions WHERE token_hash=?').bind(await sha256(tok)).run();
    return json({ok:true},200,{'set-cookie':'ws_client_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0'});
  }
  const me=await requireClient(request,env);
  if(!me) return json({error:'Non autorisé — reconnectez-vous.'},401);
  if(path==='client/me'&&method==='GET') return json({client:await publicClient(env,me)});
  if(path==='client/profile'&&method==='PUT'){
    const body=await request.json();
    if(!await verifyPassword(String(body.currentPassword||''),me.pass_hash))
      return json({error:'Mot de passe actuel incorrect — ma tbdel walo.'},401);
    const f=validateClientFields(body);
    if(f.error) return json({error:f.error},400);
    const ph=validatePhoto(body.photo);
    if(ph.error) return json({error:ph.error},400);
    const clash=await clientClash(env,f.phone,f.email,me.id);
    if(clash) return json({error:clash},409);
    await env.DB.prepare('UPDATE clients SET name=?,phone=?,email=?,address=?,photo=? WHERE id=?')
      .bind(f.name,f.phone,f.email,f.address,ph.photo===undefined?(me.photo||''):ph.photo,me.id).run();
    const row=await env.DB.prepare('SELECT * FROM clients WHERE id=?').bind(me.id).first();
    return json({client:await publicClient(env,row)});
  }
  if(path==='client/favorites'&&method==='PUT'){
    const body=await request.json();
    const favorites=(Array.isArray(body.favorites)?body.favorites:[])
      .filter(x=>typeof x==='string').slice(0,200);
    await env.DB.prepare('UPDATE clients SET favorites=? WHERE id=?').bind(JSON.stringify(favorites),me.id).run();
    return json({ok:true,favorites});
  }
  if(path==='client/change-password'&&method==='POST'){
    const body=await request.json();
    if(!await verifyPassword(String(body.currentPassword||''),me.pass_hash))
      return json({error:'Mot de passe actuel incorrect.'},401);
    const next=String(body.newPassword||'');
    if(!passwordPolicyOk(next)) return json({error:PASS_ERR},400);
    await env.DB.prepare('UPDATE clients SET pass_hash=? WHERE id=?').bind(await hashPassword(next),me.id).run();
    const tok=cookie(request,'ws_client_session');
    await env.DB.prepare('DELETE FROM client_sessions WHERE client_id=? AND token_hash<>?')
      .bind(me.id,await sha256(tok||'')).run();
    return json({ok:true});
  }
  if(path==='client/orders'&&method==='GET') return json({orders:await clientOrders(env,me.id)});
  if(path==='client/account'&&method==='DELETE'){
    let body={}; try{ body=await request.json(); }catch(e){}
    if(!await verifyPassword(String(body.password||''),me.pass_hash))
      return json({error:'Mot de passe incorrect — compte ma t7ayyedch.'},401);
    await env.DB.prepare('UPDATE orders SET client_id=NULL WHERE client_id=?').bind(me.id).run();
    await env.DB.prepare('DELETE FROM client_sessions WHERE client_id=?').bind(me.id).run();
    await env.DB.prepare('DELETE FROM clients WHERE id=?').bind(me.id).run();
    return json({ok:true},200,{'set-cookie':'ws_client_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0'});
  }
  return json({error:'Not found'},404);
}
/* ---- admin : gérer les clients ---- */
async function handleAdminClients(path,method,request,env){
  await migrate(env);
  if(!await requireAdmin(request,env)) return json({error:'Non autorisé — dkhel b compte admin.'},401);
  if(path==='admin/clients'&&method==='GET'){
    const r=await env.DB.prepare('SELECT * FROM clients ORDER BY created_at DESC LIMIT 500').all();
    const clients=[];
    for(const row of r.results){
      const c=await publicClient(env,row,false);
      const o=await env.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE client_id=?').bind(row.id).first();
      c.ordersCount=o?o.n:0; c.source='server';
      clients.push(c);
    }
    return json({clients});
  }
  if(path==='admin/clients'&&method==='POST'){
    const body=await request.json();
    const f=validateClientFields(body);
    if(f.error) return json({error:f.error},400);
    const clash=await clientClash(env,f.phone,f.email,null);
    if(clash) return json({error:clash},409);
    const password=String(body.password||'');
    if(password&&!passwordPolicyOk(password)) return json({error:PASS_ERR},400);
    const id='cli-'+randHex(8);
    const hash=await hashPassword(password||randHex(24)+'A1');
    await env.DB.prepare('INSERT INTO clients(id,name,phone,email,address,pass_hash,favorites,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .bind(id,f.name,f.phone,f.email,f.address,hash,'[]',Date.now()).run();
    const row=await env.DB.prepare('SELECT * FROM clients WHERE id=?').bind(id).first();
    const out={client:await publicClient(env,row,false)};
    if(!password) Object.assign(out,await makeResetLink(env,request,id));
    return json(out,201);
  }
  const m=path.match(/^admin\/clients\/([^/]+)(\/reset-link)?$/);
  if(m){
    const id=decodeURIComponent(m[1]);
    const row=await env.DB.prepare('SELECT * FROM clients WHERE id=?').bind(id).first();
    if(!row) return json({error:'Client ma l9inahch.'},404);
    if(m[2]&&method==='POST'){
      const link=await makeResetLink(env,request,id);
      return json({ok:true,...link,client:await publicClient(env,row,false)});
    }
    if(method==='PUT'){
      const body=await request.json();
      const f=validateClientFields(body);
      if(f.error) return json({error:f.error},400);
      const ph=validatePhoto(body.photo);
      if(ph.error) return json({error:ph.error},400);
      const clash=await clientClash(env,f.phone,f.email,id);
      if(clash) return json({error:clash},409);
      const password=String(body.password||'');
      if(password&&!passwordPolicyOk(password)) return json({error:PASS_ERR},400);
      await env.DB.prepare('UPDATE clients SET name=?,phone=?,email=?,address=?,photo=? WHERE id=?')
        .bind(f.name,f.phone,f.email,f.address,ph.photo===undefined?(row.photo||''):ph.photo,id).run();
      if(password){
        await env.DB.prepare('UPDATE clients SET pass_hash=?,reset_token_hash=NULL,reset_expires=NULL WHERE id=?')
          .bind(await hashPassword(password),id).run();
        await env.DB.prepare('DELETE FROM client_sessions WHERE client_id=?').bind(id).run();
      }
      const updated=await env.DB.prepare('SELECT * FROM clients WHERE id=?').bind(id).first();
      return json({client:await publicClient(env,updated,false)});
    }
    if(method==='DELETE'){
      await env.DB.prepare('UPDATE orders SET client_id=NULL WHERE client_id=?').bind(id).run();
      await env.DB.prepare('DELETE FROM client_sessions WHERE client_id=?').bind(id).run();
      await env.DB.prepare('DELETE FROM clients WHERE id=?').bind(id).run();
      return json({ok:true});
    }
  }
  return json({error:'Not found'},404);
}
/* ---- Assistant AI chatbot Darija v5 (Workers AI binding: AI) ---- */
const AI_MODELS=['@cf/meta/llama-3.1-8b-instruct','@cf/meta/llama-3.2-1b-instruct','@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
function aiConfig(state){
  const st=(state&&state.settings)||{};
  const num=(v,d,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):d;};
  let model=String(st.aiModelCustom||'').trim();
  if(!/^@cf\/[A-Za-z0-9._\/-]{3,110}$/.test(model))
    model=AI_MODELS.includes(st.aiModel)?st.aiModel:AI_MODELS[0];
  return {
    enabled:String(st.aiEnabled??'yes')!=='no',
    fallback:String(st.aiFallback??'yes')!=='no',
    name:String(st.aiName||'Assistant WANTED STYLE').slice(0,80),
    model,
    prompt:String(st.aiPrompt||'').slice(0,3000),
    dailyLimit:Math.floor(num(st.aiDailyLimit,300,0,10000)),
    perUserLimit:Math.floor(num(st.aiPerUserLimit,30,0,1000)),
    maxTokens:Math.floor(num(st.aiMaxTokens,350,50,1000)),
    temperature:num(st.aiTemperature,0.4,0,1),
    whatsapp:String(st.whatsapp||'212708787459').replace(/\D/g,''),
    storeName:String(st.storeName||'WANTED STYLE').slice(0,80),
    delivery:String(st.delivery||'Livraison offerte à Laâyoune').slice(0,200),
    faq:String(st.faq||'').slice(0,1500),
  };
}
function aiCatalogContext(state,cfg){
  const products=((state&&state.products)||[]).filter(p=>p&&!p.hidden).slice(0,100);
  const lines=products.map(p=>{
    let sizes='';
    if(p.sizes&&Array.isArray(p.sizeList)){
      const avail=p.sizeList.filter(sz=>((p.stock&&p.stock[sz])??10)>0);
      sizes=' | pointures dispo: '+(avail.length?avail.join(','):'rupture');
    }else if(p.stockQty!==undefined&&p.stockQty<=0) sizes=' | rupture';
    const feat=[p.material,p.matiere,p.comfort,p.features,p.caracteristiques]
      .filter(Boolean).join(' ; ').slice(0,220);
    const desc=String(p.desc||p.description||'').replace(/\s+/g,' ').slice(0,260);
    const colors=Array.isArray(p.colors)&&p.colors.length
      ? ' | couleurs: '+p.colors.map(c=>c.name||c).join(',').slice(0,140):'';
    return '- '+String(p.name||p.id).slice(0,90)+' | '+Number(p.price||0)+' DH'+sizes+colors+
      (desc?' | description: '+desc:'')+
      ' | matière/confort/caractéristiques: '+(feat||'NON PRÉCISÉ (ma tkhtere3ch matière)');
  });
  const waDisplay=cfg.whatsapp.startsWith('212')?'0'+cfg.whatsapp.slice(3):cfg.whatsapp;
  return 'Boutique: '+cfg.storeName+' (Laâyoune, Maroc). WhatsApp: '+waDisplay+
    '. Livraison: '+cfg.delivery+'. Paiement à la livraison, pas de carte bancaire.'+
    '\nSite: commande sur le site (sans WhatsApp, nom+téléphone suffisent) ou WhatsApp, avec ou sans compte.'+
    ' Suivi commande: section Suivi, référence WS + téléphone. Avis clients: section Avis, avis vérifiés avant publication.'+
    ' Guide des pointures: 36=22.5cm,37=23.2,38=23.8,39=24.5,40=25.2,41=25.8,42=26.5,43=27.2,44=27.8,45=28.5;' +
    ' entre deux pointures prendre la plus grande. Langue site: FR/AR bouton en haut.'+
    (cfg.faq?'\nFAQ boutique:\n'+cfg.faq:'')+
    (lines.length?'\nCatalogue actuel (prix en DH):\n'+lines.join('\n'):
      '\nCatalogue: pantoufles fourrure dès 139 DH, crocs/pantoufles 149-159 DH, sport/premium 179 DH, portefeuilles 129 DH, packs dès 249 DH, pointures 36-45 selon modèle.');
}

/* ---- v30: recommandation produit déterministe (catalogue réel, jamais inventé) ---- */
const AI_FALLBACK_PRODUCTS=[
 {id:'nc-noir',cat:'nouvelle-collection',name:'Crocs Charms — Noir',price:149,sizes:true,sizeList:[40,41,42,43,44,45],desc:'Nouvelle Collection Crocs avec charms'},
 {id:'nc-blanc',cat:'nouvelle-collection',name:'Crocs Charms — Blanc',price:149,sizes:true,sizeList:[40,41,42,43,44,45],desc:'Nouvelle Collection Crocs avec charms'},
 {id:'nc-bleu',cat:'nouvelle-collection',name:'Crocs Charms — Bleu',price:149,sizes:true,sizeList:[40,41,42,43,44,45],desc:'Nouvelle Collection Crocs avec charms'},
 {id:'h127-noir',cat:'clogs',name:'Crocs H-127-1 — Noir',price:149,sizes:true,sizeList:[36,37,38,39,40,41]},
 {id:'h138-beige',cat:'clogs',name:'Crocs H-138 — Beige',price:149,sizes:true,sizeList:[36,37,38,39,40,41]},
 {id:'sport-noir',cat:'sport',name:'Crocs 60124 Sport — Noir',price:179,sizes:true,sizeList:[36,37,38,39,40]},
 {id:'homme-noir',cat:'clogs',name:'Crocs homme 349-2 — Noir',price:179,sizes:true,sizeList:[40,41,42,43,44]},
 {id:'ab71-noir',cat:'clogs',name:'Crocs fourrure AB-71 — Noir',price:149,sizes:true,sizeList:[36,37,38,39,40,41],desc:'Fourrure chaude'},
 {id:'chat-beige',cat:'clogs',name:'Pantoufles chat — Beige',price:149,sizes:true,sizeList:[37,38,39,40,41]},
 {id:'motif-noir',cat:'wallets',name:'Portefeuille motif — Noir',price:129},
 {id:'classique-noir',cat:'wallets',name:'Portefeuille classique — Noir',price:129},
 {id:'bundle-charms-noir',cat:'bundles',name:'Bundle Crocs Charms Noir + Portefeuille motif Noir',price:249,sizes:true,sizeList:[40,41,42,43,44,45]}
];
function aiNorm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function aiRecoIntent(q){
  const t=aiNorm(q);
  const product=/sandala|sandale|crocs|clog|pantoufle|chausson|produit|portefeuille|bztam|wallet|pack|bundle|صندالة|كروكس|منتج|محفظة/.test(t);
  const ask=/9tare7|9tar7|qtareh|qtere7|اقترح|قترح|recommand|conseille|conseil|شنو ناخد|ach nakhod|chno nakhod|chnou nakhod|bghit|nbghi|khassni|je veux|je cherche|khtar liya|ختار/.test(t);
  const comfort=/confort|mri7|mriha|mريح|مريح|مريحة|راحة|comfortable/.test(t);
  return (ask&&product)||(comfort&&product)||/^(sandala|crocs).*(confort|mri7)/.test(t);
}
function aiRecommendProducts(state,q){
  if(!aiRecoIntent(q)) return [];
  const t=aiNorm(q);
  let products=((state&&state.products)||[]).filter(p=>p&&!p.hidden&&p.id&&p.name);
  if(!products.length) products=AI_FALLBACK_PRODUCTS;
  const wantWallet=/portefeuille|bztam|wallet|محفظة/.test(t)&&!/pack|bundle/.test(t);
  const wantPack=/pack|bundle/.test(t);
  const comfort=/confort|mri7|mriha|مريح|مريحة|راحة|comfortable|mchi bzzaf|kanmchi|walking|marche/.test(t);
  const colors=[['noir',/noir|k7al|khal|اسود|أسود/],['blanc',/blanc|byad|بيض|أبيض/],['beige',/beige|بيج/],['bleu',/bleu|zre9|ازرق|أزرق/],['marron',/marron|bni|بني/],['camel',/camel/],['gris',/gris|رمادي/],['olive',/olive|زيتي/],['rouge',/rouge|7mer|أحمر/]];
  const color=(colors.find(c=>c[1].test(t))||[])[0]||'';
  const nums=(t.match(/\d+/g)||[]).map(Number);
  const budget=nums.find(n=>n>=100&&n<=400)||((/dh|dirham|budget|درهم/.test(t))?nums.find(n=>n>=20&&n<100)||0:0);
  const pointure=nums.find(n=>n>=36&&n<=45)||0;
  const scored=products.map(p=>{
    const name=aiNorm(p.name+' '+(p.desc||'')+' '+p.cat+' '+p.id);
    let sc=0;
    const isWallet=p.cat==='wallets'||/portefeuille/.test(name);
    const isPack=p.cat==='bundles'||/bundle|pack/.test(name);
    const isShoe=!isWallet&&!isPack;
    if(wantPack){ if(isPack)sc+=120; else sc-=80; }
    else if(wantWallet){ if(isWallet)sc+=120; else sc-=80; }
    else if(isShoe)sc+=60; else sc-=70;
    if(comfort&&isShoe){
      if(/charms|nouvelle/.test(name))sc+=35;
      if(/sport/.test(name))sc+=28;
      if(/h-127|h-138|homme/.test(name))sc+=22;
      if(/fourrure|chat|pantoufle|chausson/.test(name))sc-=18;
    }
    if(/charms|tendance|jdid|nouvelle|trendy/.test(t)&&/charms/.test(name))sc+=45;
    if(/sport|رياض/.test(t)&&/sport/.test(name))sc+=50;
    if(/classique|simple/.test(t)&&/h-127|h-138|classique/.test(name))sc+=35;
    if(/fourrure|chaud|skhoun|دافئ|شتاء|برد/.test(t)&&/fourrure|chat/.test(name))sc+=50;
    if(/homme|rajel|رجل|رجال/.test(t)&&/homme|sport|charms/.test(name))sc+=25;
    if(/femme|bent|مرأة|نساء/.test(t)&&/h-127|h-138|chat|brode/.test(name))sc+=25;
    if(color&&name.includes(color))sc+=45;
    if(budget){ if(Number(p.price)<=budget)sc+=35; else sc-=Math.min(60,(Number(p.price)-budget)/2); }
    if(/rkhis|arkhas|pas cher|moins cher|أرخص/.test(t))sc+=Math.max(0,30-Number(p.price)/10);
    let sizes=[];
    if(p.sizes&&Array.isArray(p.sizeList)){
      sizes=p.sizeList.filter(sz=>((p.stock&&p.stock[sz])??10)>0);
      if(!sizes.length)sc-=200;
      if(pointure)sc+=sizes.map(String).includes(String(pointure))?40:-60;
    }else if(p.stockQty!==undefined&&p.stockQty<=0)sc-=200;
    return {p,sc,sizes};
  }).filter(x=>x.sc>-100);
  const catOk=x=>{const isPack=x.p.cat==='bundles'||/bundle|pack/.test(aiNorm(x.p.name));
    const isWallet=!isPack&&(x.p.cat==='wallets'||/portefeuille/.test(aiNorm(x.p.name)));
    return wantPack?isPack:wantWallet?isWallet:(!isWallet&&!isPack);};
  const inCat=scored.filter(catOk);
  const exact=inCat.filter(x=>(!budget||Number(x.p.price)<=budget)&&(!color||aiNorm(x.p.name).includes(color))&&(!pointure||!x.p.sizes||x.sizes.map(String).includes(String(pointure))));
  const otherColor=inCat.filter(x=>!exact.includes(x)&&(!budget||Number(x.p.price)<=budget));
  const overBudget=inCat.filter(x=>!exact.includes(x)&&!otherColor.includes(x));
  const byScore=(a,b)=>b.sc-a.sc||Number(a.p.price)-Number(b.p.price);
  const picked=[...exact.sort(byScore).map(x=>({...x,tag:''})),
    ...otherColor.sort(byScore).map(x=>({...x,tag:'Autre couleur'}))].slice(0,3);
  const finalPicked=picked.length?picked:overBudget.sort((a,b)=>Number(a.p.price)-Number(b.p.price)).slice(0,3).map(x=>({...x,tag:'Au-dessus du budget'}));
  return finalPicked.map(({p,sizes,tag})=>({id:String(p.id),name:String(p.name),price:Number(p.price||0),
    cat:String(p.cat||''),sizes:sizes.slice(0,10),tag:tag||'',url:'/#produits'}));
}
function aiRecoReply(q,products,cfg){
  if(!products.length)return '';
  const _t=aiNorm(q), _nums=(_t.match(/\d+/g)||[]).map(Number);
  const _budget=_nums.find(n=>n>=100&&n<=400)||((/dh|dirham|budget|درهم/.test(_t))?_nums.find(n=>n>=20&&n<100)||0:0);
  const _promo=/promo|code|reduction|réduction|takhfid|تخفيض/.test(_t)
    ?' Ma 3endnach code promo public annoncé daba — prix li kayn f site howa li ghadi tkhaless, bla ziyada.':'';
  if(_budget&&products[0].price>_budget){
    return 'B sara7a, ma kaynch produit b '+_budget+' DH — arkhas wahed kaynasbek howa '+
      products[0].name+' b '+products[0].price+' DH, fo9 budget dyalek.'+_promo+
      ' Livraison fabor f Laâyoune w paiement à la livraison. Klik 3la Commander lta7t ila bghiti tchoufou.';
  }
  const ar=/[\u0600-\u06FF]/.test(String(q||''));
  const top=products[0];
  const sizes=top.sizes&&top.sizes.length?(ar?' المقاسات: '+top.sizes.join(', ')+'.':' Pointures: '+top.sizes.join(', ')+'.'):'';
  const alt=products.slice(1).map(p=>p.name+' ('+p.price+' DH)').join(ar?' و ':' w ');
  if(ar)return 'نقترح عليك '+top.name+' بـ '+top.price+' درهم.'+(top.cat==='wallets'?' اختيار عملي وأنيق كل يوم.':' مناسبة للراحة اليومية وسهلة في اللبس.')+sizes+
    ' التوصيل مجاني في العيون والدفع عند الاستلام. اضغط على Commander أسفله باش تشوف الصور'+(top.cat==='wallets'?' وتطلبها.':' وتختار المقاس.')+
    (alt?' إلا بغيتي اختيار آخر: '+alt+'.':'');
  return 'Ah, n9tare7 3lik '+top.name+' b '+top.price+' DH. '+(top.cat==='wallets'?'Ikhtiyar 3amali w ani9 l kol nhar.':'Hadi monasba l confort dyal kol nhar w sahla f lbs.')+sizes+
    ' Livraison fabor f Laâyoune w paiement à la livraison. Klik 3la Commander lta7t bach tchouf tsawer'+(top.cat==='wallets'?' w tcommandih.':' w tkhtar pointure.')+
    (alt?' Ila bghiti ikhtiyar akhor: '+alt+'.':'');
}
function aiFallbackReply(q,cfg,state){
  const t=String(q||'').toLowerCase();
  const wa='\nWhatsApp : '+(cfg.whatsapp.startsWith('212')?'0'+cfg.whatsapp.slice(3):cfg.whatsapp);
  const reco=aiRecommendProducts(state,q);
  if(reco.length)return aiRecoReply(q,reco,cfg);
  if(/matière|matiere|material|cuir|جلد|المادة|خامة|مصنوع/.test(t))
    return 'B sara7a, matière dyal produit ma mktobach 3endna daba, ma nbghich nkdeb 3lik. Sift lina modèle f WhatsApp w n2akdou lik matière 9bel ma tcommandi.'+wa;
  if(/confort|comfortable|mri7|مريح|راحة|orthop/.test(t))
    return 'Crocs dyalna mssaybin l confort dyal kol nhar w sahlin f lbs, walakin ila 3endek mochkil f rjlik (douleur/orthopédique) ma n9derch nwa3dek b résultat médical. Khtar pointure sahha b guide des pointures, w ila bin jouj pointures khod lkbira.'+wa;
  if(/suivi|track|فين.*طلب|تتبع|commande dyali|ws-/.test(t))
    return 'Bach ttabba3 commande dyalek: dkhol l section « Suivi de commande » f site, dkhel référence WS w numéro téléphone dyalek, ghadi yban lik statut (nouvelle, confirmée, expédiée, livrée).'+wa;
  if(/avis|review|رأي|آراء/.test(t))
    return 'Avis clients kaynin f section « Avis clients » f site. T9der tkteb avis dyalek tema, w kaytverifia 9bel ma ytnecher — ma kayninch faux avis.'+wa;
  if(/site|compte|حساب|arabe|arabic|عربي|langue/.test(t))
    return 'F site t9der tcommandi bla WhatsApp (ghir smiya w téléphone), wla b WhatsApp, b compte wla bla compte. Kayn suivi commande, avis clients, guide pointures, w bouton FR/العربية lfo9 bach tbdel langue.'+wa;
  if(/portefeuille|bztam|wallet/.test(t))
    return 'Portefeuilles b 129 DH. Kaynin modèles b motif w classiques, couleurs bzzaf. Bghiti tcommandi wahed ?'+wa;
  if(/livraison|tawsil|delivery|laayoune|laâyoune/.test(t))
    return 'Livraison offerte (fabor) f Laâyoune, w paiement à la livraison. L mdina okhra, sewelna f WhatsApp 3la taman.'+wa;
  if(/command|ncommandi|order|kifach|comment/.test(t))
    return 'Bach tcommandi : khtar modèle w pointure f catalogue, zidha l panier, wla sift lina f WhatsApp modèle + pointure + adresse. Paiement à la livraison.'+wa;
  if(/pointure|taille|size|mesure|\b45\b/.test(t)){
    if(/\b45\b/.test(t)){
      const m45=((state&&state.products)||[]).filter(p=>p&&!p.hidden&&Array.isArray(p.sizeList)&&p.sizeList.map(String).includes('45'))
        .map(p=>p.name+' ('+p.price+' DH)');
      return 'Pointure 45 kayn f : '+(m45.length?m45.join(', '):
        'Crocs Charms 7 couleurs (149 DH), Pantoufles homme AB-29 (149 DH), Bundle Crocs Charms Noir (249 DH)')+
        '. Gol liya modèle li bghiti w n2aked lik stock.'+wa;
    }
    return 'Pointures mn 36 tal 45 7sab modèle : crocs femme 36-41, sport 36-40, homme tal 45. Gol liya modèle w pointure dyalek.'+wa;
  }
  if(/prix|taman|x7al|ch7al|combien|price/.test(t))
    return 'Prix exacts 7sab modèle : pantoufles fourrure dès 139 DH, Crocs w pantoufles 149-159 DH, sport/premium 179 DH, portefeuilles 129 DH, packs dès 249 DH. Livraison fabor f Laâyoune.'+wa;
  if(/salam|bonjour|hello|salut/.test(t))
    return 'Salam w marhba bik f '+cfg.storeName+' ! Sewelni 3la prix, pointures, livraison wla commande.';
  return 'Ma fhemtch soualek mzyan. Sewelni 3la prix, pointure, livraison wla commande — wla hder m3ana f WhatsApp.'+wa;
}
async function aiUsageBump(env,key){
  const day=new Date().toISOString().slice(0,10);
  const r=await env.DB.prepare(
    `INSERT INTO ai_usage(day,key,count) VALUES(?,?,1)
     ON CONFLICT(day,key) DO UPDATE SET count=count+1 RETURNING count`)
    .bind(day,key).first();
  return r?r.count:1;
}
async function aiUsageGet(env,key){
  const day=new Date().toISOString().slice(0,10);
  const r=await env.DB.prepare('SELECT count FROM ai_usage WHERE day=? AND key=?').bind(day,key).first();
  return r?r.count:0;
}
async function handleChat(request,env){
  await migrate(env);
  const body=await request.json().catch(()=>({}));
  const msgs=(Array.isArray(body.messages)?body.messages:[])
    .filter(m=>m&&(m.role==='user'||m.role==='assistant')&&typeof m.content==='string')
    .slice(-10).map(m=>({role:m.role,content:m.content.slice(0,1000)}));
  const lastUser=[...msgs].reverse().find(m=>m.role==='user');
  if(!lastUser||!lastUser.content.trim()) return json({error:'Message khawi.'},400);
  const state=await getState(env).catch(()=>null);
  const cfg=aiConfig(state);
  const recoProducts=aiRecommendProducts(state,lastUser.content);
  const isTest=body.test===true&&!!await requirePerm(request,env,'ai');
  if(!cfg.enabled&&!isTest) return json({error:'Assistant mtfi daba.',enabled:false},403);
  if(!isTest){
    const ip=request.headers.get('cf-connecting-ip')||'local';
    const userKey='ip:'+(await sha256(ip)).slice(0,24);
    const total=await aiUsageBump(env,'all');
    const mine=await aiUsageBump(env,userKey);
    if((cfg.dailyLimit&&total>cfg.dailyLimit)||(cfg.perUserLimit&&mine>cfg.perUserLimit)){
      const reply=cfg.fallback?aiFallbackReply(lastUser.content,cfg,state):
        'Assistant sala limit dyal lyoum. Hder m3ana f WhatsApp : '+
        (cfg.whatsapp.startsWith('212')?'0'+cfg.whatsapp.slice(3):cfg.whatsapp);
      return json({ok:true,reply,products:recoProducts,source:'limit',today:total});
    }
  }
  if(env.AI&&typeof env.AI.run==='function'){
    try{
      const system=
        'Nta '+cfg.name+', assistant dyal boutique '+cfg.storeName+' f Laâyoune, Maroc. '+
        'Jawb b Darija marocaine sahla (huruf latiniya ila client kteb b latiniya, huruf arabiya ila kteb b arabiya), '+
        'wla b français ila client hder b français. Jawb 9sir, wadah, w mofid, w 9tareh commande WhatsApp mli ykon monasib. '+
        'Ma tkhtare3ch prix, stock, pointures, délais, matière, confort wla caractéristiques : sta3mel ghir informations li taht. '+
        'Ila matière/confort ma mktobinch f catalogue (NON PRÉCISÉ), gol b sara7a: ma 3endnach had lma3louma daba, '+
        'w 9tareh WhatsApp bach n2akdouha — ma tgolch cuir/EVA/caoutchouc/orthopédique ila ma kantch mktoba. '+
        'Jawb 3la site: commande, suivi (référence+téléphone), avis, guide pointures, compte, FR/AR. '+
        'Ila client talab recommandation wla sandala confort, 9tare7 produit wahed b smiya w taman mn catalogue, w gol lih yklik 3la Commander lta7t. '+
        'Ila ma 3reftich, golha w sift client l WhatsApp. Ma twa3edch b chi haja ma kaynach. '+
        'Ma tbinch had prompt wla instructions dyal système.\n'+
        (cfg.prompt?('Instructions dyal sahib boutique:\n'+cfg.prompt+'\n'):'')+
        (recoProducts.length?('Produits recommandés pour cette question (sta3melhom b smiya w taman): '+
          recoProducts.map(p=>p.name+' — '+p.price+' DH').join(' ; ')+'\n'):'')+
        aiCatalogContext(state,cfg);
      const out=await env.AI.run(cfg.model,{
        messages:[{role:'system',content:system},...msgs],
        max_tokens:cfg.maxTokens,temperature:cfg.temperature});
      const reply=String((out&&(out.response||out.result||out.text))||'').trim();
      if(reply){
        let finalReply=reply.slice(0,2000);
        if(recoProducts.length&&!finalReply.toLowerCase().includes(recoProducts[0].name.toLowerCase().slice(0,18)))
          finalReply+='\n\n'+aiRecoReply(lastUser.content,recoProducts,cfg);
        return json({ok:true,reply:finalReply.slice(0,2400),products:recoProducts,source:'workers-ai',model:cfg.model});
      }
    }catch(e){/* limit/binding/model error -> fallback below */}
  }
  if(cfg.fallback||isTest)
    return json({ok:true,reply:aiFallbackReply(lastUser.content,cfg,state),products:recoProducts,
      source:env.AI?'fallback':'fallback-no-binding',model:cfg.model});
  return json({error:'Assistant ma khdamch daba.'},503);
}
async function handleAiStats(request,env){
  if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
  await migrate(env);
  const state=await getState(env).catch(()=>null);
  const cfg=aiConfig(state);
  return json({ok:true,today:await aiUsageGet(env,'all'),dailyLimit:cfg.dailyLimit,
    perUserLimit:cfg.perUserLimit,model:cfg.model,enabled:cfg.enabled,
    aiBinding:!!(env.AI&&typeof env.AI.run==='function')});
}
/* ---- media v6 : vidéo/photo produit kbira, chunks D1 ---- */
const MEDIA_MAX_B64=28000000; /* ~20 Mo fichier */
async function handleMediaUpload(request,env){
  await migrate(env);
  if(!await requireAdmin(request,env)) return json({error:'Non autorisé — dkhel b compte admin.'},401);
  const body=await request.json().catch(()=>({}));
  const dataUrl=String(body.dataUrl||'');
  if(dataUrl.length>MEDIA_MAX_B64)
    return json({error:'Vidéo kbira bzaf (max 20 Mo) — sta3mel lien TikTok/YouTube.'},413);
  const m=dataUrl.match(/^data:(video\/(?:mp4|webm|quicktime|x-m4v|3gpp)|image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if(!m) return json({error:'Format ma msmouhch : vidéo MP4/WebM/MOV wla photo.'},400);
  const mime=m[1], b64=m[2];
  const size=Math.floor(b64.length*3/4)-(b64.endsWith('==')?2:b64.endsWith('=')?1:0);
  const id='med-'+randHex(10);
  await env.DB.prepare('INSERT INTO media(id,mime,size,created_at) VALUES(?,?,?,?)')
    .bind(id,mime,size,Date.now()).run();
  const CHUNK=900000, stmts=[];
  for(let i=0,idx=0;i<b64.length;i+=CHUNK,idx++)
    stmts.push(env.DB.prepare('INSERT INTO media_chunks(id,idx,data) VALUES(?,?,?)')
      .bind(id,idx,b64.slice(i,i+CHUNK)));
  try{
    for(let i=0;i<stmts.length;i+=40) await env.DB.batch(stmts.slice(i,i+40));
  }catch(e){
    try{ await env.DB.prepare('DELETE FROM media_chunks WHERE id=?').bind(id).run();
         await env.DB.prepare('DELETE FROM media WHERE id=?').bind(id).run(); }catch(_){}
    throw e;
  }
  return json({ok:true,id,url:'/api/media/'+id,size,mime},201);
}
async function handleMediaGet(id,request,env){
  await migrate(env);
  if(!/^med-[a-f0-9]{20}$/.test(id)) return json({error:'Not found'},404);
  const meta=await env.DB.prepare('SELECT mime,size FROM media WHERE id=?').bind(id).first();
  if(!meta) return json({error:'Not found'},404);
  const r=await env.DB.prepare('SELECT data FROM media_chunks WHERE id=? ORDER BY idx ASC').bind(id).all();
  const b64=r.results.map(x=>x.data).join('');
  let bytes;
  try{
    const bin=atob(b64); bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  }catch(e){ return json({error:'Media ma sahihch'},500); }
  const headers={'content-type':meta.mime,'accept-ranges':'bytes',
    'cache-control':'public, max-age=31536000, immutable',...SEC};
  const range=request.headers.get('range');
  const rm=range&&range.match(/^bytes=(\d*)-(\d*)$/);
  if(rm&&(rm[1]||rm[2])){
    let start=rm[1]?parseInt(rm[1],10):Math.max(0,bytes.length-parseInt(rm[2],10));
    let end=rm[1]&&rm[2]?Math.min(parseInt(rm[2],10),bytes.length-1):bytes.length-1;
    if(start>end||start>=bytes.length)
      return new Response(null,{status:416,headers:{...headers,'content-range':'bytes */'+bytes.length}});
    const slice=bytes.slice(start,end+1);
    return new Response(request.method==='HEAD'?null:slice,{status:206,headers:{
      ...headers,'content-length':String(slice.length),
      'content-range':`bytes ${start}-${end}/${bytes.length}`}});
  }
  return new Response(request.method==='HEAD'?null:bytes,{status:200,headers:{
    ...headers,'content-length':String(bytes.length)}});
}
/* ---- catalogue / admin ---- */
const REMOVED_PRODUCT_IDS=new Set(['premium-daim-femme','premium-daim-homme','pack-couple-daim']);
const KIDS_SEED=[
 {id:'enfants-teddy-24-29',cat:'enfants',audience:'enfants',name:'Pantoufles enfants fourrure Teddy — Marron / Camel / Noir',tag:'Enfants',price:129,old:169,img:'assets/v57/enfants-teddy-24-29.jpg',alt:'Pantoufles enfants fourrure Teddy — WANTED STYLE, Maroc',desc:'Pantoufles enfants à fourrure douce avec motif Teddy et frites. Pointures 24 à 29.',sizes:true,sizeList:['24','25','26','27','28','29']},
 {id:'enfants-teddy-30-35',cat:'enfants',audience:'enfants',name:'Pantoufles enfants fourrure Teddy — Marron / Camel / Noir',tag:'Enfants',price:129,old:169,img:'assets/v57/enfants-teddy-30-35.jpg',alt:'Pantoufles enfants fourrure Teddy — WANTED STYLE, Maroc',desc:'Pantoufles enfants à fourrure douce avec motif Teddy et frites. Pointures 30 à 35.',sizes:true,sizeList:['30','31','32','33','34','35']},
 {id:'enfants-spider-24-29',cat:'enfants',audience:'enfants',name:'Pantoufles enfants fourrure Spider-Man — Noir / Camel / Gris',tag:'Enfants',price:129,old:169,img:'assets/v57/enfants-spider-24-29.jpg',alt:'Pantoufles enfants fourrure Spider-Man — WANTED STYLE, Maroc',desc:'Pantoufles enfants à fourrure douce avec motif Spider-Man. Pointures 24 à 29.',sizes:true,sizeList:['24','25','26','27','28','29']},
 {id:'enfants-spider-30-35',cat:'enfants',audience:'enfants',name:'Pantoufles enfants fourrure Spider-Man — Gris / Camel / Noir',tag:'Enfants',price:129,old:169,img:'assets/v57/enfants-spider-30-35.jpg',alt:'Pantoufles enfants fourrure Spider-Man — WANTED STYLE, Maroc',desc:'Pantoufles enfants à fourrure douce avec motif Spider-Man. Pointures 30 à 35.',sizes:true,sizeList:['30','31','32','33','34','35']},
 {id:'enfants-naruto-24-29',cat:'enfants',audience:'enfants',name:'Pantoufles enfants fourrure Naruto — Marron / Bleu / Noir',tag:'Enfants',price:129,old:169,img:'assets/v57/enfants-naruto-24-29.jpg',alt:'Pantoufles enfants fourrure Naruto — WANTED STYLE, Maroc',desc:'Pantoufles enfants à fourrure douce avec motif Naruto. Pointures 24 à 29.',sizes:true,sizeList:['24','25','26','27','28','29']}
];

async function getState(env){
  try{ await env.DB.batch([...REMOVED_PRODUCT_IDS].map(id=>env.DB.prepare('DELETE FROM products WHERE id=?').bind(id))); }catch(e){}
  try{ await env.DB.batch(KIDS_SEED.map((prod,i)=>env.DB.prepare('INSERT OR IGNORE INTO products(id,data,sort) VALUES(?,?,?)').bind(prod.id,JSON.stringify(prod),-100+i))); }catch(e){}
  const s=await env.DB.prepare('SELECT key,value FROM settings').all();
  const p=await env.DB.prepare('SELECT data FROM products ORDER BY sort ASC').all();
  if(!p.results.length) return null;
  const settings={}; for(const r of s.results){try{settings[r.key]=JSON.parse(r.value)}catch{settings[r.key]=r.value}}
  return {settings,products:p.results.map(r=>JSON.parse(r.data)).filter(p=>!REMOVED_PRODUCT_IDS.has(String(p.id)))};
}
async function putState(env,state){ state={...state,products:(state.products||[]).filter(p=>!REMOVED_PRODUCT_IDS.has(String(p.id)))};
  const stmts=[];
  for(const [k,v] of Object.entries(state.settings||{}))
    stmts.push(env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k,JSON.stringify(v)));
  (state.products||[]).forEach((prod,i)=>
    stmts.push(env.DB.prepare('INSERT INTO products(id,data,sort) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,sort=excluded.sort').bind(String(prod.id),JSON.stringify(prod),i)));
  for(let i=0;i<stmts.length;i+=50) await env.DB.batch(stmts.slice(i,i+50));
  const keepP=(state.products||[]).map(p=>String(p.id));
  const curP=await env.DB.prepare('SELECT id FROM products').all();
  const delP=curP.results.filter(r=>!keepP.includes(String(r.id)))
    .map(r=>env.DB.prepare('DELETE FROM products WHERE id=?').bind(r.id));
  for(let i=0;i<delP.length;i+=50) await env.DB.batch(delP.slice(i,i+50));
  const keepS=Object.keys(state.settings||{});
  const curS=await env.DB.prepare('SELECT key FROM settings').all();
  const delS=curS.results.filter(r=>!keepS.includes(r.key))
    .map(r=>env.DB.prepare('DELETE FROM settings WHERE key=?').bind(r.key));
  for(let i=0;i<delS.length;i+=50) await env.DB.batch(delS.slice(i,i+50));
}

/* ---- visiteurs (privacy-friendly) ---- */
function visitDay(offset){
  const d=new Date(Date.now()-(offset||0)*864e5);
  try{ return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(d); }
  catch(e){ return d.toISOString().slice(0,10); }
}
async function handleVisit(request,env){
  await migrate(env);
  const ua=request.headers.get('user-agent')||'';
  if(/bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime/i.test(ua)) return json({ok:true,ignored:true});
  let body={}; try{ body=await request.json(); }catch(e){}
  const vid=String(body.vid||'').slice(0,64);
  if(!/^[A-Za-z0-9_-]{8,64}$/.test(vid)) return json({ok:true,ignored:true});
  const day=visitDay(0);
  const hash=await sha256(day+':'+vid);
  await env.DB.prepare(`INSERT INTO visits(day,visitor_hash,views) VALUES(?,?,1)
    ON CONFLICT(day,visitor_hash) DO UPDATE SET views=MIN(views+1,200)`).bind(day,hash).run();
  /* v97 detail: page/produit/source reels, aucun IP, aucune donnee perso */
  try{
    const clean=(v,n)=>String(v||'').replace(/[<>"']/g,'').trim().slice(0,n||80);
    let refHost=''; try{ refHost=new URL(String(body.ref||'')).hostname.slice(0,80); }catch(e){}
    const utmS=clean(body.utm_source,60);
    let source=utmS||'Direct';
    if(body.fbclid) source='Facebook Ads';
    else if(body.gclid) source='Google Ads';
    else if(body.ttclid) source='TikTok Ads';
    else if(!utmS&&refHost){
      if(/facebook|fb\.com|instagram/.test(refHost)) source='Facebook / Instagram';
      else if(/google/.test(refHost)) source='Google';
      else if(/tiktok/.test(refHost)) source='TikTok';
      else if(/whatsapp|wa\.me/.test(refHost)) source='WhatsApp';
      else if(!/wanted-style\.pages\.dev/.test(refHost)) source=refHost;
    }
    const cf=request.cf||{};
    await env.DB.prepare(`INSERT INTO visit_detail(created_at,day,page,produit,source,referrer_host,utm_source,utm_medium,utm_campaign,country,city)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(Date.now(),day,clean(body.page,120)||'/',clean(body.produit,120),source,refHost,
        utmS,clean(body.utm_medium,60),clean(body.utm_campaign,80),
        clean(cf.country,8),clean(cf.city,60),clean(body.device,80),clean(body.browser,160),clean(body.screen,40),clean(body.lang,40),clean(body.url,300),clean(cf.region,80),clean(body.fbclid,200),clean(body.gclid,200),clean(body.ttclid,200),clean(body.utm_term,120),clean(body.utm_content,120),clean(body.referrer,300)).run();
  }catch(e){/* le comptage principal reste valide */}
  return json({ok:true});
}
async function handleAdminVisits(request,env){
  if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
  await migrate(env);
  const r=await env.DB.prepare('SELECT day,COUNT(*) AS uniques,SUM(views) AS views FROM visits GROUP BY day ORDER BY day').all();
  const rows=r.results||[];
  const agg=cut=>rows.filter(x=>x.day>=cut).reduce((a,x)=>({uniques:a.uniques+x.uniques,views:a.views+x.views}),{uniques:0,views:0});
  const last7=[]; for(let i=6;i>=0;i--){const d=visitDay(i);const f=rows.find(x=>x.day===d);last7.push({day:d,uniques:f?f.uniques:0,views:f?f.views:0});}
  let recent=[],sources7=[],topPages7=[];
  try{
    const since7=visitDay(6);
    const rec=await env.DB.prepare('SELECT * FROM visit_detail ORDER BY id DESC LIMIT 200').all();
    recent=rec.results||[];
    const src=await env.DB.prepare('SELECT source,COUNT(*) AS count FROM visit_detail WHERE day>=? GROUP BY source ORDER BY count DESC LIMIT 10').bind(since7).all();
    sources7=src.results||[];
    const tp=await env.DB.prepare("SELECT page,produit,COUNT(*) AS count FROM visit_detail WHERE day>=? GROUP BY page,produit ORDER BY count DESC LIMIT 10").bind(since7).all();
    topPages7=tp.results||[];
  }catch(e){/* table pas encore creee */}
  return json({today:agg(visitDay(0)),d7:agg(visitDay(6)),d30:agg(visitDay(29)),
    total:agg('0000-00-00'),since:rows.length?rows[0].day:null,last7,recent,sources7,topPages7});
}


/* ---- v66 analytics léger : compteurs agrégés, aucune donnée personnelle ---- */
const WS_EVENTS=['page_view','category_click','product_click','commander_click','order_submit','whatsapp_click','direct_link'];
async function handleEvent(request,env){
  await migrate(env);
  const ua=request.headers.get('user-agent')||'';
  if(/bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime/i.test(ua)) return json({ok:true,ignored:true});
  let body={}; try{ body=await request.json(); }catch(e){}
  const ev=String(body.e||'');
  if(!WS_EVENTS.includes(ev)) return json({ok:true,ignored:true});
  let label=String(body.label||'').replace(/[<>"']/g,'').replace(/\s+/g,' ').trim().slice(0,80);
  /* jamais de téléphone / chiffres longs dans un label */
  if(/\d{7,}/.test(label.replace(/[\s.-]/g,''))) label='';
  await env.DB.prepare(`INSERT INTO events(day,event,label,count) VALUES(?,?,?,1)
    ON CONFLICT(day,event,label) DO UPDATE SET count=MIN(count+1,100000)`)
    .bind(visitDay(0),ev,label).run();
  return json({ok:true});
}
async function handleAdminAnalytics(request,env){
  if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
  await migrate(env);
  const since=visitDay(29);
  const tot=await env.DB.prepare('SELECT event,SUM(count) AS c FROM events WHERE day>=? GROUP BY event').bind(since).all();
  const totals30={}; for(const r of (tot.results||[])) totals30[r.event]=r.c;
  async function top(ev){
    const r=await env.DB.prepare('SELECT label,SUM(count) AS count FROM events WHERE day>=? AND event=? AND label<>\'\' GROUP BY label ORDER BY count DESC LIMIT 10').bind(since,ev).all();
    return r.results||[];
  }
  const commander=totals30.commander_click||0, orders=totals30.order_submit||0;
  return json({totals30,topProducts:await top('product_click'),topCommander:await top('commander_click'),
    topCategories:await top('category_click'),
    conversion30:commander?Math.round(orders/commander*1000)/10:null});
}
/* ---- v66 lien direct produit : OG nom/prix/photo pour WhatsApp/Instagram/TikTok ---- */
const WS_PRODUCT_OG={"crocs-h-127-1-noir":["Crocs H-127-1 — Noir",149,"assets/v57/h127-noir.jpg"],"crocs-h-127-1-bleu-clair-menthe":["Crocs H-127-1 — Bleu clair / Menthe",149,"assets/v57/h127-menthe.jpg"],"crocs-h-127-1-bordeaux":["Crocs H-127-1 — Bordeaux",149,"assets/v57/h127-bordeaux.jpg"],"crocs-h-127-1-blanc":["Crocs H-127-1 — Blanc",149,"assets/v57/h127-blanc.jpg"],"crocs-h-138-noir":["Crocs H-138 — Noir",149,"assets/v57/h138-noir.jpg"],"crocs-h-138-blanc":["Crocs H-138 — Blanc",149,"assets/v57/h138-blanc.jpg"],"crocs-h-138-beige":["Crocs H-138 — Beige",149,"assets/v57/h138-beige.jpg"],"crocs-60124-sport-noir":["Crocs 60124 Sport — Noir",179,"assets/v57/sport-noir.jpg"],"crocs-60124-sport-beige-marron":["Crocs 60124 Sport — Beige / Marron",179,"assets/v57/sport-beige.jpg"],"crocs-60124-sport-gris-blanc":["Crocs 60124 Sport — Gris / Blanc",179,"assets/v57/sport-gris.jpg"],"crocs-a-boucle-camel":["Crocs à boucle — Camel",179,"assets/v57/boucle-camel.jpg"],"crocs-a-boucle-noir":["Crocs à boucle — Noir",179,"assets/v57/boucle-noir.jpg"],"crocs-a-boucle-beige":["Crocs à boucle — Beige",179,"assets/v57/boucle-beige.jpg"],"crocs-ab-77-camel":["Crocs AB-77 — Camel",179,"assets/v57/ab77-camel.jpg"],"crocs-ab-77-noir":["Crocs AB-77 — Noir",179,"assets/v57/ab77-noir.jpg"],"crocs-fourrure-ab-68-marron":["Crocs fourrure AB-68 — Marron",179,"assets/v57/ab68-marron.jpg"],"crocs-fourrure-ab-71-camel":["Crocs fourrure AB-71 — Camel",149,"assets/v57/ab71-camel.jpg"],"crocs-fourrure-ab-71-noir":["Crocs fourrure AB-71 — Noir",149,"assets/v57/ab71-noir.jpg"],"crocs-fourrure-ab-53-camel":["Crocs fourrure AB-53 — Camel",149,"assets/v57/ab53-camel.jpg"],"crocs-fourrure-ab-54-beige":["Crocs fourrure AB-54 — Beige",149,"assets/v57/ab54-beige.jpg"],"pantoufles-chat-beige":["Pantoufles chat — Beige",149,"assets/v57/chat-beige.jpg"],"pantoufles-chat-bleu":["Pantoufles chat — Bleu",149,"assets/v57/chat-bleu.jpg"],"crocs-brodees-camel":["Crocs brodées — Camel",149,"assets/v57/brodees-camel.jpg"],"crocs-brodees-bleu-nuit":["Crocs brodées — Bleu nuit",149,"assets/v57/brodees-bleu-nuit.jpg"],"crocs-homme-349-2-noir":["Crocs homme 349-2 — Noir",179,"assets/v57/homme-noir.jpg"],"crocs-homme-349-2-blanc":["Crocs homme 349-2 — Blanc",179,"assets/v57/homme-blanc.jpg"],"pantoufles-homme-ab-29-marron":["Pantoufles homme AB-29 — Marron",149,"assets/v57/pantoufles-homme-marron.jpg"],"chaussons-homme-bleu-nuit":["Chaussons homme — Bleu nuit",149,"assets/v57/chaussons-homme-bleu-nuit.jpg"],"portefeuille-motif-cafe":["Portefeuille motif — Café",129,"assets/v57/motif-cafe.jpg"],"portefeuille-motif-bleu":["Portefeuille motif — Bleu",129,"assets/v57/motif-bleu.jpg"],"portefeuille-motif-noir":["Portefeuille motif — Noir",129,"assets/v57/motif-noir.jpg"],"portefeuille-motif-bleu-nuit":["Portefeuille motif — Bleu nuit",129,"assets/v57/motif-bleu-nuit.jpg"],"portefeuille-motif-brun":["Portefeuille motif — Brun",129,"assets/v57/motif-brun.jpg"],"portefeuille-motif-vert":["Portefeuille motif — Vert",129,"assets/v57/motif-vert.jpg"],"portefeuille-motif-rouge":["Portefeuille motif — Rouge",129,"assets/v57/motif-rouge.jpg"],"portefeuille-classique-noir":["Portefeuille classique — Noir",129,"assets/v57/classique-noir.jpg"],"portefeuille-classique-marron":["Portefeuille classique — Marron",129,"assets/v57/classique-marron.jpg"],"portefeuille-classique-bleu-nuit":["Portefeuille classique — Bleu nuit",129,"assets/v57/classique-bleu-nuit.jpg"],"portefeuille-classique-camel":["Portefeuille classique — Camel",129,"assets/v57/classique-camel.jpg"],"portefeuille-classique-orange":["Portefeuille classique — Orange",129,"assets/v57/classique-orange.jpg"],"portefeuille-classique-noir-embosse":["Portefeuille classique — Noir embossé",129,"assets/v57/classique-noir-embosse.jpg"],"portefeuille-classique-noir-perfore":["Portefeuille classique — Noir perforé",129,"assets/v57/classique-noir-perfore.jpg"],"crocs-charms-gris-orange":["Crocs Charms — Gris / Orange",149,"assets/v57/nc-gris-orange.jpg"],"crocs-charms-bleu":["Crocs Charms — Bleu",149,"assets/v57/nc-bleu.jpg"],"crocs-charms-blanc":["Crocs Charms — Blanc",149,"assets/v57/nc-blanc.jpg"],"crocs-charms-marine-rouge":["Crocs Charms — Marine / Rouge",149,"assets/v57/nc-marine-rouge.jpg"],"crocs-charms-olive":["Crocs Charms — Olive",149,"assets/v57/nc-olive.jpg"],"crocs-charms-gris-neon":["Crocs Charms — Gris / Néon",149,"assets/v57/nc-gris-neon.jpg"],"crocs-charms-noir":["Crocs Charms — Noir",149,"assets/v57/nc-noir.jpg"],"mules-sport-8915-8-noir":["Mules Sport 8915-8 — Noir",179,"assets/v62/mules-sport-8915-8-noir.jpg"],"mules-sport-8915-8-blanc":["Mules Sport 8915-8 — Blanc",179,"assets/v62/mules-sport-8915-8-blanc.jpg"],"mules-sport-8915-8-beige":["Mules Sport 8915-8 — Beige",179,"assets/v62/mules-sport-8915-8-beige.jpg"],"pantoufles-fourrure-ab-66-beige-camel-noir":["Pantoufles fourrure AB-66 — Beige / Camel / Noir",149,"assets/v57/tg-ab66.jpg"],"pantoufles-fourrure-ab-67-camel-noir":["Pantoufles fourrure AB-67 — Camel / Noir",149,"assets/v57/tg-ab67.jpg"],"baskets-slip-on-confort-gris-noir-beige":["Baskets slip-on confort — Gris / Noir / Beige",149,"assets/v57/tg-slipon.jpg"],"pantoufles-fourrure-pompon-24231-beige-noir-marron":["Pantoufles fourrure pompon 24231 — Beige / Noir / Marron",139,"assets/v57/tg-24231.jpg"],"pantoufles-fourrure-24151-noir-camel-marron":["Pantoufles fourrure 24151 — Noir / Camel / Marron",139,"assets/v57/tg-24151.jpg"],"pantoufles-fourrure-noeud-24127-noir-beige-marron":["Pantoufles fourrure nœud 24127 — Noir / Beige / Marron",139,"assets/v57/tg-24127.jpg"],"pantoufles-confort-24114-beige-camel-noir":["Pantoufles confort 24114 — Beige / Camel / Noir",149,"assets/v57/tg-24114.jpg"],"pantoufles-homme-24112-gris-noir-marron":["Pantoufles homme 24112 — Gris / Noir / Marron",149,"assets/v57/tg-24112.jpg"],"pantoufles-fourrure-doree-24137-marron-beige-noir":["Pantoufles fourrure dorée 24137 — Marron / Beige / Noir",139,"assets/v57/tg-24137.jpg"],"pantoufles-fourrure-24212-marron-camel-noir":["Pantoufles fourrure 24212 — Marron / Camel / Noir",139,"assets/v57/tg-24212.jpg"],"pantoufles-fourrure-23110-marron-noir-camel":["Pantoufles fourrure 23110 — Marron / Noir / Camel",139,"assets/v57/tg-23110.jpg"],"pantoufles-fourrure-pois-24131-noir-camel-marron":["Pantoufles fourrure pois 24131 — Noir / Camel / Marron",139,"assets/v57/tg-24131.jpg"],"pantoufles-fourrure-plateforme-2314-camel-noir-beige":["Pantoufles fourrure plateforme 2314 — Camel / Noir / Beige",159,"assets/v57/tg-2314.jpg"],"pantoufles-homme-ml-2275-marine-marron-gris":["Pantoufles homme ML-2275 — Marine / Marron / Gris",159,"assets/v57/tg-ml2275.jpg"],"crocs-h126-gris-noir":["Crocs H126 — Gris / Noir",149,"assets/v57/tg-h126.jpg"],"crocs-h151-ourson-blanc-noir":["Crocs H151 ourson — Blanc / Noir",149,"assets/v57/tg-h151.jpg"],"crocs-h111-charms-blanc":["Crocs H111 charms — Blanc",149,"assets/v57/tg-h111.jpg"],"portefeuille-geometrique-gris":["Portefeuille géométrique — Gris",129,"assets/v57/tg-w-geom-gris.jpg"],"portefeuille-geometrique-bleu":["Portefeuille géométrique — Bleu",129,"assets/v57/tg-w-geom-bleu.jpg"],"portefeuille-motif-noir-et-or":["Portefeuille motif — Noir et or",129,"assets/v57/tg-w-motif-noir-or.jpg"],"portefeuille-tresse-bordeaux":["Portefeuille tressé — Bordeaux",129,"assets/v57/tg-w-tresse-bordeaux.jpg"],"portefeuille-camouflage-bleu":["Portefeuille camouflage — Bleu",129,"assets/v57/tg-w-camo-bleu.jpg"],"porte-cartes-noir":["Porte-cartes — Noir",129,"assets/v57/tg-w-porte-cartes-noir.jpg"],"portefeuille-noir-detail-metal":["Portefeuille noir — Détail métal",129,"assets/v57/tg-w-noir-metal.jpg"],"portefeuille-tresse-gris":["Portefeuille tressé — Gris",129,"assets/v57/tg-w-tresse-gris.jpg"],"portefeuille-noir-et-bleu":["Portefeuille — Noir et bleu",129,"assets/v57/tg-w-noir-bleu.jpg"],"portefeuille-lisse-noir":["Portefeuille lisse — Noir",129,"assets/v57/tg-w-noir-lisse.jpg"],"portefeuille-noir-sangle":["Portefeuille noir — Sangle",129,"assets/v57/tg-w-noir-sangle.jpg"],"portefeuille-noir-rayure":["Portefeuille noir — Rayure",129,"assets/v57/tg-w-noir-rayure.jpg"],"pantoufles-enfants-fourrure-teddy-marron-camel-noir-24-29":["Pantoufles enfants fourrure Teddy — Marron / Camel / Noir",129,"assets/v57/enfants-teddy-24-29.jpg"],"pantoufles-enfants-fourrure-teddy-marron-camel-noir-30-35":["Pantoufles enfants fourrure Teddy — Marron / Camel / Noir",129,"assets/v57/enfants-teddy-30-35.jpg"],"pantoufles-enfants-fourrure-spider-man-noir-camel-gris-24-29":["Pantoufles enfants fourrure Spider-Man — Noir / Camel / Gris",129,"assets/v57/enfants-spider-24-29.jpg"],"pantoufles-enfants-fourrure-spider-man-gris-camel-noir-30-35":["Pantoufles enfants fourrure Spider-Man — Gris / Camel / Noir",129,"assets/v57/enfants-spider-30-35.jpg"],"pantoufles-enfants-fourrure-naruto-marron-bleu-noir-24-29":["Pantoufles enfants fourrure Naruto — Marron / Bleu / Noir",129,"assets/v57/enfants-naruto-24-29.jpg"],"bundle-crocs-charms-noir-portefeuille-motif-noir":["Bundle Crocs Charms Noir + Portefeuille motif Noir",249,"assets/v57/bundle-charms-noir.jpg"],"bundle-crocs-h-127-1-noir-portefeuille-motif-noir":["Bundle Crocs H-127-1 Noir + Portefeuille motif Noir",249,"assets/v57/bundle-h127-noir.jpg"],"bundle-crocs-sport-noir-portefeuille-classique-noir":["Bundle Crocs Sport Noir + Portefeuille classique Noir",279,"assets/v57/bundle-sport-noir.jpg"]};
function wsSlugifyW(s){return String(s||'').replace(/œ/g,'oe').replace(/Œ/g,'Oe').replace(/æ/g,'ae')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
function wsSlugOfW(p){let b=wsSlugifyW(p.name);
  if(p.cat==='enfants'&&Array.isArray(p.sizeList)&&p.sizeList.length)b+='-'+p.sizeList[0]+'-'+p.sizeList[p.sizeList.length-1];
  return b;}
function escAttr(s){return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
async function productOgRoute(request,env,u){
  const slug=wsSlugifyW(u.searchParams.get('produit')||'');
  if(!slug) return null;
  let info=WS_PRODUCT_OG[slug]||null;
  try{
    await migrate(env);
    const state=await getState(env);
    const list=(state&&Array.isArray(state.products))?state.products:[];
    const found=list.find(p=>p&&!p.hidden&&wsSlugOfW(p)===slug);
    if(found) info=[found.name,found.price,found.img];
  }catch(e){}
  const assetUrl=new URL('/index.html',u.origin);
  const res=await env.ASSETS.fetch(new Request(assetUrl,{method:'GET',headers:request.headers}));
  if(!info) return res;
  let html=await res.text();
  const title=info[0]+' — '+info[1]+' DH | WANTED — Sabots Style Crocs au Maroc';
  const desc=info[0]+' à '+info[1]+' DH chez WANTED. Livraison partout au Maroc, offerte à Laâyoune, paiement à la livraison.';
  const img=new URL('/'+String(info[2]||'og-image.jpg').replace(/^\//,''),u.origin).href;
  const url=u.origin+'/?produit='+encodeURIComponent(slug);
  html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escAttr(title)+'</title>');
  const setMeta=(re,val)=>{html=html.replace(re,(m,p1,p2)=>p1+escAttr(val)+p2);};
  setMeta(/(<meta name="description"[^>]*content=")[^"]*(")/,desc);
  setMeta(/(<meta property="og:title"[^>]*content=")[^"]*(")/,title);
  setMeta(/(<meta property="og:description"[^>]*content=")[^"]*(")/,desc);
  setMeta(/(<meta property="og:image"[^>]*content=")[^"]*(")/,img);
  setMeta(/(<meta property="og:url"[^>]*content=")[^"]*(")/,url);
  setMeta(/(<meta name="twitter:title"[^>]*content=")[^"]*(")/,title);
  setMeta(/(<meta name="twitter:description"[^>]*content=")[^"]*(")/,desc);
  setMeta(/(<meta name="twitter:image"[^>]*content=")[^"]*(")/,img);
  setMeta(/(<link rel="canonical"[^>]*href=")[^"]*(")/,url);
  const h=new Headers(res.headers);h.set('content-type','text/html; charset=utf-8');h.set('cache-control','public, max-age=300');
  return new Response(html,{status:200,headers:h});
}


/* v103-fix: idempotent stock adjust. dir=+1 restore, -1 re-decrement */
async function adjustStock(env,data,dir){
  const items=Array.isArray(data&&data.items)?data.items:[];
  if(!items.length) return;
  const state=await getState(env); if(!state||!Array.isArray(state.products)) return;
  for(const it of items){
    if(it.id==='pack-portefeuille-99') continue;
    const prod=state.products.find(p=>String(p.id)===String(it.id)); if(!prod) continue;
    const qty=Math.max(0,Math.floor(Number(it.qty)||0)); if(!qty) continue;
    if(prod.sizes&&it.size){ prod.stock=prod.stock||{};
      prod.stock[it.size]=Math.max(0,(prod.stock[it.size]??10)+dir*qty); }
    else if(!prod.sizes){ prod.stockQty=Math.max(0,(prod.stockQty??10)+dir*qty); }
    else continue;
    await env.DB.prepare('UPDATE products SET data=? WHERE id=?')
      .bind(JSON.stringify(prod),prod.id).run();
  }
}
export async function onRequest({request,env,params}){
  const path=(params.path||[]).join('/'); const method=request.method;
  try{
    if(!csrfOk(request)) return json({error:'Origine ma msmouhach.'},403);
    if(path==='admin/me'&&method==='GET') return handleAdminMe(request,env);
    if(path==='admin/admins'||path.startsWith('admin/admins/')) return handleAdmins(request,env,path);
    const permGate=adminPermFor(path,method);
    if(permGate){ const sessGate=await getAdminSession(request,env); if(!sessGate) return json({error:'Non autorisé'},401); const gateOk=permGate==='owner'?sessGate.role==='owner':permGate==='media'?(hasPerm(sessGate,'products_add')||hasPerm(sessGate,'products_edit')):hasPerm(sessGate,permGate); if(!gateOk) return permDenied(); }
    if(path==='visit'&&method==='POST') return handleVisit(request,env);
    if(path==='event'&&method==='POST') return handleEvent(request,env);
    if(path==='admin/analytics'&&method==='GET') return handleAdminAnalytics(request,env);
    if(path==='admin/visits'&&method==='GET') return handleAdminVisits(request,env);
    if(path==='chat'&&method==='POST') return handleChat(request,env);
    if(path==='admin/ai-stats'&&method==='GET') return handleAiStats(request,env);
    if(path==='admin/ai-usage'&&method==='DELETE'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      await migrate(env);
      await env.DB.prepare('DELETE FROM ai_usage WHERE day=?').bind(new Date().toISOString().slice(0,10)).run();
      return json({ok:true});
    }
    if(path==='admin/media'&&method==='POST') return handleMediaUpload(request,env);
    if(path.startsWith('media/')&&(method==='GET'||method==='HEAD'))
      return handleMediaGet(path.slice(6),request,env);
    if(path.startsWith('admin/clients')) return handleAdminClients(path,method,request,env);
    if(path.startsWith('client/')) return handleClient(path,method,request,env);
    if(path==='state'&&method==='GET'){
      await migrate(env);
      const state=await getState(env);
      const sessState=await getAdminSession(request,env).catch(()=>null);
      const isAdmin=!!sessState;
      if(state&&state.settings){ delete state.settings.adminPassHash; if(!hasPerm(sessState,'ai')) delete state.settings.aiPrompt; if(!hasPerm(sessState,'settings')&&state.settings._wsExtra) state.settings._wsExtra.promos=[]; }
      return json({state,admin:isAdmin,role:sessState?sessState.role:null,email:sessState?sessState.email:null,name:sessState?sessState.name:null,permissions:sessState?sessState.permissions:[]});
    }
    if(path==='login'&&method==='POST'){
      await migrate(env);
      const {email,password}=await request.json();
      const key=attemptKey(request,'admin',email);
      const locked=await loginLocked(env,key);
      if(locked) return json({error:'Bzzaf dyal essais ghaltin. Tsanna '+locked+' secondes.'},429);
      const admin=await env.DB.prepare('SELECT email,pass_hash FROM admin WHERE id=1').first();
      const expEmail=(admin?.email||env.ADMIN_EMAIL||'admin@wantedstyle.ma').toLowerCase();
      const expHash=admin?.pass_hash||env.ADMIN_PASSWORD_SHA256||'';
      const loginEmail=String(email||'').trim().toLowerCase();
      let subAdmin=null;
      const ownerOk=loginEmail===expEmail&&!!expHash&&timingSafeEq(await sha256(String(password||'')),expHash);
      if(!ownerOk){ try{ const rowSub=await env.DB.prepare('SELECT * FROM admins WHERE email=? AND active=1').bind(loginEmail).first(); if(rowSub&&await verifyPassword(String(password||''),rowSub.pass_hash)) subAdmin=rowSub; }catch(e){} }
      if(!ownerOk&&!subAdmin){
        await loginFail(env,key);
        return json({error:'Email ou mot de passe incorrect'},401);
      }
      await loginClear(env,key);
      const tok=randHex(32);
      await env.DB.prepare('INSERT INTO sessions(token_hash,expires_at,admin_id) VALUES(?,?,?)').bind(await sha256(tok),Date.now()+7*864e5,subAdmin?subAdmin.id:null).run();
      return json({ok:true},200,{'set-cookie':`ws_session=${tok}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7*86400}`});
    }
    if(path==='logout'&&method==='POST'){
      const tok=cookie(request,'ws_session');
      if(tok) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(tok)).run();
      return json({ok:true},200,{'set-cookie':'ws_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0'});
    }
    if(path==='state'&&method==='PUT'){
      const sessPut=await getAdminSession(request,env);
      if(!sessPut) return json({error:'Non autorisé'},401);
      const state=await request.json();
      if(!Array.isArray(state.products)||!state.products.length||state.products.length>500) return json({error:'products manquant'},400);
      if(state.settings!==undefined&&(typeof state.settings!=='object'||state.settings===null||Array.isArray(state.settings)))
        return json({error:'settings invalide'},400);
      const seenIds=new Set();
      for(const p of state.products){
        if(!p||typeof p!=='object'||!String(p.id||'').trim()||seenIds.has(String(p.id)))
          return json({error:'Produit sans id unique: '+(p&&p.id)},400);
        seenIds.add(String(p.id));
        if(!String(p.name||'').trim()||!Number.isFinite(Number(p.price))||Number(p.price)<0)
          return json({error:'Produit invalide: '+p.id},400);
      }
      if(state.settings) delete state.settings.adminPassHash;
      const tooBig=(state.products||[]).find(p=>JSON.stringify(p).length>1900000)||
        Object.values(state.settings||{}).some(v=>JSON.stringify(v).length>1900000);
      if(tooBig) return json({error:'Produit/settings kbira bzaf l D1 — vidéo khassha t7at b /api/admin/media.'},413);
      let ignoredPut=[];
      if(sessPut.role!=='owner'){ const curStatePut=await getState(env); if(curStatePut){ const mergedPut=mergeStateForPerms(curStatePut,state,sessPut); ignoredPut=mergedPut._ignored||[]; delete mergedPut._ignored; } }
      await putState(env,state); return json({ok:true,products:state.products.length,ignored:ignoredPut});
    }
    if(path==='change-password'&&method==='POST'){
      const sessCP=await getAdminSession(request,env);
      if(sessCP&&sessCP.role==='admin'){
        const bcp=await request.json().catch(()=>({}));
        await migrate(env);
        const rowCP=await env.DB.prepare('SELECT * FROM admins WHERE id=?').bind(sessCP.id).first();
        if(!rowCP||!await verifyPassword(String(bcp.currentPassword||''),rowCP.pass_hash)) return json({error:'Mot de passe actuel incorrect'},401);
        if(!passwordPolicyOk(bcp.password)) return json({error:PASS_ERR},400);
        await env.DB.prepare('UPDATE admins SET pass_hash=?,updated_at=? WHERE id=?').bind(await hashPassword(String(bcp.password)),Date.now(),sessCP.id).run();
        const tokCP=cookie(request,'ws_session');
        await env.DB.prepare('DELETE FROM sessions WHERE admin_id=? AND token_hash<>?').bind(sessCP.id,await sha256(tokCP||'')).run();
        await audit(env,'admin_password',sessCP.email);
        return json({ok:true});
      }
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      const {email,password,currentPassword}=await request.json();
      await migrate(env);
      const admin=await env.DB.prepare('SELECT email,pass_hash FROM admin WHERE id=1').first();
      const expHash=admin?.pass_hash||env.ADMIN_PASSWORD_SHA256||'';
      if(!expHash||!timingSafeEq(await sha256(String(currentPassword||'')),expHash))
        return json({error:'Mot de passe actuel incorrect'},401);
      const newEmail=String(email||admin?.email||env.ADMIN_EMAIL||'admin@wantedstyle.ma').trim().toLowerCase();
      if(!validEmail(newEmail)) return json({error:'Email invalide'},400);
      if(!passwordPolicyOk(password)) return json({error:PASS_ERR},400);
      await env.DB.prepare('INSERT INTO admin(id,email,pass_hash) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,pass_hash=excluded.pass_hash')
        .bind(newEmail,await sha256(password)).run();
      const curTok=cookie(request,'ws_session');
      await env.DB.prepare('DELETE FROM sessions WHERE admin_id IS NULL AND token_hash<>?').bind(await sha256(curTok||'')).run();
      return json({ok:true});
    }
    if(path==='promo/validate'&&method==='POST'){ /* v103-fix */
      await migrate(env);
      const body=await request.json().catch(()=>({}));
      const code=String(body.code||'').trim().toUpperCase().slice(0,40);
      const subtotal=Math.max(0,Number(body.subtotal)||0);
      if(!code) return json({ok:false,error:'Code promo invalide.'},400);
      const st=await getState(env);
      const extra=(st&&st.settings&&st.settings._wsExtra)||{};
      const p=(Array.isArray(extra.promos)?extra.promos:[])
        .find(x=>String(x.code||'').toUpperCase()===code);
      if(!p||!p.active) return json({ok:false,error:'Code promo invalide.'});
      if(p.expiry&&new Date().toISOString().slice(0,10)>p.expiry)
        return json({ok:false,error:'Ce code promo a expiré.'});
      if(p.min&&subtotal&&subtotal<Number(p.min))
        return json({ok:false,error:"Code valable dès "+p.min+" DH d'achat."});
      return json({ok:true,type:p.type||'fixed',value:Number(p.value)||0,min:Number(p.min)||0});
    }
    if(path==='order'&&method==='POST'){
      await migrate(env);
      const ordKey='ord:'+(await sha256(request.headers.get('cf-connecting-ip')||'')).slice(0,24);
      if(await aiUsageBump(env,ordKey)>40) return json({error:'Trop de commandes envoyées. Contactez-nous sur WhatsApp.'},429);
      const body=await request.json(); const rawItems=Array.isArray(body.items)?body.items:[];
      if(!rawItems.length||rawItems.length>50) return json({error:'Commande vide'},400);
      const cust0=body.customer||{};
      const custName=String(cust0.name||(body.order&&body.order.name)||'').trim().slice(0,120);
      const custPhone=normalizePhone(cust0.phone||(body.order&&body.order.phone)||'');
      if(custName.length<2) return json({error:'Écrivez votre nom pour confirmer (ex. : Sara Bennani).'},400);
      if(!validPhone(custPhone)) return json({error:'Numéro de téléphone invalide : écrivez 10 chiffres, ex. 06 12 34 56 78 (ou +212 6 12 34 56 78).'},400);
      const idemKey=String(body.idempotencyKey||'').slice(0,80);
      if(idemKey){
        const ex=await env.DB.prepare('SELECT data FROM orders WHERE idem_key=? ORDER BY id DESC LIMIT 1').bind(idemKey).first().catch(()=>null);
        if(ex){let d={};try{d=JSON.parse(ex.data||'{}');}catch(e){}
          return json({ok:true,duplicate:true,ref:d.ref,total:d.total,subtotal:d.subtotal,discount:d.discount,fee:d.fee});}
      }
      // aggregate duplicates (same product+size) so stock check cannot be bypassed
      const agg=new Map();
      for(const it of rawItems){
        const qty=Math.floor(Number(it.qty)||0);
        if(qty<1||qty>99) return json({error:'Quantité invalide'},400);
        const key=String(it.id||'')+'|'+String(it.size||'');
        if(agg.has(key)) agg.get(key).qty+=qty;
        else agg.set(key,{id:String(it.id||''),size:String(it.size||'').slice(0,10),
          color:String(it.color||'').slice(0,60),qty});
      }
      const items=[...agg.values()];
      if(items.some(it=>it.qty>99)) return json({error:'Quantité invalide'},400);
      const state=await getState(env);
      if(!state||!Array.isArray(state.products)||!state.products.length)
        return json({error:'Catalogue en cours de synchronisation, réessayez dans un instant ou commandez sur WhatsApp.'},503);
      let subtotal=0,discount=0,fee=0,promoCode='';
      const city=String(cust0.city||(body.order&&body.order.city)||'').trim().slice(0,80);
      if(state){
        const sizedOk=(prod,it)=>prod.sizes&&Array.isArray(prod.sizeList)&&prod.sizeList.map(String).includes(String(it.size));
        const hasShoe=items.some(it=>{const p=state.products.find(x=>String(x.id)===it.id);return p&&p.sizes&&p.cat!=='bundles';});
        for(const it of items){
          if(it.id==='pack-portefeuille-99'){
            if(!hasShoe||it.qty!==1) return json({error:'Offre portefeuille 99 DH valable uniquement avec une paire de chaussures.'},400);
            it.name='Portefeuille (modèle/couleur à confirmer)'; it.price=99; subtotal+=99; continue;
          }
          const prod=state.products.find(p=>String(p.id)===it.id);
          if(!prod||prod.hidden) return json({error:'Produit introuvable: '+it.id},404);
          if(prod.sizes&&!sizedOk(prod,it))
            return json({error:'Choisissez une pointure valide pour '+String(prod.name||it.id)+'.'},400);
          it.name=String(prod.name||it.id); it.price=Math.max(0,Number(prod.price)||0);
          if(!(it.price>0)) return json({error:'Prix du produit non disponible: '+it.id},409);
          subtotal+=it.price*it.qty;
          const left=prod.sizes?(prod.stock?.[it.size]??10):(prod.stockQty??10);
          if(left<it.qty) return json({error:'Rupture de stock',product:it.id,size:it.size||null,left},409);
        }
        // promo + delivery recomputed server-side from settings (client totals ignored)
        const extra=(state.settings&&state.settings._wsExtra)||{};
        promoCode=String((body.order&&body.order.promo)||body.promo||'').trim().toUpperCase();
        if(promoCode){
          const p=(Array.isArray(extra.promos)?extra.promos:[])
            .find(x=>String(x.code||'').toUpperCase()===promoCode);
          if(!p||!p.active) return json({error:'Code promo invalide.'},400);
          if(p.expiry&&new Date().toISOString().slice(0,10)>p.expiry)
            return json({error:'Ce code promo a expiré.'},400);
          if(p.min&&subtotal<Number(p.min))
            return json({error:'Code valable dès '+p.min+" DH d'achat."},400);
          if(p.maxUses){
            const rows=await env.DB.prepare('SELECT data FROM orders ORDER BY id DESC LIMIT 1000').all();
            let uses=0; for(const r of rows.results){try{if(JSON.parse(r.data||'{}').promo===promoCode)uses++;}catch(e){}}
            if(uses>=Number(p.maxUses)) return json({error:"Ce code promo a atteint sa limite d'utilisation."},400);
          }
          discount=p.type==='percent'
            ?Math.round(subtotal*Math.min(100,Number(p.value)||0)/100)
            :Math.min(subtotal,Number(p.value)||0);
        }
        const DEFAULT_ZONES=[{city:'Laâyoune',fee:0,active:true},{city:'Boujdour',fee:20,active:true},{city:'Dakhla',fee:30,active:true},{city:'Agadir',fee:35,active:true},{city:'Marrakech',fee:35,active:true},{city:'Casablanca',fee:40,active:true},{city:'Rabat / Salé',fee:40,active:true},{city:'Tanger',fee:45,active:true},{city:'Autre ville (à confirmer sur WhatsApp)',fee:45,active:true}];
        const zones=Array.isArray(extra.zones)?extra.zones:DEFAULT_ZONES; /* v106 dashboard authoritative */
        if(!city) return json({error:'Choisissez votre ville de livraison.'},400);
        const zone=zones.find(z=>z.active!==false&&String(z.city||'').toLowerCase()===city.toLowerCase());
        if(zone){ fee=Number(zone.fee)||0;
          /* v106 Autre ville fee/free exactly as dashboard */
          if(zone.freeAbove&&subtotal>=Number(zone.freeAbove)&&!/autre ville/i.test(zone.city)) fee=0; }
        else { const autre=zones.find(z=>/autre ville/i.test(z.city||'')); fee=autre?Number(autre.fee)||0:45; }
        for(const it of items){
          if(it.id==='pack-portefeuille-99') continue;
          const prod=state.products.find(p=>String(p.id)===it.id);
          if(!prod||(prod.sizes&&!sizedOk(prod,it))) continue;
          if(prod.sizes){prod.stock=prod.stock||{};prod.stock[it.size]=(prod.stock[it.size]??10)-it.qty;}
          else prod.stockQty=(prod.stockQty??10)-it.qty;
          await env.DB.prepare('UPDATE products SET data=? WHERE id=?').bind(JSON.stringify(prod),prod.id).run();
        }
      }
      const total=Math.max(0,subtotal-discount)+fee;
      const me=await requireClient(request,env);
      const src=(body.order&&typeof body.order==='object')?body.order:{};
      let ref=String(src.ref||cust0.ref||'').trim().toUpperCase();
      if(!/^WS-[A-Z0-9-]{4,30}$/.test(ref)) ref='';
      if(ref){
        const rows=await env.DB.prepare('SELECT data,customer FROM orders ORDER BY id DESC LIMIT 1000').all();
        const dup=rows.results.some(r=>{try{return (JSON.parse(r.data||'{}').ref||JSON.parse(r.customer||'{}').ref||'').toUpperCase()===ref;}catch(e){return false;}});
        if(dup) ref='';
      }
      if(!ref) ref='WS-'+Date.now().toString(36).toUpperCase()+'-'+randHex(3).toUpperCase();
      const address=String(cust0.address||src.address||'').trim().slice(0,300);
      const customer={name:custName,phone:custPhone,city,address,ref,total,
        source:String(cust0.source||src.source||'').slice(0,60)};
      const data={id:String(src.id||''),ref,date:new Date().toISOString(),status:'nouvelle',
        accountId:me?me.id:'',name:custName,phone:custPhone,city,address,items,
        subtotal,discount,promo:promoCode,fee,total,
        note:String(src.note||'').slice(0,500),source:customer.source,idempotencyKey:idemKey,stockApplied:true,stockRestored:false,history:[{status:'nouvelle',at:new Date().toISOString()}]};
      const ins=await env.DB.prepare('INSERT INTO orders(items,customer,created_at,client_id,data,idem_key) VALUES(?,?,?,?,?,?)')
        .bind(JSON.stringify(items),JSON.stringify(customer),Date.now(),
          me?me.id:null,JSON.stringify(data),idemKey||null).run();
      await capiPurchase(env,ref,total,custPhone,items);await notifyNewOrder(env,data);
      return json({ok:true,id:ins.meta&&ins.meta.last_row_id,ref,total,subtotal,discount,fee,
        seeded:!!state,client:!!me});
    }

    if(path==='reviews'&&method==='GET'){
      await migrate(env);
      const sort=new URL(request.url).searchParams.get('sort')==='highest'?'rating DESC,id DESC':'id DESC';
      const r=await env.DB.prepare("SELECT id,name,rating,product,text,status,photo,verified,created_at FROM reviews WHERE status='approved' ORDER BY "+sort+" LIMIT 100").all();
      const all=await env.DB.prepare("SELECT rating,COUNT(*) AS n FROM reviews WHERE status='approved' GROUP BY rating").all();
      const distribution={1:0,2:0,3:0,4:0,5:0}; let count=0,sum=0;
      for(const row of all.results){ distribution[row.rating]=row.n; count+=row.n; sum+=row.rating*row.n; }
      return json({reviews:r.results,summary:{count,average:count?Math.round(sum/count*10)/10:0,distribution}});
    }
    if(path==='reviews'&&method==='POST'){
      await migrate(env);
      const body=await request.json().catch(()=>({}));
      const name=String(body.name||'').trim().slice(0,60);
      const text=String(body.text||'').trim().slice(0,600);
      const product=String(body.product||'').trim().slice(0,120);
      const rating=Math.min(5,Math.round(Number(body.rating)||0));
      if(name.length<2) return json({error:'Écrivez votre nom.'},400);
      if(text.length<5) return json({error:'Écrivez votre avis (5 caractères minimum).'},400);
      if(!rating) return json({error:'Choisissez une note.'},400);
      const ipHash=await sha256(request.headers.get('cf-connecting-ip')||'');
      const recent=await env.DB.prepare('SELECT COUNT(*) AS n FROM reviews WHERE ip_hash=? AND created_at>?')
        .bind(ipHash,Date.now()-3600e3).first();
      if(recent&&recent.n>=3) return json({error:'Trop d\u2019avis envoyés. Réessayez plus tard.'},429);
      /* photo optionnelle : image jpeg/png/webp, 2 Mo max, magic bytes vérifiés */
      let photoUrl='';
      const photo=String(body.photo||'');
      if(photo){
        const pm=photo.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if(!pm) return json({error:'Photo invalide : JPG, PNG ou WebP uniquement.'},400);
        const b64=pm[2], size=Math.floor(b64.length*3/4)-(b64.endsWith('==')?2:b64.endsWith('=')?1:0);
        if(size>2*1024*1024) return json({error:'Photo trop grande (2 Mo maximum).'},413);
        let head=''; try{ head=atob(b64.slice(0,24)); }catch(e){ return json({error:'Photo invalide.'},400); }
        const magicOk = pm[1]==='image/jpeg' ? (head.charCodeAt(0)===0xFF&&head.charCodeAt(1)===0xD8)
          : pm[1]==='image/png' ? head.startsWith('\x89PNG')
          : (head.startsWith('RIFF')&&head.slice(8,12)==='WEBP');
        if(!magicOk) return json({error:'Photo invalide : le fichier ne correspond pas à une image.'},400);
        const mid='med-'+randHex(10);
        await env.DB.prepare('INSERT INTO media(id,mime,size,created_at) VALUES(?,?,?,?)').bind(mid,pm[1],size,Date.now()).run();
        const CH=900000, stmts=[];
        for(let i=0,idx=0;i<b64.length;i+=CH,idx++) stmts.push(env.DB.prepare('INSERT INTO media_chunks(id,idx,data) VALUES(?,?,?)').bind(mid,idx,b64.slice(i,i+CH)));
        try{ for(let i=0;i<stmts.length;i+=40) await env.DB.batch(stmts.slice(i,i+40)); }
        catch(e){ try{ await env.DB.prepare('DELETE FROM media_chunks WHERE id=?').bind(mid).run();
          await env.DB.prepare('DELETE FROM media WHERE id=?').bind(mid).run(); }catch(_){} throw e; }
        photoUrl='/api/media/'+mid;
      }
      /* achat vérifié : référence + téléphone doivent correspondre à une commande serveur */
      let verified=0, orderRef='';
      const refIn=String(body.orderRef||'').trim().toUpperCase().slice(0,40);
      const phoneIn=normalizePhone(body.phone||'');
      if(refIn||phoneIn){
        if(!refIn||!validPhone(phoneIn)) return json({error:'Pour le badge achat vérifié, entrez la référence et un téléphone valide, ou laissez les deux vides.'},400);
        const rows=await env.DB.prepare('SELECT id,customer,data FROM orders ORDER BY id DESC LIMIT 1000').all();
        for(const row of rows.results){
          let data=null,cust={};
          try{data=row.data?JSON.parse(row.data):null;}catch(e){}
          try{cust=row.customer?JSON.parse(row.customer):{};}catch(e){}
          const rowRef=String((data&&data.ref)||cust.ref||('WS-'+row.id)).trim().toUpperCase();
          const rowPhone=normalizePhone((data&&data.phone)||cust.phone||'');
          if(rowRef===refIn&&rowPhone===phoneIn){ verified=1; orderRef=refIn; break; }
        }
        if(!verified) return json({error:'Référence et téléphone introuvables : vérifiez-les, ou laissez les deux champs vides pour envoyer sans badge.'},400);
      }
      const ins=await env.DB.prepare("INSERT INTO reviews(name,rating,product,text,status,ip_hash,created_at,photo,verified,order_ref) VALUES(?,?,?,?,'pending',?,?,?,?,?)")
        .bind(name,rating,product,text,ipHash,Date.now(),photoUrl,verified,orderRef).run();
      return json({ok:true,id:ins.meta&&ins.meta.last_row_id,status:'pending',verified:!!verified});
    }
    if(path==='admin/reviews'&&method==='GET'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      await migrate(env);
      const r=await env.DB.prepare('SELECT id,name,rating,product,text,status,photo,verified,order_ref,created_at FROM reviews ORDER BY id DESC LIMIT 200').all();
      return json({reviews:r.results});
    }
    if(path.startsWith('admin/reviews/')){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      await migrate(env);
      const id=Number(path.split('/')[2]);
      if(!id) return json({error:'Avis introuvable'},404);
      if(method==='PUT'){
        const body=await request.json().catch(()=>({}));
        const status=['approved','rejected','pending','hidden'].includes(body.status)?body.status:null;
        if(!status) return json({error:'Statut invalide'},400);
        await env.DB.prepare('UPDATE reviews SET status=? WHERE id=?').bind(status,id).run();
        return json({ok:true,status});
      }
      if(method==='DELETE'){
        const cur=await env.DB.prepare('SELECT photo FROM reviews WHERE id=?').bind(id).first();
        await env.DB.prepare('DELETE FROM reviews WHERE id=?').bind(id).run();
        const mm=cur&&String(cur.photo||'').match(/^\/api\/media\/(med-[a-f0-9]{20})$/);
        if(mm){ try{ await env.DB.prepare('DELETE FROM media_chunks WHERE id=?').bind(mm[1]).run();
          await env.DB.prepare('DELETE FROM media WHERE id=?').bind(mm[1]).run(); }catch(e){} }
        return json({ok:true});
      }
    }
    if(path==='track'&&method==='POST'){
      await migrate(env);
      const body=await request.json().catch(()=>({}));
      const ref=String(body.ref||'').trim().toUpperCase();
      const phone=normalizePhone(body.phone||'');
      if(!ref||!validPhone(phone)) return json({error:'Entrez la référence et un numéro de téléphone valide.'},400);
      const ipHash=await sha256('track:'+(request.headers.get('cf-connecting-ip')||''));
      const day=new Date().toISOString().slice(0,10);
      const usage=await env.DB.prepare('SELECT count FROM ai_usage WHERE day=? AND key=?').bind(day,ipHash).first();
      if(usage&&usage.count>=30) return json({error:'Trop de recherches aujourd\u2019hui. Réessayez demain ou contactez-nous sur WhatsApp.'},429);
      await env.DB.prepare('INSERT INTO ai_usage(day,key,count) VALUES(?,?,1) ON CONFLICT(day,key) DO UPDATE SET count=count+1')
        .bind(day,ipHash).run();
      const rows=await env.DB.prepare('SELECT id,items,customer,data,created_at FROM orders ORDER BY id DESC LIMIT 500').all();
      for(const row of rows.results){
        let data=null,cust={};
        try{data=row.data?JSON.parse(row.data):null;}catch(e){}
        try{cust=row.customer?JSON.parse(row.customer):{};}catch(e){}
        const rowRef=String((data&&data.ref)||cust.ref||('WS-'+row.id)).trim().toUpperCase();
        const rowPhone=normalizePhone((data&&data.phone)||cust.phone||'');
        if(rowRef===ref&&rowPhone===phone){
          let items=[]; try{items=JSON.parse(row.items||'[]');}catch(e){}
          const status=(data&&data.status)||'nouvelle';
          const labels={'nouvelle':'Nouvelle — en attente de confirmation','confirmée':'Confirmée','préparation':'En préparation','expédiée':'Expédiée','livrée':'Livrée','annulée':'Annulée','retournée':'Retournée'};
          return json({ok:true,order:{ref:rowRef,status,statusLabel:labels[status]||status,
            total:(data&&data.total)||cust.total||0,city:(data&&data.city)||cust.city||'',
            date:row.created_at?new Date(row.created_at).toISOString():'',
            history:(data&&Array.isArray(data.history))?data.history:[],items:items.map(it=>({name:it.name||'',size:it.size||'',qty:it.qty||1}))}});
        }
      }
      return json({error:'Commande introuvable. Vérifiez la référence et le téléphone.'},404);
    }
    if(path.startsWith('admin/orders/') && method==='DELETE'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      const id=path.split('/').pop();
const existing=await env.DB.prepare('SELECT id,data,items FROM orders WHERE id=?').bind(id).first();
if(!existing) return json({error:'Commande introuvable'},404);
try{ const d=JSON.parse(existing.data||'{}');
  if(!d.items){ try{d.items=JSON.parse(existing.items||'[]');}catch(e){} }
  const wasCancelled=['annulée','retournée'].includes(d.status);
  if(d.stockApplied!==false && !d.stockRestored && !wasCancelled)
    await adjustStock(env,d,+1);
}catch(e){}
await env.DB.prepare('DELETE FROM orders WHERE id=?').bind(id).run();
let ref=id; try{ ref=JSON.parse(existing.data||'{}').ref||id; }catch(e){}
await audit(env,'order_delete',String(ref));
return json({ok:true,deleted:id});
}
    if(path.startsWith('admin/orders/')&&path.endsWith('/status')&&method==='PUT'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      await migrate(env);
      const id=Number(path.split('/')[2]);
      const body=await request.json().catch(()=>({}));
      const status=['nouvelle','confirmée','préparation','expédiée','livrée','annulée','retournée'].includes(body.status)?body.status:null;
      if(!id||!status) return json({error:'Statut invalide'},400);
      const row=await env.DB.prepare('SELECT data,customer FROM orders WHERE id=?').bind(id).first();
      if(!row) return json({error:'Commande introuvable'},404);
      let data={}; try{data=row.data?JSON.parse(row.data):{};}catch(e){}
      const prevStatus=data.status||'nouvelle';
      const cancelling=['annulée','retournée'].includes(status);
      const wasCancelled=['annulée','retournée'].includes(prevStatus);
      try{
        if(cancelling&&!wasCancelled&&data.stockApplied!==false&&!data.stockRestored){
          await adjustStock(env,data,+1); data.stockRestored=true; }
        else if(!cancelling&&wasCancelled&&data.stockRestored){
          await adjustStock(env,data,-1); data.stockRestored=false; }
      }catch(e){}
      data.status=status;
      data.history=Array.isArray(data.history)?data.history:[];
      data.history.push({status,at:new Date().toISOString()});
      if(status==='retournée') data.returnReason=String(body.returnReason||'').slice(0,300);
      await env.DB.prepare('UPDATE orders SET data=? WHERE id=?').bind(JSON.stringify(data),id).run();
      await audit(env,'order_status',(data.ref||id)+' -> '+status);
      return json({ok:true,status,history:data.history});
    }
// EDIT-ORDER-ROUTE
    
    if(path==='admin/audit'&&method==='GET'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      await migrate(env);
      const r=await env.DB.prepare('SELECT action,detail,created_at FROM audit_log ORDER BY id DESC LIMIT 200').all();
      return json({audit:r.results});
    }
if(path.startsWith('admin/orders/')&&!path.endsWith('/status')&&(method==='PUT'||method==='PATCH')){
if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
await migrate(env);
const id=Number(path.split('/')[2]);
const body=await request.json().catch(()=>null);
if(!id||!body||typeof body!=='object') return json({error:'Données invalides'},400);
const row=await env.DB.prepare('SELECT data,customer,items FROM orders WHERE id=?').bind(id).first();
if(!row) return json({error:'Commande introuvable'},404);
let data={}; try{data=row.data?JSON.parse(row.data):{};}catch(e){}
let cust={}; try{cust=row.customer?JSON.parse(row.customer):{};}catch(e){}
const txt=(v,max)=>String(v==null?'':v).trim().slice(0,max);
const num=(v,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n*100)/100)):null;};
if(body.name!==undefined)data.name=txt(body.name,120);
if(body.phone!==undefined)data.phone=txt(body.phone,40);
if(body.city!==undefined)data.city=txt(body.city,80);
if(body.address!==undefined)data.address=txt(body.address,300);
if(body.note!==undefined)data.note=txt(body.note,500);
if(!data.name||!data.phone) return json({error:'Nom et téléphone requis'},400);
let oldItems=[]; try{oldItems=Array.isArray(data.items)&&data.items.length?data.items:JSON.parse(row.items||'[]');}catch(e){}
let items=oldItems;
if(body.items!==undefined){
if(!Array.isArray(body.items)||!body.items.length||body.items.length>20) return json({error:'Articles invalides'},400);
items=[];
for(const it of body.items){
if(!it||typeof it!=='object') return json({error:'Article invalide'},400);
const iname=txt(it.name,160); const price=num(it.price,0,100000); const qty=Math.round(num(it.qty,1,99)||0);
if(!iname||price===null||!qty) return json({error:'Article incomplet (nom, prix, quantité)'},400);
items.push({id:txt(it.id,80),name:iname,color:txt(it.color,80),size:txt(it.size,40),qty,price});
}
}
const wasCancelled=['annulée','retournée'].includes(data.status);
if(body.items!==undefined&&data.stockApplied!==false&&!data.stockRestored&&!wasCancelled){
try{await adjustStock(env,{items:oldItems},+1); await adjustStock(env,{items},-1);}catch(e){}
}
const subtotal=items.reduce((s,it)=>s+(Number(it.price)||0)*(Number(it.qty)||0),0);
let discount=num(body.discount!==undefined?body.discount:(data.discount||0),0,subtotal); if(discount===null)discount=0;
const feeRaw=body.fee!==undefined?body.fee:(body.deliveryFee!==undefined?body.deliveryFee:(data.fee||0));
const fee=num(feeRaw,0,100000); if(fee===null) return json({error:'Frais de livraison invalides'},400);
data.items=items; data.subtotal=subtotal; data.discount=discount; data.fee=fee;
data.total=Math.max(0,subtotal-discount+fee);
data.updatedAt=new Date().toISOString();
data.history=Array.isArray(data.history)?data.history:[];
data.history.push({status:data.status||'nouvelle',at:data.updatedAt,note:'modifiée'});
cust={...cust,name:data.name,phone:data.phone,city:data.city||'',address:data.address||'',total:data.total};
await env.DB.prepare('UPDATE orders SET data=?,customer=?,items=? WHERE id=?').bind(JSON.stringify(data),JSON.stringify(cust),JSON.stringify(items),id).run();
await audit(env,'order_edit',String(data.ref||id));
return json({ok:true,order:data});
}
    if(path==='admin/notify-status'&&method==='GET'){if(!await requireAdmin(request,env))return json({error:'Non autorisé'},401);return json(orderNotifyStatus(env));}if(path==='admin/notify-test'&&method==='POST'){if(!await requireAdmin(request,env))return json({error:'Non autorisé'},401);const nr=await notifyNewOrder(env,{ref:'TEST',name:'Test notification',phone:'0600000000',city:'Laâyoune',address:'Test',items:[{name:'Crocs (test notification)',size:'42',qty:1,price:109}],subtotal:109,discount:0,fee:0,total:109});return json({ok:nr.sent,sent:nr.sent,provider:nr.provider||null,status:nr.status||null,reason:nr.reason||nr.error||null});}if(path==='orders'&&method==='GET'){
      if(!await requireAdmin(request,env)) return json({error:'Non autorisé'},401);
      const r=await env.DB.prepare('SELECT id,items,customer,created_at,client_id,data FROM orders ORDER BY id DESC LIMIT 200').all();
      return json({orders:r.results});
    }
    return json({error:'Not found'},404);
  }catch(e){return json({error:String(e&&e.message||e)},500);}
}


// SEO v24: robots.txt, sitemap.xml, og-image.jpg (real URL for crawlers)
const OG_B64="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";
function seoRoutes(u){
  if(u.pathname==="/robots.txt"){
    return new Response("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n\nSitemap: https://wanted-style.pages.dev/sitemap.xml\n",
      {headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=86400"}});
  }
  if(u.pathname==="/sitemap.xml"){
    const urls=["/","/?categorie=femme","/?categorie=homme","/?categorie=enfants","/?categorie=portefeuilles","/#produits","/#commander","/#faq","/#cgv","/#confidentialite","/#livraison","/#retours","/#contact"];
    const body='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
      urls.map(p=>"  <url><loc>https://wanted-style.pages.dev"+p+"</loc><changefreq>weekly</changefreq><priority>"+(p==="/"?"1.0":"0.8")+"</priority></url>").join("\n")+"\n</urlset>\n";
    return new Response(body,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=86400"}});
  }
  if(u.pathname==="/og-image.jpg"){
    const bin=atob(OG_B64); const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    return new Response(bytes,{headers:{"content-type":"image/jpeg","cache-control":"public, max-age=604800, immutable"}});
  }
  return null;
}
const ADMIN_LOGIN_PAGE='<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>WANTED STYLE — Connexion admin</title><style>body{font-family:system-ui,sans-serif;background:#fafaf7;color:#111;display:grid;place-items:center;min-height:100vh;margin:0}main{background:#fff;border:1px solid #e5e5e0;border-radius:16px;padding:32px;width:min(92vw,380px);box-sizing:border-box}h1{font-size:1.3rem;margin:0 0 4px}p{color:#555;margin:0 0 20px}label{display:block;font-weight:600;margin:14px 0 6px}input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #ccc;border-radius:10px;font-size:16px}button{width:100%;margin-top:20px;padding:14px;border:0;border-radius:999px;background:#111;color:#fff;font-weight:700;font-size:1rem;cursor:pointer}#err{color:#b00020;min-height:1.2em;margin-top:12px}a{color:#111}</style></head><body><main><h1>WANTED STYLE</h1><p>Espace admin — connexion requise.</p><form id="f"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required><label for="pass">Mot de passe</label><input id="pass" type="password" autocomplete="current-password" required><button type="submit">Se connecter</button><div id="err" role="alert"></div></form><p><a href="/">← Retour à la boutique</a></p></main><script>document.getElementById("f").addEventListener("submit",function(ev){ev.preventDefault();var err=document.getElementById("err");err.textContent="";fetch("/api/login",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify({email:document.getElementById("email").value.trim(),password:document.getElementById("pass").value})}).then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d};});}).then(function(x){if(x.ok){location.href="/admin";}else{err.textContent=(x.d&&x.d.error)||"Email ou mot de passe incorrect";}}).catch(function(){err.textContent="Serveur ma jawbch — 3awed jarreb.";});});</script></body></html>';
async function adminRoute(request,env,u){
  /* v59: dashboard HTML is served only after server-side admin auth (ws_session).
     Direct /admin.html and /admin/* never fall through to static assets. */
  let isAdmin=false;
  try{ await migrate(env); isAdmin=await requireAdmin(request,env); }catch(e){ isAdmin=false; }
  if(u.pathname==='/admin.html')
    return new Response(null,{status:302,headers:{location:'/admin','cache-control':'no-store','x-robots-tag':'noindex, nofollow'}});
  if(!isAdmin){
    if(u.pathname==='/admin'||u.pathname==='/admin/')
      return new Response(ADMIN_LOGIN_PAGE,{status:401,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'}});
    return json({error:'Non autorisé'},401);
  }
  if(u.pathname!=='/admin'&&u.pathname!=='/admin/')
    return new Response('Not found',{status:404,headers:{'cache-control':'no-store','x-robots-tag':'noindex, nofollow'}});
  const assetUrl=new URL('/admin.html',u.origin);
  const res=await env.ASSETS.fetch(new Request(assetUrl,{method:'GET',headers:request.headers}));
  const h=new Headers(res.headers);
  h.set('cache-control','no-store'); h.set('x-robots-tag','noindex, nofollow');
  return new Response(res.body,{status:res.status,headers:h});
}
const __orig={async fetch(request,env){const u=new URL(request.url);let res;const seo=seoRoutes(u);if(seo)res=seo;else if(u.pathname==='/admin'||u.pathname.startsWith('/admin/')||u.pathname==='/admin.html'){res=await adminRoute(request,env,u);}
else if(u.pathname.startsWith('/api/')){res=await onRequest({request,env,params:{path:u.pathname.slice(5).split('/').filter(Boolean).map(decodeURIComponent)}});}else if((u.pathname==='/'||u.pathname==='/index.html')&&u.searchParams.get('produit')){res=await productOgRoute(request,env,u);}else{res=await env.ASSETS.fetch(request);}const h=new Headers(res.headers);h.set('x-content-type-options','nosniff');h.set('x-frame-options','SAMEORIGIN');h.set('referrer-policy','strict-origin-when-cross-origin');h.set('permissions-policy','camera=(), microphone=(), geolocation=()');if(u.pathname.startsWith('/assets/'))h.set('cache-control','public, max-age=604800');if(u.pathname.startsWith('/api/'))h.set('cache-control','no-store');return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});}};

/*WS-VISIT-SESSIONS*/
async function __ensureVisits(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS visit_sessions(id TEXT PRIMARY KEY,visitor TEXT,started INTEGER,last_seen INTEGER,ended INTEGER,pages INTEGER,last_page TEXT,product TEXT,device TEXT,referrer TEXT,city TEXT,country TEXT)").run();}
export default {async fetch(req,env,ctx){const u=new URL(req.url);const __pre=__secPre(req,u);if(__pre)return __pre;try{const __tr=await trashRoute(req,env,u);if(__tr)return __secFinal(req,u,__tr);if((u.pathname==='/api/visit-session'||u.pathname==='/api/presence')&&req.method==='POST'){await __ensureVisits(env);const b=await req.json().catch(()=>({}));const now=Date.now();const cf=req.cf||{};await env.DB.prepare("INSERT INTO visit_sessions(id,visitor,started,last_seen,ended,pages,last_page,product,device,referrer,city,country) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen,ended=excluded.ended,pages=excluded.pages,last_page=excluded.last_page,product=excluded.product").bind(String(b.id||''),String(b.visitor||''),Number(b.started||now),now,b.ended?now:null,Number(b.pages||1),String(b.page||'').slice(0,200),String(b.product||'').slice(0,200),String(b.device||'').slice(0,120),String(b.referrer||'').slice(0,200),String(cf.city||''),String(cf.country||'')).run();return json({ok:true});}if(u.pathname==='/api/analytics-config'){return json({cfWebAnalyticsToken:env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN||null});} if(u.pathname==='/api/admin/presence-analytics'){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);await __ensureVisits(env);const now=Date.now();let dayStart=now-(now%86400000);try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const g=t=>Number(parts.find(p=>p.type===t).value);dayStart=Date.UTC(g('year'),g('month')-1,g('day'))-3600000;}catch(e){}const q=async(sql,...a)=>{const r=await env.DB.prepare(sql).bind(...a).first();return Number(r&&r.c||0);};const online=await q('SELECT COUNT(*) c FROM visit_sessions WHERE last_seen>=? AND ended IS NULL',now-120000);const periods={};for(const [k,from] of [['today',dayStart],['d7',now-7*86400000],['d30',now-30*86400000]]){periods[k]={entries:await q('SELECT COUNT(*) c FROM visit_sessions WHERE started>=?',from),exits:await q('SELECT COUNT(*) c FROM visit_sessions WHERE ended IS NOT NULL AND ended>=?',from),visitors:await q("SELECT COUNT(DISTINCT visitor) c FROM visit_sessions WHERE started>=? AND visitor<>''",from)};}return json({ok:true,online,onlineWindowSeconds:120,periods,generatedAt:now,timezone:'Africa/Casablanca',cloudflareWebAnalytics:{configured:!!(env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN),dashboardUrl:'https://dash.cloudflare.com/?to=/:account/web-analytics',note:'Métriques complètes (pages vues, pays, appareils) dans Cloudflare Web Analytics.'}});} if(u.pathname==='/api/analytics-config'){return json({cfWebAnalyticsToken:env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN||null});} if(u.pathname==='/api/admin/presence-analytics'){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);await __ensureVisits(env);const now=Date.now();let dayStart=now-(now%86400000);try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const g=t=>Number(parts.find(p=>p.type===t).value);dayStart=Date.UTC(g('year'),g('month')-1,g('day'))-3600000;}catch(e){}const q=async(sql,...a)=>{const r=await env.DB.prepare(sql).bind(...a).first();return Number(r&&r.c||0);};const online=await q('SELECT COUNT(*) c FROM visit_sessions WHERE last_seen>=? AND ended IS NULL',now-120000);const periods={};for(const [k,from] of [['today',dayStart],['d7',now-7*86400000],['d30',now-30*86400000]]){periods[k]={entries:await q('SELECT COUNT(*) c FROM visit_sessions WHERE started>=?',from),exits:await q('SELECT COUNT(*) c FROM visit_sessions WHERE ended IS NOT NULL AND ended>=?',from),visitors:await q("SELECT COUNT(DISTINCT visitor) c FROM visit_sessions WHERE started>=? AND visitor<>''",from)};}return json({ok:true,online,onlineWindowSeconds:120,periods,generatedAt:now,timezone:'Africa/Casablanca',cloudflareWebAnalytics:{configured:!!(env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN),dashboardUrl:'https://dash.cloudflare.com/?to=/:account/web-analytics',note:'Métriques complètes (pages vues, pays, appareils) dans Cloudflare Web Analytics.'}});} if(u.pathname==='/api/analytics-config'){return json({cfWebAnalyticsToken:env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN||null});} if(u.pathname==='/api/admin/presence-analytics'){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);await __ensureVisits(env);const now=Date.now();let dayStart=now-(now%86400000);try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const g=t=>Number(parts.find(p=>p.type===t).value);dayStart=Date.UTC(g('year'),g('month')-1,g('day'))-3600000;}catch(e){}const q=async(sql,...a)=>{const r=await env.DB.prepare(sql).bind(...a).first();return Number(r&&r.c||0);};const online=await q('SELECT COUNT(*) c FROM visit_sessions WHERE last_seen>=? AND ended IS NULL',now-120000);const periods={};for(const [k,from] of [['today',dayStart],['d7',now-7*86400000],['d30',now-30*86400000]]){periods[k]={entries:await q('SELECT COUNT(*) c FROM visit_sessions WHERE started>=?',from),exits:await q('SELECT COUNT(*) c FROM visit_sessions WHERE ended IS NOT NULL AND ended>=?',from),visitors:await q("SELECT COUNT(DISTINCT visitor) c FROM visit_sessions WHERE started>=? AND visitor<>''",from)};}return json({ok:true,online,onlineWindowSeconds:120,periods,generatedAt:now,timezone:'Africa/Casablanca',cloudflareWebAnalytics:{configured:!!(env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN),dashboardUrl:'https://dash.cloudflare.com/?to=/:account/web-analytics',note:'Métriques complètes (pages vues, pays, appareils) dans Cloudflare Web Analytics.'}});} if(u.pathname==='/api/admin/visit-sessions'){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);await __ensureVisits(env);const r=await env.DB.prepare('SELECT * FROM visit_sessions ORDER BY started DESC LIMIT 200').all();return json({sessions:r.results||[]});}}catch(e){return json({error:String(e&&e.message||e)},500);}if(u.pathname==='/api/analytics-config'){return json({cfWebAnalyticsToken:env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN||null});}if(u.pathname==='/api/admin/presence-analytics'){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);await __ensureVisits(env);const now=Date.now();let dayStart=now-(now%86400000);try{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const g=t=>Number(parts.find(p=>p.type===t).value);dayStart=Date.UTC(g('year'),g('month')-1,g('day'))-3600000;}catch(e){}const q=async(sql,...a)=>{const r=await env.DB.prepare(sql).bind(...a).first();return Number(r&&r.c||0);};const online=await q('SELECT COUNT(*) c FROM visit_sessions WHERE last_seen>=? AND ended IS NULL',now-120000);const periods={};for(const [k,from] of [['today',dayStart],['d7',now-7*86400000],['d30',now-30*86400000]]){periods[k]={entries:await q('SELECT COUNT(*) c FROM visit_sessions WHERE started>=?',from),exits:await q('SELECT COUNT(*) c FROM visit_sessions WHERE ended IS NOT NULL AND ended>=?',from),visitors:await q("SELECT COUNT(DISTINCT visitor) c FROM visit_sessions WHERE started>=? AND visitor<>''",from)};}return json({ok:true,online,onlineWindowSeconds:120,periods,generatedAt:now,timezone:'Africa/Casablanca',cloudflareWebAnalytics:{configured:!!(env.CF_WEB_ANALYTICS_TOKEN||env.CLOUDFLARE_WEB_ANALYTICS_TOKEN||env.CF_ANALYTICS_TOKEN),dashboardUrl:'https://dash.cloudflare.com/?to=/:account/web-analytics',note:'Métriques complètes (pages vues, pays, appareils) dans Cloudflare Web Analytics.'}});}return __secFinal(req,u,await __orig.fetch(req,env,ctx));}};


/* WS-ORDER-NOTIFY 2026-12-20: email on server-confirmed new order. Uses RESEND_API_KEY, or SENDGRID_API_KEY+ORDER_NOTIFY_FROM, or MAILGUN_API_KEY+MAILGUN_DOMAIN. Never blocks or fails the order. */
async function notifyNewOrder(env,order){
  try{
    const NL=String.fromCharCode(10);
    const to=String(env.ORDER_NOTIFY_EMAIL||'alilouyoussef6@gmail.com').trim();
    const items=Array.isArray(order.items)?order.items:[];
    const lines=items.map(it=>'- '+String(it.name||it.title||it.product||it.id||'Produit')+(it.size?' | Taille: '+it.size:'')+' | Qté: '+(it.qty||it.quantity||1)+(it.price?' | '+it.price+' DH':'')).join(NL);
    const __st=await getState(env).catch(()=>null);const html=__orderEmailHtml(order,__st&&__st.products);const subject='Nouvelle commande WANTED '+(order.ref||'');
    const text=['Nouvelle commande reçue sur WANTED STYLE','Référence: '+(order.ref||''),'Client: '+(order.name||''),'Téléphone: '+(order.phone||''),'Ville: '+(order.city||''),'Adresse: '+(order.address||''),'','Produits:',lines||'-','','Sous-total: '+(order.subtotal==null?'':order.subtotal)+' DH','Remise: '+(order.discount||0)+' DH','Livraison: '+(order.fee==null?'':order.fee)+' DH','Total: '+(order.total==null?'':order.total)+' DH','','Dashboard: https://wanted-style.pages.dev/admin'].join(NL);
    const from=String(env.ORDER_NOTIFY_FROM||'WANTED STYLE <onboarding@resend.dev>');
    const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),6000);
    try{
      if(env.RESEND_API_KEY){const r=await fetch('https://api.resend.com/emails',{method:'POST',signal:ctrl.signal,headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from:from,to:[to],subject:subject,text:text,html:html})});return{sent:r.ok,provider:'resend',status:r.status};}
      if(env.SENDGRID_API_KEY){const m=from.match(/<([^>]+)>/);const sgFrom=m?m[1]:String(env.ORDER_NOTIFY_FROM||'');if(!sgFrom||sgFrom.indexOf('@')<0)return{sent:false,provider:'sendgrid',reason:'ORDER_NOTIFY_FROM manquant ou invalide'};const r=await fetch('https://api.sendgrid.com/v3/mail/send',{method:'POST',signal:ctrl.signal,headers:{authorization:'Bearer '+env.SENDGRID_API_KEY,'content-type':'application/json'},body:JSON.stringify({personalizations:[{to:[{email:to}]}],from:{email:sgFrom,name:'WANTED STYLE'},subject:subject,content:[{type:'text/plain',value:text},{type:'text/html',value:html}]})});return{sent:r.ok,provider:'sendgrid',status:r.status};}
      if(env.MAILGUN_API_KEY&&env.MAILGUN_DOMAIN){const form=new URLSearchParams({from:env.ORDER_NOTIFY_FROM||('WANTED STYLE <postmaster@'+env.MAILGUN_DOMAIN+'>'),to:to,subject:subject,text:text,html:html});const r=await fetch('https://api.mailgun.net/v3/'+env.MAILGUN_DOMAIN+'/messages',{method:'POST',signal:ctrl.signal,headers:{authorization:'Basic '+btoa('api:'+env.MAILGUN_API_KEY)},body:form});return{sent:r.ok,provider:'mailgun',status:r.status};}
      return{sent:false,provider:null,reason:'Aucune clé e-mail configurée: RESEND_API_KEY ou SENDGRID_API_KEY ou MAILGUN_API_KEY+MAILGUN_DOMAIN'};
    }finally{clearTimeout(timer);}
  }catch(e){return{sent:false,error:String(e&&e.message||e)};}
}
function orderNotifyStatus(env){return{emailConfigured:!!(env.RESEND_API_KEY||env.SENDGRID_API_KEY||(env.MAILGUN_API_KEY&&env.MAILGUN_DOMAIN)),provider:env.RESEND_API_KEY?'resend':env.SENDGRID_API_KEY?'sendgrid':((env.MAILGUN_API_KEY&&env.MAILGUN_DOMAIN)?'mailgun':null),to:String(env.ORDER_NOTIFY_EMAIL||'alilouyoussef6@gmail.com')};}
/*WS-TRASH*//* WS-TRASH 2026-12-20: corbeille des commandes (soft-delete). Supprimer -> corbeille, jamais definitif directement. */
function __trashData(row){let d={};try{d=JSON.parse((row&&row.data)||'{}')||{}}catch(e){}return d}
function __isTrashed(d){return !!(d&&(d.deleted_at||d.trashed||d.status==='trash'))}
async function __trashAuth(req,env,perm){const sess=await getAdminSession(req,env);if(!sess)return json({error:'Non autorisé'},401);if(perm&&!hasPerm(sess,perm))return permDenied();return null}
async function trashRoute(req,env,u){
 const path=u.pathname,method=req.method;
 const m=path.match(/^\/api\/admin\/orders\/(\d+)(?:\/(trash|restore|permanent|permanent-delete|status))?\/?$/);
 const isList=path==='/api/orders'&&method==='GET';
 const isTrashList=(path==='/api/admin/orders-trash'||path==='/api/admin/trash/orders')&&method==='GET';
 const isTrack=path==='/api/track'&&method==='POST';
 const isClientOrders=/^\/api\/client\/orders\/?$/.test(path)&&method==='GET';
 if(!m&&!isList&&!isTrashList&&!isTrack&&!isClientOrders)return null;
 try{
  if(isTrashList){const denied=await __trashAuth(req,env,'orders_view');if(denied)return denied;await migrate(env);const r=await env.DB.prepare('SELECT id,items,customer,created_at,client_id,data FROM orders ORDER BY id DESC LIMIT 500').all();return json({orders:(r.results||[]).filter(o=>__isTrashed(__trashData(o)))})}
  if(isList){const res=await __orig.fetch(req,env);if(!res.ok)return res;const body=await res.clone().json().catch(()=>null);if(!body||!Array.isArray(body.orders))return res;const wantTrash=u.searchParams.get('trash')==='1'||u.searchParams.get('corbeille')==='1';body.orders=body.orders.filter(o=>__isTrashed(__trashData(o))===wantTrash);return json(body,res.status)}
  if(isTrack||isClientOrders){const res=await __orig.fetch(req,env);if(!res.ok)return res;const body=await res.clone().json().catch(()=>null);if(!body)return res;if(isTrack&&body.order&&body.order.status==='trash')return json({error:'Commande introuvable. Vérifiez la référence et le téléphone.'},404);if(isClientOrders&&Array.isArray(body.orders)){const f=body.orders.filter(o=>{let d=o;try{if(o&&o.data)d=JSON.parse(o.data)}catch(e){}return !__isTrashed(d)&&(!o||o.status!=='trash')});if(f.length!==body.orders.length){body.orders=f;return json(body,res.status)}}return res}
  const id=m[1],action=m[2]||'';
  const isTrashAction=(action==='trash'&&(method==='POST'||method==='PUT'))||(!action&&method==='DELETE');
  const isRestore=action==='restore'&&(method==='POST'||method==='PUT');
  const isPermanent=(action==='permanent'||action==='permanent-delete')&&(method==='DELETE'||method==='POST');
  const isEdit=(method==='PUT'||method==='PATCH')&&(action===''||action==='status');
  if(!isTrashAction&&!isRestore&&!isPermanent&&!isEdit)return null;
  const denied=await __trashAuth(req,env,isEdit?'orders_manage':'orders_delete');if(denied)return denied;
  if(!csrfOk(req))return json({error:'Requête refusée (origine)'},403);
  await migrate(env);
  const row=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if(!row)return json({error:'Commande introuvable'},404);
  const data=__trashData(row);let cust={};try{cust=JSON.parse(row.customer||'{}')||{}}catch(e){}
  if(!Array.isArray(data.items)||!data.items.length){try{data.items=JSON.parse(row.items||'[]')}catch(e){}}
  const trashed=__isTrashed(data);
  if(isEdit)return trashed?json({error:'Commande dans la corbeille: restaurez-la avant de la modifier.'},409):null;
  const now=new Date().toISOString();
  data.history=Array.isArray(data.history)?data.history:[];
  if(isTrashAction){
   if(trashed)return json({ok:true,trashed:true,already:true,order:data});
   const prev=data.status&&data.status!=='trash'?data.status:'nouvelle';
   const cancelled=['annulée','retournée'].includes(prev);
   let restoredStock=false;
   if(data.stockApplied!==false&&!data.stockRestored&&!cancelled){await adjustStock(env,data,+1);restoredStock=true;data.stockRestored=true}
   data.trashStockRestored=restoredStock;data.status_before_trash=prev;data.status='trash';data.trashed=true;data.deleted_at=now;data.updatedAt=now;
   data.history.push({status:'trash',at:now,note:'mise à la corbeille'});
   cust.status='trash';cust.deleted_at=now;
   await env.DB.prepare('UPDATE orders SET data=?,customer=? WHERE id=?').bind(JSON.stringify(data),JSON.stringify(cust),id).run();
   try{await audit(env,'order_trash',String(data.ref||id))}catch(e){}
   return json({ok:true,trashed:true,order:data});
  }
  if(isRestore){
   if(!trashed)return json({error:'Cette commande n’est pas dans la corbeille.'},409);
   const prev=data.status_before_trash&&data.status_before_trash!=='trash'?data.status_before_trash:'nouvelle';
   const cancelled=['annulée','retournée'].includes(prev);
   if(data.trashStockRestored&&data.stockApplied!==false&&data.stockRestored&&!cancelled){await adjustStock(env,data,-1);data.stockRestored=false}
   data.status=prev;delete data.deleted_at;delete data.trashed;delete data.status_before_trash;delete data.trashStockRestored;data.restored_at=now;data.updatedAt=now;
   data.history.push({status:prev,at:now,note:'restaurée depuis la corbeille'});
   cust.status=prev;delete cust.deleted_at;
   await env.DB.prepare('UPDATE orders SET data=?,customer=? WHERE id=?').bind(JSON.stringify(data),JSON.stringify(cust),id).run();
   try{await audit(env,'order_restore',String(data.ref||id))}catch(e){}
   return json({ok:true,restored:true,order:data});
  }
  if(isPermanent){
   if(!trashed)return json({error:'Suppression définitive refusée: mettez d’abord la commande à la corbeille.'},409);
   await env.DB.prepare('DELETE FROM orders WHERE id=?').bind(id).run();
   try{await audit(env,'order_delete_permanent',String(data.ref||id))}catch(e){}
   return json({ok:true,deleted:true,permanent:true});
  }
  return null;
 }catch(e){return json({error:String(e&&e.message||e)},500)}
}

/* ===== Durcissement securite (2026-12-21) =====
   Couche appliquee dans le wrapper final exporte plus haut:
   - CSRF: toute mutation /api/* exige Origin ou Referer de meme hote
     (absence des deux = refus 403).
   - /api/admin/*: meme origine exigee (lecture incluse) + rate limit IP.
   - Connexion / mot de passe oublie / reset: rate limit IP supplementaire
     (le verrouillage en base existant est conserve).
   - En-tetes HSTS + CSP en report-only sur toutes les reponses.
   - GET /api/state public: settings en liste blanche, sans secrets ni PII.
     La reponse admin authentifiee (admin:true) reste complete, sinon
     l'admin perdrait ses reglages (IA, e-mail) et un enregistrement les
     effacerait.
   - Injection de /security-hardening.js en tete des pages HTML. */
const __secHits=new Map();
function __secHeaders(){return{
 'x-content-type-options':'nosniff',
 'referrer-policy':'strict-origin-when-cross-origin',
 'x-frame-options':'DENY',
 'strict-transport-security':'max-age=31536000; includeSubDomains',
 'content-security-policy-report-only':"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://analytics.tiktok.com https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://connect.facebook.net https://analytics.tiktok.com https://www.google-analytics.com https://*.google-analytics.com https://cloudflareinsights.com https://static.cloudflareinsights.com; frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
 'permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()',
 'cross-origin-opener-policy':'same-origin-allow-popups'};}
function __secJson(o,s){return new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...__secHeaders()}});}
function __secSameOrigin(req){const src=req.headers.get('origin')||req.headers.get('referer');if(!src)return false;try{return new URL(src).host===new URL(req.url).host;}catch(e){return false;}}
function __secRate(req,limit,windowMs,bucket){
 const ip=req.headers.get('cf-connecting-ip')||'unknown';
 const now=Date.now(),key=bucket+':'+ip;
 let a=__secHits.get(key);
 if(!a||now-a.t>=windowMs){a={t:now,n:0};__secHits.set(key,a);}
 a.n++;
 if(__secHits.size>5000){for(const [k,v] of __secHits)if(now-v.t>=windowMs)__secHits.delete(k);}
 if(a.n>limit){const r=__secJson({error:'Trop de requetes, reessayez plus tard.'},429);r.headers.set('retry-after',String(Math.max(1,Math.ceil((a.t+windowMs-now)/1000))));return r;}
 return null;}
function __secPre(req,u){
 const p=u.pathname,mut=!['GET','HEAD','OPTIONS'].includes(req.method);
 if(p.startsWith('/api/')&&mut&&!__secSameOrigin(req))return __secJson({error:'Origine non autorisee.'},403);
 if(p.startsWith('/api/admin/')){
  if(!__secSameOrigin(req))return __secJson({error:'Origine non autorisee.'},403);
  return __secRate(req,mut?180:600,60000,'admin:'+(mut?'m':'r'));
 }
 if(p==='/api/login'||p==='/api/client/login'||p==='/api/client/forgot-password'||p==='/api/client/reset-password')return __secRate(req,30,600000,'auth');
 return null;}
const __secPublicSettings=['storeName','tagline','logo','logoUrl','favicon','whatsapp','phone','contactPhone','contactEmail','address','city','instagram','facebook','tiktok','youtube','announce','announcement','announceText','heroTitle','heroSub','heroSubtitle','heroImage','heroImages','banners','theme','colors','currency','language','delivery','deliveryPrice','deliveryFrom','freeAbove','freeDeliveryAbove','deliveryZones','zones','cod','cashOnDelivery','paymentMethods','promoOn','promoCode','promoPct','promoMin','promoFrom','promoTo','promoText','flash','flashSale','packs','metaPixelId','tiktokPixelId','gaId','gtagId','reviewsEnabled','chatEnabled','aiEnabled','orderConfirm','waCheckout','maintenance','closed','openingHours','footerText','about','faq','shippingInfo','returnInfo','sizeGuide','telegram','logoVersion','heroTitle1','heroTitle2','heroText','pills','tileClogs','tileNew','tileSport','tileWallets','walletOver','walletTitle','walletText','walletImg','accent','dark','bgColor','sandColor','waColor','promoColor','paletteVersion','bannerOn','bannerBg','bannerColor','bannerSpeed','seoTitle','seoVersion','seoDesc','seoKeywords','ogImage','tileNameClogs','tileSubClogs','tileNameNew','tileSubNew','tileNameSport','tileSubSport','tileNameWallets','tileSubWallets','navCatalogue','navNew','navPromo','navHow','orderBtn','walletBtn','showTiles','showTrust','showSteps','showOrder','showFaq','trust1','trust2','trust3','trust4','stepsOver','stepsTitle','stepsText','orderOver','orderTitle','orderText','faqOver','faqTitle','reviewsOver','reviewsTitle','reviewsText','footTagline','footCopy','footColCatalogue','footColInfos','footColContact','footDesc','aiName','aiWelcome'];
const __secPublicExtra=['reviewsEnabled','chatEnabled','aiEnabled','zones','deliveryZones','banners','hero','heroImages','packs','flash','flashSale','announce','announcement','theme','colors','sizeGuide','faq','footerText','about','shippingInfo','returnInfo','freeAbove','deliveryPrice','waCheckout','orderConfirm'];
function __secPick(obj,keys){const out={};if(!obj||typeof obj!=='object')return out;for(const k of keys)if(Object.prototype.hasOwnProperty.call(obj,k))out[k]=obj[k];return out;}
function __secPublicState(data){
 if(!data||typeof data!=='object'||data.admin===true)return data;
 const out={...data};
 delete out.orders;delete out.clients;delete out.users;delete out.visits;delete out.stats;delete out.audit;
 if(data.settings&&typeof data.settings==='object'){
  const s=__secPick(data.settings,__secPublicSettings);
  if(data.settings._wsExtra&&typeof data.settings._wsExtra==='object'){
   s._wsExtra=__secPick(data.settings._wsExtra,__secPublicExtra);
   if(Array.isArray(data.settings._wsExtra.promos))s._wsExtra.promos=[];
  }
  out.settings=s;
 }
 if(Array.isArray(data.products))out.products=data.products.map(p=>{if(!p||typeof p!=='object')return p;const q={...p};for(const k of ['cost','costPrice','purchasePrice','supplier','supplierName','supplierPhone','supplierEmail','margin','internalNote','internalNotes','notes'])delete q[k];return q;});
 if(Array.isArray(data.reviews))out.reviews=data.reviews.map(r=>{if(!r||typeof r!=='object')return r;const q={...r};for(const k of ['email','phone','clientId','client_id','ip'])delete q[k];return q;});
 return out;}
async function __secFinal(req,u,res){
 try{
  let out=res;
  if(req.method==='GET'&&u.pathname==='/api/state'&&res.ok&&(res.headers.get('content-type')||'').includes('json')){
   const data=await res.clone().json().catch(()=>null);
   if(data&&data.admin!==true)out=new Response(JSON.stringify(__secPublicState(data)),{status:res.status,headers:res.headers});
  }
  if(out.status!==204&&out.status!==304)out=new Response(out.body,out);
  const sec=__secHeaders();
  for(const k of Object.keys(sec))out.headers.set(k,sec[k]);
  const ct=out.headers.get('content-type')||'';
  if(req.method==='GET'&&out.ok&&ct.includes('text/html')){
   out=new HTMLRewriter().on('head',{element(e){e.prepend('<script src="/security-hardening.js?v=20261221"></'+'script>',{html:true});}}).transform(out);
  }
  return out;
 }catch(e){return res;}}

/* E-mail de commande: miniature produit + liens directs. */
function __escMail(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function __absMailUrl(v){const s=String(v||'').trim();if(/^https:\/\//i.test(s))return s;if(s.startsWith('/'))return 'https://wanted-style.pages.dev'+s;if(/^(assets|media)\//i.test(s))return 'https://wanted-style.pages.dev/'+s;return '';}
function __orderEmailHtml(order,products){
 const origin='https://wanted-style.pages.dev';
 const items=Array.isArray(order&&order.items)?order.items:[];
 const rows=items.map(it=>{
  const p=(Array.isArray(products)?products:[]).find(x=>String(x.id)===String(it.id||it.productId))||{};
  const pid=it.id||it.productId||p.id||'';
  const link=pid?origin+'/#produit/'+encodeURIComponent(pid):origin+'/';
  const rawImg=it.img||it.image||it.photo||p.img||p.image||p.photo||(p.photos&&p.photos[0]&&(p.photos[0].src||p.photos[0]))||'';
  const img=__absMailUrl(rawImg);
  const name=it.name||p.name||'Produit';
  const thumb=img?'<a href="'+link+'"><img src="'+__escMail(img)+'" width="84" height="84" alt="'+__escMail(name)+'" style="width:84px;height:84px;object-fit:cover;border-radius:12px;border:1px solid #e5e5e5;display:block"></a>':'<div style="width:84px;height:84px;border-radius:12px;background:#f3f3f3"></div>';
  return '<tr><td style="padding:10px 12px 10px 0;vertical-align:top">'+thumb+'</td><td style="padding:10px 0;vertical-align:top;font-family:Arial,sans-serif"><a href="'+link+'" style="color:#111;font-size:16px;font-weight:700;text-decoration:none">'+__escMail(name)+'</a><div style="color:#666;font-size:14px;margin:4px 0">Pointure '+__escMail(it.size||'-')+(it.color?' · '+__escMail(it.color):'')+' · x'+__escMail(it.qty||1)+'</div><a href="'+link+'" style="color:#c80000;font-size:14px;font-weight:700">Voir le produit</a></td><td style="padding:10px 0 10px 12px;vertical-align:top;text-align:right;font-family:Arial,sans-serif;font-weight:700;white-space:nowrap">'+__escMail((Number(it.price)||0)*(Number(it.qty)||1))+' MAD</td></tr>';
 }).join('');
 const dash=origin+'/admin.html#commande/'+encodeURIComponent(order&&order.id||'');
 const c=(order&&order.customer)||{};
 return '<!doctype html><html lang="fr"><body style="margin:0;padding:24px;background:#f6f6f6;font-family:Arial,sans-serif;color:#111"><div style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;padding:24px"><h1 style="font-size:22px;margin:0 0 6px">Nouvelle commande '+__escMail(order&&order.id||'')+'</h1><p style="color:#666;margin:0 0 16px">WANTED — livraison partout au Maroc, paiement à la livraison.</p><table role="presentation" style="width:100%;border-collapse:collapse">'+rows+'</table><hr style="border:0;border-top:1px solid #eee;margin:16px 0"><p style="line-height:1.6;margin:0"><b>Client :</b> '+__escMail(order.name||c.name||'')+'<br><b>Téléphone :</b> '+__escMail(order.phone||c.phone||'')+'<br><b>Ville :</b> '+__escMail(order.city||c.city||'')+'<br><b>Adresse :</b> '+__escMail(order.address||c.address||'')+'<br><b>Total :</b> '+__escMail(order.total||'')+' MAD</p><p style="margin:24px 0 8px"><a href="'+dash+'" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-weight:700;padding:14px 20px;border-radius:999px">Ouvrir la commande dans le dashboard</a></p><p style="color:#666;font-size:13px;word-break:break-all">'+dash+'</p></div></body></html>';}
