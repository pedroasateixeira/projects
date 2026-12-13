/* Conta, cadastro e sincronização (Firebase Authentication + Firestore).
   É opcional: sem conta o app funciona igual, só neste aparelho.
   O Firebase só é baixado quando a pessoa entra (ou já estava logada).

   Formas de entrar (ligadas em js/firebase-config.js, GB_AUTH): Google, Apple e e-mail com senha.

   Dados na nuvem (regras em firebase/firestore.rules):
   - users/{uid} = { favs, avatar, turmas, maior, updatedAt }   favoritas, foto de perfil, turmas
     (turmas e maior, a idade declarada, são cuidados por js/turmas.js)
     (avatar é o id de um dos Rostos da Galeria, js/avatar.js, ou "letra" para a inicial)
   - leads/{uid} = { email, name, provider, marketingOptIn, ... } cadastro, com o consentimento
     de marketing registrado (data e versão do texto aceito), como pede a LGPD.
   Só a própria pessoa lê e grava os documentos dela. A exportação para o marketing
   é feita pelo painel do Firebase ou por uma função no servidor, nunca pelo app.

   Precisa de js/firebase-config.js e js/storage.js. */
const GBCloud=(()=>{
  const SDK="https://www.gstatic.com/firebasejs/10.14.1/";
  const ACCOUNT="gb-account";          // último login, para mostrar a tela antes de a rede responder
  const TERMS_VERSION="2026-12";       // versão dos Termos e da Política aceitos ao criar a conta
  const MKT_TEXT_VERSION="mkt-2026-12";// versão do texto do consentimento de marketing
  const AUTH=Object.assign({google:true,apple:false,email:true},typeof GB_AUTH==="object"?GB_AUTH:{});
  const AVATAR="gb-avatar";            // foto de perfil escolhida (js/avatar.js)
  let fb=null, user=null, known=false, unsub=null, applying=false, timer=null, avTimer=null, G=null, lead=null;
  const subs=new Set();

  const ERR={
    "auth/popup-closed-by-user":"Login cancelado.",
    "auth/cancelled-popup-request":"Login cancelado.",
    "auth/user-cancelled":"Login cancelado.",
    "auth/popup-blocked":"O navegador bloqueou a janela de login. Libere pop-ups para este site e tente de novo.",
    "auth/unauthorized-domain":"Este endereço ainda não está autorizado para login. Tente de novo mais tarde.",
    "auth/operation-not-allowed":"Esta forma de entrar ainda não está disponível. Use outra opção.",
    "auth/network-request-failed":"Sem conexão. Tente de novo quando estiver online.",
    "auth/invalid-email":"Confira o e-mail: parece que falta alguma coisa.",
    "auth/missing-email":"Digite seu e-mail.",
    "auth/missing-password":"Digite sua senha.",
    "auth/invalid-credential":"E-mail ou senha não conferem. Confira e tente de novo, ou toque em “Esqueci minha senha”.",
    "auth/wrong-password":"E-mail ou senha não conferem. Confira e tente de novo, ou toque em “Esqueci minha senha”.",
    "auth/user-not-found":"E-mail ou senha não conferem. Confira e tente de novo, ou toque em “Esqueci minha senha”.",
    "auth/email-already-in-use":"Este e-mail já tem conta. Toque em “Entrar” e use sua senha.",
    "auth/account-exists-with-different-credential":"Este e-mail já tem conta com outra forma de entrar. Use a forma que você usou da primeira vez.",
    "auth/weak-password":"Use uma senha com pelo menos 8 caracteres.",
    "auth/too-many-requests":"Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
    "auth/user-disabled":"Esta conta foi desativada. Fale com o suporte.",
    "auth/requires-recent-login":"Por segurança, entre de novo para concluir.",
    "auth/user-mismatch":"Use a mesma conta com que você entrou.",
    network:"Sem conexão. Tente de novo quando estiver online.",
    "permission-denied":"Não foi possível salvar na sua conta agora. Suas favoritas continuam neste aparelho.",
    "not-found":"Não foi possível acessar sua conta agora. Suas favoritas continuam neste aparelho.",
    unavailable:"Sem conexão com o servidor. Suas favoritas continuam salvas neste aparelho."
  };
  const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  const providerOf=u=>{ const p=(u.providerData[0]&&u.providerData[0].providerId)||"password"; return p==="google.com"?"google":p==="apple.com"?"apple":"email"; };
  const state=()=>user
    ? {signedIn:true,known:true,name:user.displayName||"",email:user.email||"",provider:providerOf(user),verified:!!user.emailVerified,marketing:!!(lead&&lead.marketingOptIn),marketingAsked:!!(lead&&lead.marketingAsked)}
    : {signedIn:false,known};   // known: o Firebase já respondeu se há alguém logado
  const emit=extra=>subs.forEach(f=>f(Object.assign(state(),extra||{})));
  const fail=e=>({ok:false,code:e&&e.code||(e instanceof TypeError?"network":"unknown")});

  async function load(){
    if(fb) return fb;
    const [A,Au,F]=await Promise.all([import(SDK+"firebase-app.js"),import(SDK+"firebase-auth.js"),import(SDK+"firebase-firestore.js")]);
    const app=A.initializeApp(GB_FIREBASE);
    let appCheck=null, AC=null;
    // App Check: prova para o Firebase que o pedido vem do app de verdade (antes de abrir o banco)
    if(typeof GB_SERVER!=="undefined"&&GB_SERVER.appCheckKey){
      try{ AC=await import(SDK+"firebase-app-check.js"); appCheck=AC.initializeAppCheck(app,{provider:new AC.ReCaptchaEnterpriseProvider(GB_SERVER.appCheckKey),isTokenAutoRefreshEnabled:true}); }
      catch(e){ console.warn("App Check indisponível:",e); }
    }
    fb={app,Au,F,AC,appCheck,auth:Au.getAuth(app),db:F.getFirestore(app)};
    try{ fb.auth.languageCode="pt-BR"; }catch(e){}            // e-mails do Firebase em português
    Au.onAuthStateChanged(fb.auth,async u=>{
      user=u; known=true;
      if(u){
        GBStore.set(ACCOUNT,{name:u.displayName||"",email:u.email||""});
        emit({syncing:true});
        await Promise.all([startSync(),saveLead(u)]);
        emit({synced:true});
      } else { lead=null; GBStore.set(ACCOUNT,null); stopSync(); emit(); }
    });
    return fb;
  }

  /* ---------- favoritas ---------- */
  const ref=()=>fb.F.doc(fb.db,"users",user.uid);
  const apply=ids=>{ applying=true; try{ G.favs.set(ids); }finally{ applying=false; } };

  /* Primeira vez neste aparelho: junta as favoritas locais com as da nuvem.
     Depois disso, cada mudança sobe e as mudanças de outros aparelhos chegam sozinhas. */
  async function startSync(){
    stopSync();
    try{
      const snap=await fb.F.getDoc(ref());
      const remote=snap.exists()?(snap.data().favs||[]):[];
      const merged=[...new Set([...remote,...G.favs.list()])].filter(id=>G.W[id]);
      if(!sameSet(merged,G.favs.list())) apply(merged);
      if(!sameSet(merged,remote)) await write(merged);
      await startAvatar(snap.exists()?snap.data().avatar:null);
      unsub=fb.F.onSnapshot(ref(),s=>{
        if(s.metadata.hasPendingWrites||!s.exists()) return;
        const r=(s.data().favs||[]).filter(id=>G.W[id]);
        if(!sameSet(r,G.favs.list())) apply(r);
        const av=AV(), ra=s.data().avatar;
        if(av&&ra&&av.valid(ra)&&ra!==av.chosen()) applyAvatar(ra);
      },e=>emit({error:e.code||"sync"}));
    }catch(e){ emit({error:e.code||"sync"}); }
  }
  function stopSync(){ if(unsub){ unsub(); unsub=null; } clearTimeout(timer); clearTimeout(avTimer); }
  const write=ids=>fb.F.setDoc(ref(),{favs:ids.slice(0,500),updatedAt:fb.F.serverTimestamp()},{merge:true});

  function onLocalFavs(list){
    if(!user||applying) return;
    clearTimeout(timer);
    timer=setTimeout(()=>write(list).catch(e=>emit({error:e.code||"sync"})),400);
  }

  /* ---------- foto de perfil ---------- */
  const AV=()=>typeof GBAvatar!=="undefined"?GBAvatar:null;
  let applyingAv=false;
  const applyAvatar=id=>{ applyingAv=true; try{ GBStore.set(AVATAR,id); }finally{ applyingAv=false; } };
  const writeAvatar=id=>fb.F.setDoc(ref(),{avatar:id,updatedAt:fb.F.serverTimestamp()},{merge:true});
  /* A foto da conta vale em todos os aparelhos. Conta sem foto ainda: leva a escolhida
     neste aparelho (por exemplo, antes de criar a conta). Sem nenhuma, fica a inicial. */
  async function startAvatar(remote){
    const av=AV(); if(!av) return;
    if(remote&&av.valid(remote)){ if(remote!==av.chosen()) applyAvatar(remote); return; }
    const local=av.chosen();
    if(av.valid(local)) await writeAvatar(local);
  }
  function onLocalAvatar(id){
    if(!user||applyingAv||!id) return;
    clearTimeout(avTimer);
    avTimer=setTimeout(()=>writeAvatar(id).catch(e=>emit({error:e.code||"sync"})),500);
  }

  /* ---------- cadastro (lead) ---------- */
  const leadRef=u=>fb.F.doc(fb.db,"leads",u.uid);
  const platform=()=>matchMedia("(display-mode: standalone)").matches?"app":"web";
  let leadQ=Promise.resolve();
  const saveLead=(u,extra)=>(leadQ=leadQ.then(()=>saveLeadNow(u,extra)));   // uma gravação por vez
  async function saveLeadNow(u,extra){
    try{
      const F=fb.F, r=leadRef(u), snap=await F.getDoc(r);
      const base={email:u.email||"",name:(u.displayName||"").slice(0,100),provider:providerOf(u),emailVerified:!!u.emailVerified,
        locale:(navigator.language||"").slice(0,20),platform:platform(),lastLoginAt:F.serverTimestamp()};
      if(!snap.exists()){
        const first={...base,createdAt:F.serverTimestamp(),termsVersion:TERMS_VERSION,source:(GBStore.get("gb-source",null)||"app").slice(0,40),
          marketingOptIn:false,marketingAsked:false,marketingOptInAt:null,marketingTextVersion:null,...(extra||{})};
        await F.setDoc(r,first); lead={marketingOptIn:!!first.marketingOptIn,marketingAsked:!!first.marketingAsked};
      } else {
        await F.setDoc(r,{...base,...(extra||{})},{merge:true});
        const d=snap.data(); lead={marketingOptIn:!!d.marketingOptIn,marketingAsked:!!d.marketingAsked,...(extra||{})};
      }
    }catch(e){ lead=lead||{marketingOptIn:false,marketingAsked:true}; console.warn("Cadastro não salvo:",e.code||e); }
  }

  /* ---------- entrar ---------- */
  function providerFor(name){
    if(name==="apple"){ const p=new fb.Au.OAuthProvider("apple.com"); p.addScope("email"); p.addScope("name"); p.setCustomParameters({locale:"pt_BR"}); return p; }
    const p=new fb.Au.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"}); return p;
  }

  /* ---------- aviso diário pelo servidor (Firebase Cloud Messaging) ---------- */
  async function messaging(){
    const f=await load(); const M=await import(SDK+"firebase-messaging.js");
    if(!(await M.isSupported())) return null;
    f.M=M; f.msg=f.msg||M.getMessaging(f.app); return f;
  }

  return {
    state,
    providers:()=>AUTH,
    /* Token deste aparelho para receber avisos; null se o navegador não aceita. */
    async pushToken(reg,vapidKey){ const f=await messaging(); return f?f.M.getToken(f.msg,{vapidKey,serviceWorkerRegistration:reg}):null; },
    async deletePushToken(){ const f=await messaging(); if(f) await f.M.deleteToken(f.msg); },
    /* Credenciais para chamar as funções do servidor. */
    async idToken(){ return fb&&fb.auth.currentUser?fb.auth.currentUser.getIdToken():null; },
    async appCheckToken(){ if(!fb||!fb.appCheck) return null; try{ return (await fb.AC.getToken(fb.appCheck,false)).token; }catch(e){ return null; } },
    errorText:code=>ERR[code]||"Não foi possível concluir agora. Tente de novo em instantes.",
    cached:()=>GBStore.get(ACCOUNT,null),
    /* Acesso ao banco para js/turmas.js: só com alguém logado. */
    async fire(){ const f=await load(); return user?{F:f.F,db:f.db,uid:user.uid,user}:null; },
    subscribe(f){ subs.add(f); return ()=>subs.delete(f); },

    /* Chamado uma vez, depois que o app (js/app.js) está pronto. */
    init(galeria){
      G=galeria; GBStore.on("gb-favs",onLocalFavs); GBStore.on(AVATAR,onLocalAvatar);
      if(this.cached()) load().catch(()=>emit({error:"network"}));   // restaura a sessão
    },
    async signIn(name){
      try{ const f=await load(); await f.Au.signInWithPopup(f.auth,providerFor(name)); return {ok:true}; }
      catch(e){ return fail(e); }
    },
    async emailSignIn(email,password){
      try{ const f=await load(); await f.Au.signInWithEmailAndPassword(f.auth,email.trim(),password); return {ok:true}; }
      catch(e){ return fail(e); }
    },
    async emailSignUp(name,email,password){
      try{
        const f=await load();
        const c=await f.Au.createUserWithEmailAndPassword(f.auth,email.trim(),password);
        if(name&&name.trim()) await f.Au.updateProfile(c.user,{displayName:name.trim().slice(0,60)});
        try{ await f.Au.sendEmailVerification(c.user); }catch(e){}
        user=c.user; emit(); saveLead(c.user);   // atualiza o nome no cadastro
        return {ok:true,verifySent:true};
      }catch(e){ return fail(e); }
    },
    async resetPassword(email){
      try{ const f=await load(); await f.Au.sendPasswordResetEmail(f.auth,email.trim()); return {ok:true}; }
      catch(e){ return e.code==="auth/user-not-found"?{ok:true}:fail(e); }   // não revela se o e-mail tem conta
    },
    async resendVerification(){
      try{ const f=await load(); await f.Au.sendEmailVerification(f.auth.currentUser); return {ok:true}; }catch(e){ return fail(e); }
    },

    /* Consentimento de marketing: guarda a escolha, a data e a versão do texto. */
    async setMarketing(on){
      if(!user) return {ok:false,code:"no-user"};
      try{
        const F=fb.F;
        await F.setDoc(leadRef(user),{marketingOptIn:!!on,marketingAsked:true,marketingOptInAt:on?F.serverTimestamp():null,
          marketingTextVersion:on?MKT_TEXT_VERSION:null,marketingUpdatedAt:F.serverTimestamp()},{merge:true});
        lead={...(lead||{}),marketingOptIn:!!on,marketingAsked:true}; emit(); return {ok:true};
      }catch(e){ return fail(e); }
    },

    /* Sair: a conta continua com as favoritas; este aparelho fica limpo. */
    async signOut(){
      const f=await load(); stopSync(); await f.Au.signOut(f.auth);
      applying=true; try{ G.favs.set([]); }finally{ applying=false; }
      applyAvatar(null);
    },

    /* Excluir conta (pedido da LGPD e das lojas de apps): apaga os documentos e o login.
       O Firebase exige login recente; se faltar, pede para entrar de novo antes. */
    async deleteAccount({password}={}){
      try{
        const f=await load(), u=f.auth.currentUser; if(!u) return {ok:false,code:"no-user"};
        const age=Date.now()-new Date(u.metadata.lastSignInTime).getTime();
        if(age>4*60*1000){
          const prov=providerOf(u);
          if(prov==="email"){ if(!password) return {ok:false,code:"auth/missing-password"}; await f.Au.reauthenticateWithCredential(u,f.Au.EmailAuthProvider.credential(u.email,password)); }
          else await f.Au.reauthenticateWithPopup(u,providerFor(prov));
        }
        stopSync();
        // turmas: apaga as mensagens, os votos e a participação (e as turmas que a pessoa criou)
        if(typeof GBTurmas!=="undefined") await GBTurmas.limparConta().catch(e=>console.warn("Turmas não limpas:",e.code||e));
        await Promise.allSettled([f.F.deleteDoc(fb.F.doc(fb.db,"users",u.uid)),f.F.deleteDoc(leadRef(u))]);
        await f.Au.deleteUser(u);
        applying=true; try{ G.favs.set([]); }finally{ applying=false; }
        applyAvatar(null);
        GBStore.set(ACCOUNT,null);
        return {ok:true};
      }catch(e){ return fail(e); }
    }
  };
})();
