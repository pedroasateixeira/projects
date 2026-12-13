/* Firebase falso para os testes: imita login, Firestore e exclusão usando o localStorage do navegador. */
const mods={
'firebase-app.js':`export const initializeApp=()=>({});`,
'firebase-auth.js':`const F=globalThis.__fake=globalThis.__fake||{};
let cb=null; const cur=()=>{const u=localStorage.getItem('fake-user');return u?mk(JSON.parse(u)):null};
const mk=u=>Object.assign(u,{getIdToken:async()=>'id-falso-'+u.uid,providerData:[{providerId:u.pid||'google.com'}],metadata:{lastSignInTime:new Date(u.t||Date.now()).toUTCString()}});
const auth={currentUser:null,languageCode:null};
const set=u=>{ if(u) localStorage.setItem('fake-user',JSON.stringify({uid:u.uid,displayName:u.displayName,email:u.email,emailVerified:u.emailVerified,pid:u.pid,t:u.t})); else localStorage.removeItem('fake-user'); auth.currentUser=u; cb&&cb(u); };
export const getAuth=()=>auth;
export class GoogleAuthProvider{ setCustomParameters(){} }
export class OAuthProvider{ constructor(id){this.id=id} addScope(){} setCustomParameters(){} }
export const EmailAuthProvider={credential:(e,p)=>({e,p})};
export const onAuthStateChanged=(a,f)=>{cb=f;setTimeout(()=>{auth.currentUser=cur();f(auth.currentUser)},20);return ()=>{}};
export const signInWithPopup=async(a,p)=>{ if(F.fail){const e=new Error('x');e.code=F.fail;throw e} const u=mk({uid:'u1',displayName:'Pedro Teste',email:'p@x.com',emailVerified:true,pid:p&&p.id||'google.com'});set(u);return {user:u}};
export const signInWithEmailAndPassword=async(a,e,p)=>{ if(p!=='senha1234'){const er=new Error('x');er.code='auth/invalid-credential';throw er} const u=mk({uid:'u2',displayName:'Ana',email:e,emailVerified:false,pid:'password'});set(u);return {user:u}};
export const createUserWithEmailAndPassword=async(a,e,p)=>{ if(e==='existe@x.com'){const er=new Error('x');er.code='auth/email-already-in-use';throw er} const u=mk({uid:'u3',displayName:null,email:e,emailVerified:false,pid:'password'}); auth.currentUser=u; F.created=e; setTimeout(()=>set(u),5); return {user:u}};
export const updateProfile=async(u,d)=>{u.displayName=d.displayName};
export const sendEmailVerification=async()=>{F.verify=(F.verify||0)+1};
export const sendPasswordResetEmail=async(a,e)=>{F.reset=e};
export const reauthenticateWithCredential=async(u,c)=>{ if(c.p!=='senha1234'){const er=new Error('x');er.code='auth/invalid-credential';throw er} F.reauth='cred'};
export const reauthenticateWithPopup=async()=>{F.reauth='popup'};
export const deleteUser=async u=>{F.deleted=u.uid;set(null)};
export const signOut=async()=>{set(null)};`,
'firebase-firestore.js':`const F=globalThis.__fake=globalThis.__fake||{}; F.writes=F.writes||[];
/* Banco falso no localStorage: cada documento em 'fake-db:'+caminho.
   Suporta documentos, coleções, consultas simples (where ==, >, <, array-contains, in, orderBy, limit),
   escuta em tempo real, lote e os valores especiais (data do servidor, arrayUnion, deleteField). */
const key=p=>'fake-db:'+p; const load=p=>JSON.parse(localStorage.getItem(key(p))||'null');
const save=(p,d)=>localStorage.setItem(key(p),JSON.stringify(d));
const TS={__s:'ts'}, DEL={__s:'del'};
const ehRef=x=>x&&typeof x==='object'&&x.__ref;
const pathOf=x=>typeof x==='string'?x:x.path;
const listeners=new Set();
function notify(){ for(const l of [...listeners]) try{ l(); }catch(e){} }
addEventListener('storage',e=>{ if(!e.key||e.key.startsWith('fake-db:')) notify(); });   // outra aba (outra pessoa no teste) mudou o banco
function resolve(v,prev){
  if(v===TS) return Date.now();
  if(v&&v.__s==='union') return [...new Set([...(Array.isArray(prev)?prev:[]),...v.v])];
  if(v&&v.__s==='remove') return (Array.isArray(prev)?prev:[]).filter(x=>!v.v.includes(x));
  if(v&&typeof v==='object'&&!Array.isArray(v)&&!v.__s){ const o={}; for(const k in v){ const r=resolve(v[k],prev&&prev[k]); if(r!==DEL) o[k]=r; } return o; }
  return v;
}
function mergeDeep(prev,data){
  const out=Object.assign({},prev||{});
  for(const k in data){
    const v=data[k];
    if(v===DEL){ delete out[k]; continue; }
    if(v&&typeof v==='object'&&!Array.isArray(v)&&!v.__s&&out[k]&&typeof out[k]==='object'&&!Array.isArray(out[k])) out[k]=mergeDeep(out[k],v);
    else out[k]=resolve(v,out[k]);
  }
  return out;
}
function setPath(obj,dotted,v){
  const parts=dotted.split('.'); let o=obj;
  for(let i=0;i<parts.length-1;i++){ o[parts[i]]=o[parts[i]]&&typeof o[parts[i]]==='object'?o[parts[i]]:{}; o=o[parts[i]]; }
  const last=parts[parts.length-1];
  if(v===DEL) delete o[last]; else o[last]=resolve(v,o[last]);
}
const rid=()=>Math.random().toString(36).slice(2,12)+Math.random().toString(36).slice(2,12);
export const getFirestore=()=>({});
export const doc=(base,...p)=>{
  if(ehRef(base)&&base.col){ return p.length?base.path+'/'+p.join('/'):base.path+'/'+rid(); }
  return p.join('/');
};
export const collection=(base,...p)=>({__ref:true,col:true,path:(ehRef(base)?base.path+'/':typeof base==='string'?base+'/':'')+p.join('/')});
export const serverTimestamp=()=>TS;
export const deleteField=()=>DEL;
export const arrayUnion=(...v)=>({__s:'union',v});
export const arrayRemove=(...v)=>({__s:'remove',v});
export const where=(f,op,v)=>({t:'where',f,op,v});
export const orderBy=(f,dir='asc')=>({t:'order',f,dir});
export const limit=n=>({t:'limit',n});
export const query=(c,...cons)=>({__ref:true,q:true,path:c.path,cons});
const snapDoc=(p,d)=>({id:p.split('/').pop(),ref:p,exists:()=>!!d,data:()=>d,metadata:{hasPendingWrites:false}});
function runQuery(q){
  const pre=key(q.path)+'/', n=q.path.split('/').length+1, out=[];
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(!k.startsWith(pre)) continue; const p=k.slice(8); if(p.split('/').length!==n) continue; out.push(snapDoc(p,load(p))); }
  let r=out;
  for(const c of q.cons||[]){
    if(c.t==='where'){ const w=c.v instanceof Date?c.v.getTime():c.v;   // datas viram milissegundos, como o banco guarda aqui
      r=r.filter(s=>{ const v=s.data()[c.f]; return c.op==='=='?v===w:c.op==='array-contains'?Array.isArray(v)&&v.includes(w):c.op==='in'?w.includes(v)
        :c.op==='>'?v>w:c.op==='>='?v>=w:c.op==='<'?v<w:c.op==='<='?v<=w:true; }); }
    if(c.t==='order') r=r.slice().sort((a,b)=>{ const x=a.data()[c.f], y=b.data()[c.f]; return (x>y?1:x<y?-1:0)*(c.dir==='desc'?-1:1); });
    if(c.t==='limit') r=r.slice(0,c.n);
  }
  return {docs:r,empty:!r.length,size:r.length,forEach:f=>r.forEach(f),docChanges:()=>[],metadata:{hasPendingWrites:false}};
}
export const getDoc=async p=>{ const d=load(pathOf(p)); return snapDoc(pathOf(p),d); };
export const getDocs=async q=>runQuery(q.q?q:{path:q.path,cons:[]});
function negar(p){ if(F.denyLeads&&p.startsWith('leads/')){const e=new Error('x');e.code='permission-denied';throw e} if(F.negar&&F.negar.some(x=>p.startsWith(x))){const e=new Error('x');e.code='permission-denied';throw e} }
function setNow(p,data,o){ negar(p); const prev=(o&&o.merge&&load(p))||{}; save(p,o&&o.merge?mergeDeep(prev,data):resolve(data,{})); F.writes.push(p); }
function updNow(p,data){ negar(p); const prev=load(p); if(!prev){const e=new Error('x');e.code='not-found';throw e} for(const k in data) setPath(prev,k,data[k]); save(p,prev); F.writes.push(p); }
function delNow(p){ negar(p); localStorage.removeItem(key(p)); (F.dels=F.dels||[]).push(p); }
export const setDoc=async(p,data,o)=>{ setNow(pathOf(p),data,o); notify(); };
export const updateDoc=async(p,data)=>{ updNow(pathOf(p),data); notify(); };
export const addDoc=async(c,data)=>{ const p=c.path+'/'+rid(); setNow(p,data); notify(); return {id:p.split('/').pop(),path:p}; };
export const deleteDoc=async p=>{ delNow(pathOf(p)); notify(); };
export const writeBatch=()=>{ const ops=[]; return {
  set(p,d,o){ ops.push(()=>setNow(pathOf(p),d,o)); return this; },
  update(p,d){ ops.push(()=>updNow(pathOf(p),d)); return this; },
  delete(p){ ops.push(()=>delNow(pathOf(p))); return this; },
  async commit(){ ops.forEach(f=>f()); notify(); } }; };
export const onSnapshot=(ref,cb,err)=>{
  if(ref&&ref.q||ref&&ref.col){ const q=ref.q?ref:{path:ref.path,cons:[]}; let last=null;
    const run=()=>{ const r=runQuery(q), sig=JSON.stringify(r.docs.map(d=>[d.id,d.data()])); if(sig===last) return; last=sig; cb(r); };
    listeners.add(run); setTimeout(run,10); return ()=>listeners.delete(run); }
  // documento: avisa na hora (se existir) e a cada mudança
  const p=pathOf(ref); let last=JSON.stringify(load(p));
  const run=()=>{ const d=load(p), sig=JSON.stringify(d); if(sig===last) return; last=sig; cb(snapDoc(p,d)); };
  const d0=load(p); setTimeout(()=>{ if(d0) cb(snapDoc(p,load(p))); },10);
  listeners.add(run); return ()=>listeners.delete(run);
};`
,
'firebase-messaging.js':`const F=globalThis.__fake=globalThis.__fake||{};
export const isSupported=async()=>true;
export const getMessaging=()=>({});
export const getToken=async(m,o)=>{ F.vapid=o.vapidKey; F.tokenReg=!!o.serviceWorkerRegistration; return "token-falso-do-aparelho-0123456789"; };
export const deleteToken=async()=>{ F.tokenApagado=true; return true; };`,
'firebase-app-check.js':`const F=globalThis.__fake=globalThis.__fake||{};
export class ReCaptchaEnterpriseProvider{ constructor(k){ F.appCheckKey=k; } }
export const initializeAppCheck=()=>({});
export const getToken=async()=>({token:"appcheck-falso"});`
};
module.exports=mods;
