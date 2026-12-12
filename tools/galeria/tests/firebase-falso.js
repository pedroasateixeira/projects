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
const key=p=>'fake-db:'+p; const load=p=>JSON.parse(localStorage.getItem(key(p))||'null');
export const getFirestore=()=>({});
export const doc=(db,...p)=>p.join('/');
export const serverTimestamp=()=>'TS';
export const getDoc=async p=>{const d=load(p);return {exists:()=>!!d,data:()=>d}};
export const setDoc=async(p,data,o)=>{ if(F.denyLeads&&p.startsWith('leads/')){const e=new Error('x');e.code='permission-denied';throw e} const prev=(o&&o.merge&&load(p))||{}; localStorage.setItem(key(p),JSON.stringify(Object.assign(prev,data))); F.writes.push(p);};
export const deleteDoc=async p=>{localStorage.removeItem(key(p));(F.dels=F.dels||[]).push(p)};
export const onSnapshot=(p,cb)=>{const d=load(p);d&&setTimeout(()=>cb({metadata:{hasPendingWrites:false},exists:()=>true,data:()=>d}),10);return ()=>{}};`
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
