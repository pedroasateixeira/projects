/* Conta e sincronização das favoritas (Firebase: login Google + Firestore).
   É opcional: sem login o app funciona igual, só neste aparelho.
   O Firebase só é baixado quando a pessoa entra (ou já estava logada).
   Dados guardados na nuvem: users/{uid} = { favs: [ids das obras], updatedAt }.
   Precisa de js/firebase-config.js e js/storage.js. */
const GBCloud=(()=>{
  const SDK="https://www.gstatic.com/firebasejs/10.14.1/";
  const ACCOUNT="gb-account";          // último login, para mostrar a tela antes de a rede responder
  let fb=null, user=null, known=false, unsub=null, applying=false, timer=null, G=null;
  const subs=new Set();

  const ERR={
    "auth/popup-closed-by-user":"Login cancelado.",
    "auth/cancelled-popup-request":"Login cancelado.",
    "auth/popup-blocked":"O navegador bloqueou a janela de login. Libere pop-ups para este site e tente de novo.",
    "auth/unauthorized-domain":"Falta autorizar este endereço no Firebase (Authentication → Configurações → Domínios autorizados).",
    "auth/operation-not-allowed":"O login com Google ainda não foi ativado no Firebase.",
    "auth/network-request-failed":"Sem conexão. Tente de novo quando estiver online.",
    network:"Sem conexão. Tente de novo quando estiver online.",
    "permission-denied":"O Firebase recusou salvar. Confira as regras do Firestore.",
    "not-found":"O banco de dados do Firebase ainda não foi criado (Firestore Database).",
    unavailable:"Sem conexão com o servidor. Suas favoritas continuam salvas neste aparelho."
  };
  const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  const state=()=>user
    ? {signedIn:true,known:true,name:user.displayName||"",email:user.email||"",photo:user.photoURL||""}
    : {signedIn:false,known};   // known: o Firebase já respondeu se há alguém logado
  const emit=extra=>subs.forEach(f=>f(Object.assign(state(),extra||{})));

  async function load(){
    if(fb) return fb;
    const [A,Au,F]=await Promise.all([import(SDK+"firebase-app.js"),import(SDK+"firebase-auth.js"),import(SDK+"firebase-firestore.js")]);
    const app=A.initializeApp(GB_FIREBASE);
    fb={Au,F,auth:Au.getAuth(app),db:F.getFirestore(app)};
    Au.onAuthStateChanged(fb.auth,async u=>{
      user=u; known=true;
      if(u){ GBStore.set(ACCOUNT,{name:u.displayName||"",email:u.email||"",photo:u.photoURL||""}); emit({syncing:true}); await startSync(); emit({synced:true}); }
      else { GBStore.set(ACCOUNT,null); stopSync(); emit(); }
    });
    return fb;
  }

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
      unsub=fb.F.onSnapshot(ref(),s=>{
        if(s.metadata.hasPendingWrites||!s.exists()) return;
        const r=(s.data().favs||[]).filter(id=>G.W[id]);
        if(!sameSet(r,G.favs.list())) apply(r);
      });
    }catch(e){ emit({error:e.code||"sync"}); }
  }
  function stopSync(){ if(unsub){ unsub(); unsub=null; } clearTimeout(timer); }
  const write=ids=>fb.F.setDoc(ref(),{favs:ids,updatedAt:fb.F.serverTimestamp()},{merge:true});

  function onLocalFavs(list){
    if(!user||applying) return;
    clearTimeout(timer);
    timer=setTimeout(()=>write(list).catch(e=>emit({error:e.code||"sync"})),400);
  }

  return {
    state,
    errorText:code=>ERR[code]||"Não foi possível concluir ("+code+").",
    cached:()=>GBStore.get(ACCOUNT,null),
    subscribe(f){ subs.add(f); return ()=>subs.delete(f); },

    /* Chamado uma vez, depois que o app (js/app.js) está pronto. */
    init(galeria){
      G=galeria; GBStore.on("gb-favs",onLocalFavs);
      if(this.cached()) load().catch(()=>emit({error:"network"}));   // restaura a sessão
    },
    async signIn(){
      try{
        const f=await load();
        await f.Au.signInWithPopup(f.auth,new f.Au.GoogleAuthProvider());
        return {ok:true};
      }catch(e){ return {ok:false,code:e.code||(e instanceof TypeError?"network":"unknown")}; }
    },
    async signOut(){ const f=await load(); await f.Au.signOut(f.auth); }
  };
})();
