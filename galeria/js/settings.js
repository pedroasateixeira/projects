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
    unsupported:"Este navegador não permite avisos. No iPhone, adicione o app à Tela de Início (Compartilhar → Adicionar à Tela de Início) e ative por lá. No Android, use o Chrome.",
    push:"Ativo. A obra do dia chega no horário escolhido, mesmo com o app fechado.",
    denied:"As notificações estão bloqueadas. Libere nos ajustes do navegador (ou do iPhone, em Ajustes → Notificações) e tente de novo.",
    off:"Todo dia, no horário escolhido, a obra do dia com a imagem.",
    on:"Ativo. O Chrome decide o minuto exato, então o aviso pode chegar um pouco depois do horário.",
    "on-limited":"Ligado, mas o aviso com o app fechado só funciona com o app instalado no Chrome. Instale e ligue de novo."
  };
  const show=async(key)=>{ note.textContent=NOTES[key]||NOTES.off; };
  let refreshUI=async()=>{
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
  // avisos extras: resgate da sequência e turma
  const extras=$("#rem-extras"), resgate=$("#rem-resgate"), turma=$("#rem-turma");
  const pintarExtras=()=>{ const s=GBNotify.settings(); extras.hidden=!on.checked; resgate.checked=s.resgate!==false; turma.checked=s.turma!==false; };
  resgate.addEventListener("change",()=>{ GBNotify.opcao("resgate",resgate.checked); G.toast(resgate.checked?"Vamos te lembrar da sequência":"Sem aviso da sequência"); });
  turma.addEventListener("change",()=>{ GBNotify.opcao("turma",turma.checked); G.toast(turma.checked?"Avisos da turma ligados":"Avisos da turma desligados"); });
  const ui0=refreshUI; refreshUI=async()=>{ await ui0(); pintarExtras(); };
  // a idade declarada (turmas) chega depois: os avisos para menores ficam mais leves
  let menor=null;
  if(typeof GBTurmas!=="undefined") GBTurmas.subscribe(()=>{ const st=GBTurmas.state(); if(!st.pronto) return; const m=st.maior===false; if(m!==menor){ menor=m; GBNotify.visita(); } });
  refreshUI(); GBNotify.refresh();
}

/* ---------- Conteúdo: nudez artística ---------- */
const veil=$("#veil-on");
if(veil){
  veil.checked=!!GBStore.get("gb-veil",false);
  veil.addEventListener("change",()=>{ GBStore.set("gb-veil",veil.checked); G.toast(veil.checked?"Obras com nudez artística ficam desfocadas":"Todas as obras aparecem normalmente"); });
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

/* ---------- Conta ---------- */
const accOut=$("#acc-out"), accIn=$("#acc-in");
if(accOut){
  const PROV={google:"Google",apple:"Apple",email:"e-mail"};
  const mkt=$("#acc-mkt");
  let last={signedIn:false};
  const avatar=st=>{ last=Object.assign({signedIn:true},st); GBAvatar.paint($("#acc-av"),last); };
  GBStore.on(GBAvatar.KEY,()=>avatar(last));
  $("#acc-photo").addEventListener("click",()=>GBAvatar.open(()=>last));
  const render=st=>{
    if(!st.signedIn&&!st.known&&GBCloud.cached()) return;   // ainda confirmando a sessão
    accOut.hidden=!!st.signedIn; accIn.hidden=!st.signedIn;
    if(st.signedIn){
      $("#acc-name").textContent=st.name||"Sua conta"; $("#acc-mail").textContent=[st.email,st.provider?"entrou com "+PROV[st.provider]:""].filter(Boolean).join(" · ");
      avatar(st);
      $("#acc-status").textContent=st.error?GBCloud.errorText(st.error):st.syncing?"Sincronizando...":"Favoritas sincronizadas entre seus aparelhos.";
      $("#acc-verify").hidden=!(st.provider==="email"&&!st.verified);
      mkt.checked=!!st.marketing;
    }
  };
  GBCloud.subscribe(render);
  const cached=GBCloud.cached();
  if(cached){ accOut.hidden=true; accIn.hidden=false; $("#acc-name").textContent=cached.name||"Sua conta"; $("#acc-mail").textContent=cached.email; avatar(cached); $("#acc-status").textContent="Conectando..."; }
  mkt.addEventListener("change",async()=>{
    const want=mkt.checked, r=await GBCloud.setMarketing(want);
    if(r.ok) G.toast(want?"Você vai receber nossas novidades":"Você não vai mais receber novidades por e-mail");
    else { mkt.checked=!want; G.toast(GBCloud.errorText(r.code)); }
  });
  $("#acc-resend").addEventListener("click",async()=>{ const r=await GBCloud.resendVerification(); G.toast(r.ok?"Enviamos de novo o link de confirmação":GBCloud.errorText(r.code)); });
  $("#acc-logout").addEventListener("click",async()=>{ await GBCloud.signOut(); G.toast("Você saiu. Suas favoritas continuam salvas na sua conta."); });
  $("#acc-delete").addEventListener("click",()=>GBAuth.openDelete());
  GBCloud.init(G);
}
})();
