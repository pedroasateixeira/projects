/* Aviso diário com a obra do dia.
   Funciona sem servidor: o service worker (sw.js) mostra o aviso quando o Chrome
   executa a "sincronização periódica". Isso só acontece com o app instalado, e o
   horário exato é decidido pelo Chrome (pode atrasar). Se você abrir o app antes
   do horário, o aviso daquele dia não é mostrado. Precisa de js/daily.js. */
const GBNotify=(()=>{
  const KEY="gb-notify", STATE="gb-state", TAG="gb-daily";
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

    /* Estado para mostrar na tela: off | on | on-limited (ligado, mas sem aviso com o app fechado) */
    async status(){
      const s=settings();
      if(!s.on||this.permission()!=="granted") return "off";
      const reg=await GBSW; if(!reg||!reg.periodicSync) return "on-limited";
      try{ const tags=await reg.periodicSync.getTags(); return tags.includes(TAG)?"on":"on-limited"; }catch(e){ return "on-limited"; }
    },

    async enable(hour){
      if(!supported()) return {ok:false,reason:"unsupported"};
      const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
      if(perm!=="granted") return {ok:false,reason:"denied"};
      const reg=await GBSW; if(!reg) return {ok:false,reason:"unsupported"};
      const s={on:true,hour}; GBStore.set(KEY,s); await writeState("settings",s);
      const background=await registerBackground(reg);
      await this.markSeen();
      try{ await reg.showNotification("Lembrete ativado",{body:`Você vai receber a obra do dia por volta das ${hour}h.`,icon:"icon-192.png",badge:"icon-192.png",tag:"gb-confirm"}); }catch(e){}
      return {ok:true,background};
    },

    async disable(){
      const s=Object.assign(settings(),{on:false}); GBStore.set(KEY,s); await writeState("settings",s);
      try{ const reg=await GBSW; if(reg&&reg.periodicSync) await reg.periodicSync.unregister(TAG); }catch(e){}
    },

    async setHour(hour){
      const s=Object.assign(settings(),{hour}); GBStore.set(KEY,s); await writeState("settings",s);
    },

    /* Marca o dia de hoje como visto: quem já abriu o app não precisa do aviso. */
    async markSeen(){ await writeState("last",dayNum(new Date())); },

    /* Ao abrir o app: mantém o estado do service worker em dia. */
    async refresh(){
      const s=settings(); if(!s.on||this.permission()!=="granted") return;
      await writeState("settings",s);
      await this.markSeen();
      registerBackground(await GBSW);
    }
  };
})();
