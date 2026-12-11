/* Aviso diário com a obra do dia. Dois caminhos:
   1. Pelo servidor (Firebase Cloud Messaging), quando GB_SERVER está ativo: chega na
      hora escolhida, com o app fechado, no Android e no iPhone (app na Tela de Início).
   2. Sem servidor: o service worker (sw.js) mostra o aviso quando o Chrome executa a
      "sincronização periódica". Só com o app instalado, e o Chrome decide o minuto exato.
   Precisa de js/daily.js. */
const GBNotify=(()=>{
  const KEY="gb-notify", STATE="gb-state", TAG="gb-daily", PUSH="gb-push";
  const server=()=>typeof GB_SERVER!=="undefined"&&GB_SERVER.ativo&&GB_SERVER.vapidKey?GB_SERVER:null;
  const fuso=()=>{ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone||"America/Sao_Paulo"; }catch(e){ return "America/Sao_Paulo"; } };

  /* Chamada às funções do servidor, com as credenciais do app e da conta (se houver). */
  async function api(nome,corpo){
    const h={"content-type":"application/json"};
    if(typeof GBCloud!=="undefined"){
      const [ac,id]=await Promise.all([GBCloud.appCheckToken().catch(()=>null),GBCloud.idToken().catch(()=>null)]);
      if(ac) h["X-Firebase-AppCheck"]=ac;
      if(id) h.Authorization="Bearer "+id;
    }
    const r=await fetch(server().api+"/"+nome,{method:"POST",headers:h,body:JSON.stringify(corpo)});
    if(!r.ok) throw new Error(nome+": "+r.status);
    return r.json();
  }
  /* Liga (ou atualiza) o aviso pelo servidor. Devolve true se ficou ativo. */
  async function registerPush(reg,hour){
    if(!server()||typeof GBCloud==="undefined") return false;
    try{
      const token=await GBCloud.pushToken(reg,server().vapidKey); if(!token) return false;
      const tz=fuso();
      await api("registrarAviso",{token,hora:hour,fuso:tz,ativo:true});
      GBStore.set(PUSH,{token,hora:hour,fuso:tz,em:Date.now()});
      return true;
    }catch(e){ console.warn("Aviso pelo servidor indisponível:",e); return false; }
  }
  async function unregisterPush(){
    const p=GBStore.get(PUSH,null); if(!p) return;
    GBStore.set(PUSH,null);
    if(!server()) return;
    try{ await api("registrarAviso",{token:p.token,ativo:false}); }catch(e){}
    try{ await GBCloud.deletePushToken(); }catch(e){}
  }
  const settings=()=>Object.assign({on:false,hour:8},GBStore.get(KEY,{}));
  const supported=()=>("Notification" in window)&&("serviceWorker" in navigator);

  async function stateUrl(name){ const reg=await GBSW; return new URL("state/"+name+".json",reg?reg.scope:location.href).href; }
  async function writeState(name,obj){
    try{ const c=await caches.open(STATE); await c.put(await stateUrl(name),new Response(JSON.stringify(obj),{headers:{"content-type":"application/json"}})); }catch(e){}
  }
  async function readState(name,d){
    try{ const c=await caches.open(STATE); const r=await c.match(await stateUrl(name)); return r?await r.json():d; }catch(e){ return d; }
  }

  /* Tenta ligar a sincronização periódica. Devolve true se ficou ativa. */
  async function registerBackground(reg){
    try{
      if(!reg||!reg.periodicSync) return false;
      const st=await navigator.permissions.query({name:"periodic-background-sync"});
      if(st.state!=="granted") return false;
      await reg.periodicSync.register(TAG,{minInterval:12*3600*1000});
      return true;
    }catch(e){ return false; }
  }

  return {
    supported, settings,
    permission:()=>supported()?Notification.permission:"unsupported",

    /* Estado para mostrar na tela: off | push (pelo servidor) | on | on-limited (ligado, mas sem aviso com o app fechado) */
    async status(){
      const s=settings();
      if(!s.on||this.permission()!=="granted") return "off";
      if(GBStore.get(PUSH,null)) return "push";
      const reg=await GBSW; if(!reg||!reg.periodicSync) return "on-limited";
      try{ const tags=await reg.periodicSync.getTags(); return tags.includes(TAG)?"on":"on-limited"; }catch(e){ return "on-limited"; }
    },

    async enable(hour){
      if(!supported()) return {ok:false,reason:"unsupported"};
      const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
      if(perm!=="granted") return {ok:false,reason:"denied"};
      const reg=await GBSW; if(!reg) return {ok:false,reason:"unsupported"};
      const push=await registerPush(reg,hour);
      const s={on:true,hour,push}; GBStore.set(KEY,s); await writeState("settings",s);
      // com o servidor avisando, a sincronização periódica sai (evita aviso repetido)
      let background=true;
      if(push){ try{ if(reg.periodicSync) await reg.periodicSync.unregister(TAG); }catch(e){} }
      else background=await registerBackground(reg);
      await this.markSeen();
      try{ await reg.showNotification("Lembrete ativado",{body:`Você vai receber a obra do dia por volta das ${hour}h.`,icon:"icon-192.png",badge:"icon-192.png",tag:"gb-confirm"}); }catch(e){}
      return {ok:true,background,push};
    },

    async disable(){
      const s=Object.assign(settings(),{on:false,push:false}); GBStore.set(KEY,s); await writeState("settings",s);
      await unregisterPush();
      try{ const reg=await GBSW; if(reg&&reg.periodicSync) await reg.periodicSync.unregister(TAG); }catch(e){}
    },

    async setHour(hour){
      const s=Object.assign(settings(),{hour}); GBStore.set(KEY,s); await writeState("settings",s);
      if(s.on&&GBStore.get(PUSH,null)) await registerPush(await GBSW,hour);
    },

    /* Marca o dia de hoje como visto: quem já abriu o app não precisa do aviso. */
    async markSeen(){ await writeState("last",dayNum(new Date())); },

    /* Ao abrir o app: mantém o estado do service worker em dia. */
    async refresh(){
      const s=settings(); if(!s.on||this.permission()!=="granted") return;
      await writeState("settings",s);
      await this.markSeen();
      const p=GBStore.get(PUSH,null), reg=await GBSW;
      // o token do aparelho pode mudar: renova o registro no servidor a cada 3 dias
      if(p&&Date.now()-(p.em||0)>3*864e5) registerPush(reg,s.hour);
      else if(!p&&server()) registerPush(reg,s.hour).then(ok=>{ if(ok){ s.push=true; GBStore.set(KEY,s); writeState("settings",s); } });
      else if(!p) registerBackground(reg);
    }
  };
})();
