/* Seção "Ajustes": lembrete diário, backup das favoritas e conta.
   Carregado depois de js/app.js (usa window.GALERIA). */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const G=window.GALERIA;

/* ---------- Lembrete diário ---------- */
const on=$("#rem-on"), hour=$("#rem-hour"), note=$("#rem-note");
if(on){
  for(let h=6;h<=22;h++){ const o=document.createElement("option"); o.value=h; o.textContent=String(h).padStart(2,"0")+":00"; hour.append(o); }
  hour.value=GBNotify.settings().hour;

  const NOTES={
    unsupported:"Este navegador não permite avisos. No Android, use o Chrome.",
    denied:"As notificações estão bloqueadas. Libere em Configurações do site, no Chrome, e tente de novo.",
    off:"Receba um aviso por dia com a obra do dia.",
    on:"Ativo. O Chrome decide o minuto exato, então o aviso pode chegar um pouco depois do horário.",
    "on-limited":"Ligado, mas o aviso com o app fechado só funciona com o app instalado no Chrome. Instale e ligue de novo."
  };
  const show=async(key)=>{ note.textContent=NOTES[key]||NOTES.off; };
  const refreshUI=async()=>{
    if(!GBNotify.supported()){ on.disabled=true; on.checked=false; return show("unsupported"); }
    if(GBNotify.permission()==="denied"){ on.checked=false; return show("denied"); }
    const st=await GBNotify.status(); on.checked=st!=="off"; show(st);
  };
  on.addEventListener("change",async()=>{
    if(on.checked){
      const r=await GBNotify.enable(+hour.value);
      if(!r.ok){ on.checked=false; show(r.reason); return; }
      G.toast(r.background?"Lembrete ligado":"Lembrete ligado, com limites");
    } else { await GBNotify.disable(); G.toast("Lembrete desligado"); }
    refreshUI();
  });
  hour.addEventListener("change",()=>{ GBNotify.setHour(+hour.value); G.toast("Horário salvo"); });
  refreshUI(); GBNotify.refresh();
}

/* ---------- Backup das favoritas ---------- */
const exp=$("#bk-export"), imp=$("#bk-import");
if(exp){
  exp.addEventListener("click",()=>{
    const data={app:"galeria-de-bolso",version:1,exportedAt:new Date().toISOString(),favs:G.favs.list()};
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    a.download="galeria-de-bolso-favoritas.json"; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    G.toast(`${data.favs.length} favoritas salvas no arquivo`);
  });
  imp.addEventListener("change",async()=>{
    const f=imp.files[0]; imp.value=""; if(!f) return;
    try{
      const data=JSON.parse(await f.text());
      if(data.app!=="galeria-de-bolso"||!Array.isArray(data.favs)) throw new Error("formato");
      const valid=data.favs.filter(id=>G.W[id]);
      const before=new Set(G.favs.list()), merged=new Set([...before,...valid]);
      G.favs.set([...merged]);
      G.toast(`${merged.size-before.size} obras adicionadas às favoritas`);
    }catch(e){ G.toast("Arquivo inválido. Use um backup salvo por este app."); }
  });
}

/* ---------- Conta (login Google) ---------- */
const accOut=$("#acc-out"), accIn=$("#acc-in");
if(accOut){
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
  const render=st=>{
    accOut.hidden=!!st.signedIn; accIn.hidden=!st.signedIn;
    if(st.signedIn){
      $("#acc-name").textContent=st.name||"Conta Google"; $("#acc-mail").textContent=st.email;
      const ph=$("#acc-photo"); if(st.photo){ ph.src=st.photo; ph.hidden=false; } else ph.hidden=true;
      $("#acc-status").textContent=st.error?(ERR[st.error]||"Não foi possível sincronizar agora."):st.syncing?"Sincronizando...":"Favoritas sincronizadas entre seus aparelhos.";
    }
  };
  GBCloud.subscribe(render);
  const cached=GBCloud.cached();
  if(cached){ accOut.hidden=true; accIn.hidden=false; $("#acc-name").textContent=cached.name||"Conta Google"; $("#acc-mail").textContent=cached.email; $("#acc-status").textContent="Conectando..."; const ph=$("#acc-photo"); if(cached.photo){ ph.src=cached.photo; ph.hidden=false; } }
  $("#acc-login").addEventListener("click",async e=>{
    const b=e.currentTarget; b.disabled=true; $("#acc-err").textContent="";
    const r=await GBCloud.signIn(); b.disabled=false;
    if(!r.ok) $("#acc-err").textContent=ERR[r.code]||"Não foi possível entrar ("+r.code+").";
  });
  $("#acc-logout").addEventListener("click",async()=>{ await GBCloud.signOut(); G.toast("Você saiu da conta"); });
  GBCloud.init(G);
}
})();
