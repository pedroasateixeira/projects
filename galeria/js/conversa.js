/* Telas das turmas (os dados ficam em js/turmas.js):
   - tela Hoje e cada obra aberta: veredito da turma e as últimas mensagens sobre a obra
   - conversa da turma (camada #conversa)
   - comentários em cima da pintura (camada #pins)
   - folhas: suas turmas (#tsheet), convite (#tjoin), idade (#tidade), ações da mensagem (#tmsg)
   Links de convite: #turma=<código>. Carregado por último. */
const GBConversa=(()=>{
"use strict";
const $=s=>document.querySelector(s);
const T=GBTurmas, G=window.GALERIA, W=G.W;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const fmtHora=new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit"});
const fmtDia=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long"});
const toast=m=>G.toast(m);
const CORES=["#6E2438","#3D6B4A","#6F5524","#3B4F7A","#7A4A6B","#4A6670"];
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const ERROS={
  link:"Links não são permitidos nas mensagens da turma.",idade:"Mensagens livres são só para quem tem 18 anos ou mais.",
  vazio:"Escreva alguma coisa antes de enviar.",limite:"Você chegou ao limite de 20 turmas.",convite:"Este convite não vale mais. Peça um link novo para quem te convidou.",
  "permission-denied":"Você não faz parte desta turma (ou o convite mudou).","no-user":"Entre na sua conta para usar as turmas.",
  unavailable:"Sem conexão. Tente de novo quando estiver online.",epocas:"Escolha pelo menos uma época.",livre:"Nesta turma só valem as frases prontas.",cheia:"Esta turma já está cheia (30 pessoas). Peça para quem te convidou abrir espaço."
};
const erro=r=>ERROS[r&&r.code]||GBCloud.errorText(r&&r.code);
const hashCor=s=>{ let h=0; for(const c of String(s)) h=(h*31+c.charCodeAt(0))>>>0; return CORES[h%CORES.length]; };
const eu=()=>T.state().uid;
const turmaDe=tid=>T.state().turmas.find(x=>x.id===tid)||null;
/* Texto livre: a pessoa declarou 18 anos ou mais e a turma não é "só frases prontas". */
const turmaLivre=tid=>T.config(turmaDe(tid)).livre;
const podeEscrever=tid=>T.state().maior===true&&turmaLivre(tid);
/* A caixa de texto aparece para todos numa turma livre; a idade é perguntada uma vez, no primeiro envio. */
const podeDigitar=tid=>turmaLivre(tid)&&T.state().maior!==false;
const souDono=tid=>{ const t=turmaDe(tid); return !!t&&t.dono===T.state().uid; };
let depoisDaIdade=null;   // o que enviar quando a pessoa confirmar 18 anos ou mais
function pedirIdade(acao){ depoisDaIdade=acao; abrirIdade(); }
/* Obra que a turma comenta hoje: a do app ou uma das épocas escolhidas. */
const obraTurma=t=>T.obraDoDia(t)||G.todayWork;
const nomeEpoca=id=>(PERIODS.find(p=>p.id===id)||{name:id}).name;
const listaPt=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" e "+a[a.length-1];
function resumo(t){
  const c=T.config(t);
  return (c.tema==="epocas"?"Épocas: "+listaPt(c.epocas.map(nomeEpoca)):"A obra do dia")+(c.livre?"":" · só frases prontas");
}
/* Campos das configurações (criar a turma e editar depois). */
function camposConfig(c){
  const op=(nome,v,on,b,sm)=>`<label class="ts-op"><input type="radio" name="${nome}" value="${v}"${on?" checked":""}><span><b>${b}</b><small>${sm}</small></span></label>`;
  return `<fieldset class="ts-fs"><legend>Sobre o que a turma vai conversar</legend>
      ${op("tema","dia",c.tema==="dia","A obra do dia","A mesma obra que aparece em Hoje. Bom para amigos e família.")}
      ${op("tema","epocas",c.tema==="epocas","Épocas que eu escolher","Para dar aula ou estudar um período: todo dia, uma obra das épocas marcadas.")}
      <div class="ts-eps" id="ts-eps" role="group" aria-label="Épocas da turma"${c.tema==="epocas"?"":" hidden"}>${PERIODS.map(p=>`<label class="ts-ep"><input type="checkbox" name="ep" value="${p.id}"${c.epocas.includes(p.id)?" checked":""}><span>${esc(p.name)}<small>${esc(p.label)}</small></span></label>`).join("")}</div>
    </fieldset>
    <fieldset class="ts-fs"><legend>Como a turma escreve</legend>
      ${op("livre","1",c.livre,"Frases prontas e texto livre","Texto livre só para quem declarar ter 18 anos ou mais.")}
      ${op("livre","0",!c.livre,"Só frases prontas","Mais seguro para turmas com crianças e adolescentes.")}
    </fieldset>`;
}
const lerConfig=f=>({tema:f.querySelector('[name="tema"]:checked').value,epocas:[...f.querySelectorAll('[name="ep"]:checked')].map(i=>i.value),livre:f.querySelector('[name="livre"]:checked').value!=="0"});

/* ---------- pessoas ---------- */
const membro=(tid,uid)=>T.membros(tid)[uid]||null;
const nomeDe=(tid,uid)=>uid===eu()?"Você":(membro(tid,uid)||{}).nome||"Ex-integrante";
function face(tid,uid,cls=""){
  const m=membro(tid,uid), a=m&&m.avatar&&GBAvatar.byId(m.avatar), el=document.createElement("span");
  el.className="pav tface "+cls; el.setAttribute("aria-hidden","true");
  if(a){ const i=document.createElement("img"); i.alt=""; i.decoding="async"; i.loading="lazy"; i.src=GBAvatar.src(a); el.append(i); }
  else { el.textContent=((m&&m.nome)||"?").trim().charAt(0).toUpperCase()||"?"; el.style.background=hashCor(uid); }
  return el;
}
const faceHTML=(tid,uid,cls)=>face(tid,uid,cls).outerHTML;
const textoDe=m=>m.texto||T.textoFrase(m.frase);
const bloqueado=uid=>!!T.bloqueados()[uid];
const ownImg=id=>typeof OWN_IMG!=="undefined"&&OWN_IMG[id]||null;
const podePins=w=>!!(w&&!w.rights&&ownImg(w.id)&&!G.veiled(w));
const thumb=id=>{ const o=ownImg(id); return o?`img/obras/${id}-480.webp?v=${o.v}`:""; };

/* ---------- painel de uma obra: veredito e últimas mensagens ---------- */
/* tela: a aba Turma (obra do dia e os botões no topo); sem tela: o painel dentro da obra aberta */
const SETA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function painel(el,w,{tela=false}={}){
  const t=T.atual(); if(!t) return null;
  let votos={}, msgs=[], meu=null;
  el.innerHTML=`<div class="tp-top"></div>`+(tela?`<div class="tp-obra-box"></div><div class="tp-acts"></div>`:"")
    +`<div class="vd" role="group" aria-label="Veredito da turma"></div><div class="tm"></div>`;
  const top=el.querySelector(".tp-top"), vd=el.querySelector(".vd"), tm=el.querySelector(".tm"), acts=el.querySelector(".tp-acts");
  function drawTop(){
    const ts=T.state().turmas;
    const sw=ts.length>1
      ?`<label class="tp-sw"><span class="label">${tela?"Trocar de turma":"Turma"}</span><select aria-label="Escolher a turma">${ts.map(x=>`<option value="${esc(x.id)}"${x.id===t.id?" selected":""}>${esc(x.nome)}</option>`).join("")}</select></label>`
      :tela?"":`<span class="label">${esc(t.nome)}</span>`;
    top.innerHTML=sw+(tela?`<button class="btn" type="button" data-tp="gerenciar">Membros e convite</button>`:"");
  }
  if(tela){
    const o=ownImg(w.id), a=G.ARTISTS[w.a]||{name:""}, img=o&&!w.rights&&!G.veiled(w);
    el.querySelector(".tp-obra-box").innerHTML=`<button class="tp-obra" type="button" data-tp="obra">`
      +(img?`<img src="img/obras/${w.id}-480.webp?v=${o.v}" alt="" decoding="async">`:`<span class="tp-sw" aria-hidden="true" style="background:linear-gradient(${(w.pal||[])[0]||"#6E2438"},${(w.pal||[])[1]||"#14251F"})"></span>`)
      +`<span><span class="label">Obra do dia${T.config(t).tema==="epocas"?" · "+esc(nomeEpoca(w.p)):""}</span><b>${esc(w.t)}</b><small>${esc(a.name)} · ${esc(w.y)}</small></span>${SETA}</button>`;
  }
  function drawVd(){
    meu=votos[eu()]||null;
    const todos=Object.keys(T.membros(t.id)).length||1, quem=Object.keys(votos).length;
    vd.innerHTML=`<div class="vd-head"><span class="label">Veredito da turma</span><span class="vd-n">${quem} de ${todos} ${todos>1?"votaram":"votou"}</span></div>`
      +T.VEREDITOS.map(o=>{
        const us=Object.keys(votos).filter(u=>votos[u]===o.id), pct=Math.round(us.length/todos*100);
        return `<button class="vd-op" type="button" data-vd="${o.id}" aria-pressed="${meu===o.id}"><i class="vd-bar" style="width:${pct}%"></i>`
          +`<span class="vd-e" aria-hidden="true">${o.e}</span><span class="vd-t">${o.t}</span>`
          +`<span class="vd-who" aria-hidden="true">${us.slice(0,4).map(u=>faceHTML(t.id,u,"mini")).join("")}</span>`
          +`<b class="vd-c">${us.length}<span class="sr"> ${us.length===1?"voto":"votos"}</span></b></button>`;
      }).join("");
  }
  function drawMsgs(){
    const vis=msgs.filter(m=>!bloqueado(m.autor)), pins=vis.filter(m=>m.x!=null).length, ult=vis.slice(tela?-3:-2);
    const botoes=`<button class="btn gold" type="button" data-tp="conversa">Abrir a conversa</button>`
      +(podePins(w)?`<button class="btn" type="button" data-tp="pins">${tela?"Comentar na obra":"Comentar em cima da obra"}${pins?` (${pins})`:""}</button>`:"");
    tm.innerHTML=`<div class="tm-head"><span class="label">Conversa da turma</span><span class="vd-n">${vis.length?`${vis.length} ${vis.length>1?"mensagens":"mensagem"} sobre a obra`:"Ninguém comentou ainda"}</span></div>`
      +(ult.length?`<ul class="tm-list">${ult.map(m=>`<li>${faceHTML(t.id,m.autor)}<div><b>${esc(nomeDe(t.id,m.autor))}</b><p>${m.x!=null?'<span class="tm-pin">no quadro · </span>':""}${esc(textoDe(m))}</p></div></li>`).join("")}</ul>`
        :`<p class="set-note">Seja a primeira pessoa a dizer o que achou.</p>`)
      +(tela?"":`<div class="tm-acts">${botoes}</div>`);
    if(acts) acts.innerHTML=botoes;
  }
  drawTop(); drawVd(); drawMsgs();
  const u1=T.ouvirVeredito(t.id,w.id,v=>{ votos=v; drawVd(); });
  const u2=T.ouvir(t.id,{obra:w.id},m=>{ if(m){ msgs=m; drawMsgs(); } });
  el.onclick=async e=>{
    const o=e.target.closest("[data-vd]");
    if(o){
      const op=meu===o.dataset.vd?null:o.dataset.vd, antes={...votos};
      if(op) votos[eu()]=op; else delete votos[eu()];
      drawVd();
      const r=await T.votar(t.id,w.id,op); if(!r.ok){ votos=antes; drawVd(); toast(erro(r)); }
      return;
    }
    const b=e.target.closest("[data-tp]"); if(!b) return;
    const k=b.dataset.tp;
    if(k==="conversa") abrirConversa(t.id,{obra:w.id});
    else if(k==="pins") abrirPins(t.id,w);
    else if(k==="obra") G.open(w.id,"acervo");
    else if(k==="gerenciar") abrirTurmas("gerenciar",t.id);
  };
  el.onchange=e=>{ if(e.target.matches(".tp-sw select")) T.escolher(e.target.value); };
  return {chave:t.id+"|"+w.id,refresh(){ drawTop(); drawVd(); drawMsgs(); },parar(){ u1(); u2(); el.onclick=null; el.onchange=null; }};
}

/* Aba Turma: convite para criar a turma, ou a obra do dia com o veredito e a conversa. */
const hoje=$("#turma-hoje");
let pHoje=null;
function renderHoje(){
  const st=T.state(), logado=GBCloud.state().signedIn||!!GBCloud.cached();
  const limpar=()=>{ if(pHoje){ pHoje.parar(); pHoje=null; } };
  const at=logado&&st.pronto&&T.atual();
  $("#turma-title").innerHTML=at?`<em>${esc(at.nome)}</em>`:"Comente com <em>seus amigos</em>";
  $("#turma-pitch").textContent=at?resumo(at):"Vote no veredito, zoe a obra e deixe comentários em cima da pintura. Só a sua turma vê.";
  const convite=`<div class="tcard tcriar"><p>Crie uma turma e mande o link para quem você quiser. Vocês comentam juntos a obra do dia, ou as épocas que você escolher, se for dar aula sobre um período.</p>`;
  if(!logado){ limpar(); hoje.innerHTML=convite+`<div class="tm-acts"><button class="btn gold" type="button" data-tt="entrar">Criar turma</button></div><p class="set-note">Para criar, você entra na sua conta.</p></div>`; return; }
  if(!st.pronto){ limpar(); hoje.innerHTML=`<p class="set-note">Carregando sua turma...</p>`; return; }
  if(!st.turmas.length){ limpar(); hoje.innerHTML=convite+`<div class="tm-acts"><button class="btn gold" type="button" data-tt="criar">Criar turma</button></div><p class="set-note">Você ainda não está em nenhuma turma. Recebeu um convite? É só abrir o link que te mandaram.</p></div>`; return; }
  const t=T.atual(), w=obraTurma(t), chave=t.id+"|"+w.id;
  if(pHoje&&pHoje.chave===chave){ pHoje.refresh(); return; }
  limpar(); pHoje=painel(hoje,w,{tela:true});
}
document.querySelector("#turma").addEventListener("click",e=>{
  const b=e.target.closest("[data-tt]"); if(!b) return;
  if(b.dataset.tt==="entrar"){ querCriar=true; GBAuth.open({nota:"Entre na sua conta para criar a turma. Depois é só escolher as configurações e mandar o link."}); }
  else abrirTurmas("criar");
});
/* Quem tocou em "Criar turma" sem conta segue para a criação logo depois de entrar. */
let querCriar=false;
function seguirCriando(){
  if(!querCriar||!GBCloud.state().signedIn||!T.state().pronto) return;
  querCriar=false; if(!conv.get()) GBNav.after(()=>abrirTurmas("criar"));
}

/* Cada obra aberta no visualizador. */
let pObra=null, obraAtual=null;
function renderObra(){
  if(pObra){ pObra.parar(); pObra=null; }
  const el=$("#v-turma"); if(!el) return;
  const w=obraAtual&&W[obraAtual];
  if(!w||!T.state().turmas.length){ el.hidden=true; el.innerHTML=""; return; }
  el.hidden=false; pObra=painel(el,w);
}
document.addEventListener("gb:obra",e=>{ obraAtual=e.detail.id; renderObra(); });

T.subscribe(()=>{
  renderHoje();
  if(pObra){ const t=T.atual(); if(!t||pObra.chave!==t.id+"|"+obraAtual) renderObra(); else pObra.refresh(); }
  else if(obraAtual) renderObra();
  if(!$("#conversa").hidden) desenharConversa();
  if(!$("#pins").hidden) desenharPins();
  if(!$("#tsheet").hidden&&tsVista!=="criar"&&tsVista!=="config") desenharTurmas();
  pendente(); seguirCriando();
});
GBCloud.subscribe(()=>{ renderHoje(); pendente(); seguirCriando(); });

/* ---------- aviso de mensagens novas na aba Turma ----------
   Um pontinho na aba quando alguém da turma escreveu depois da última visita.
   Some ao abrir a aba Turma ou a conversa. */
const abaTurma=document.querySelector('.tabbar a[href="#turma"]'), novas={};
function pintarAba(){
  if(!abaTurma) return;
  const tem=GBViews.current()!=="turma"&&Object.values(novas).some(x=>x.n>0);
  abaTurma.querySelector(".tab-dot").hidden=!tem; $("#tab-novas").hidden=!tem;
}
function vigiarNovas(){
  const ts=T.state().turmas, ids=new Set(ts.map(t=>t.id));
  for(const id in novas) if(!ids.has(id)){ novas[id].parar(); delete novas[id]; }
  for(const t of ts){
    const desde=T.visto(t.id)||0, x=novas[t.id];
    if(x&&x.desde===desde) continue;
    if(x) x.parar();
    const y={desde,n:0,ult:0}; novas[t.id]=y;
    y.parar=T.ouvirNovas(t.id,desde,ms=>{
      y.n=ms.filter(m=>m.autor!==eu()&&!bloqueado(m.autor)).length;
      y.ult=Math.max(y.ult,...ms.map(m=>m.criada));
      pintarAba();
    });
  }
  pintarAba();
}
// o relógio do aparelho pode estar atrás do servidor: marca até a última mensagem vista
const marcarVista=id=>{ const y=novas[id]; T.visto(id,Math.max(Date.now(),y?y.ult:0)); };
function marcarVistas(){ Object.keys(novas).forEach(id=>{ if(novas[id].n||novas[id].ult) marcarVista(id); }); vigiarNovas(); }
document.addEventListener("gb:tela",e=>{ if(e.detail.tela==="turma"||e.detail.antes==="turma") marcarVistas(); else pintarAba(); });
T.subscribe(vigiarNovas);
GBStore.on("gb-bloqueados",()=>{ if(pHoje) pHoje.refresh(); if(pObra) pObra.refresh(); });

/* ---------- conversa da turma ---------- */
const cv={tid:null,obra:null,resp:null,msgs:[],parar:null,frases:false};
const layer=$("#conversa"), lista=$("#cv-list"), form=$("#cv-form"), entrada=$("#cv-in");
function abrirLayer(el,nome,fechar){
  el.hidden=false; document.body.classList.add("lock");
  GBNav.open(nome,fechar);
}
function fecharLayer(el,nome,o){
  if(el.hidden) return;
  el.hidden=true;
  if(!document.querySelector(".sheet:not([hidden]),.welcome:not([hidden]),.layer:not([hidden])")) document.body.classList.remove("lock");
  if(!(o&&o.fromHistory)) GBNav.closed(nome);
}
/* Foco preso na camada aberta (Tab não sai para a página de trás). */
const focaveis=el=>[...el.querySelectorAll("button,a[href],input,select,textarea,[tabindex='0']")].filter(x=>!x.disabled&&!x.closest("[hidden]")&&x.offsetParent!==null);
document.querySelectorAll(".layer").forEach(el=>el.addEventListener("keydown",e=>{
  if(e.key!=="Tab") return;
  const f=focaveis(el), i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){ e.preventDefault(); f[f.length-1].focus(); }
  else if(!e.shiftKey&&i===f.length-1){ e.preventDefault(); f[0].focus(); }
}));
function abrirConversa(tid,{obra=null}={}){
  if(!T.state().pronto){ const u=T.subscribe(()=>{ if(T.state().pronto){ u(); abrirConversa(tid,{obra}); } }); return; }   // turmas ainda carregando
  if(cv.parar) cv.parar();
  Object.assign(cv,{tid,obra,resp:null,msgs:[],frases:false,volta:document.activeElement});
  T.escolher(tid);
  abrirLayer(layer,"conversa",fecharConversa);
  lista.innerHTML=`<p class="cv-vazio">Carregando a conversa...</p>`;
  cv.parar=T.ouvir(tid,{},m=>{ if(!m){ lista.innerHTML=`<p class="cv-vazio">${esc(ERROS.unavailable)}</p>`; return; } cv.msgs=m; desenharConversa(true); });
  desenharComposer();
  $("#conversa [data-cv='fechar']").focus({preventScroll:true});
}
function fecharConversa(o){
  if(cv.parar){ cv.parar(); cv.parar=null; }
  if(cv.tid){ marcarVista(cv.tid); vigiarNovas(); }
  fecharLayer(layer,"conversa",o);
  if(!(o&&o.fromHistory)&&cv.volta&&document.contains(cv.volta)) cv.volta.focus({preventScroll:true});
}
const diaDe=ms=>{ const d=new Date(ms), h=new Date(); const k=x=>x.toDateString();
  if(k(d)===k(h)) return "Hoje"; h.setDate(h.getDate()-1); if(k(d)===k(h)) return "Ontem"; return fmtDia.format(d); };
function msgHTML(m,ant){   // a obra só aparece quando muda de assunto (ou quando é um comentário na pintura)
  const tid=cv.tid, meu=m.autor===eu(), w=m.obra&&W[m.obra]&&(m.x!=null||!ant||ant.obra!==m.obra)?W[m.obra]:null, resp=m.resp&&cv.msgs.find(x=>x.id===m.resp);
  const reacs=T.REACOES.map(r=>{ const n=Object.values(m.reac).filter(v=>v===r.id).length; return n?`<button class="cm-rc" type="button" data-cv-reac="${r.id}" aria-pressed="${m.reac[eu()]===r.id}" aria-label="${r.n}: ${n}">${r.e} ${n}</button>`:""; }).join("");
  return `<article class="cm${meu?" mine":""}" data-mid="${esc(m.id)}">${meu?"":faceHTML(tid,m.autor)}<div class="cm-b">`
    +(meu?"":`<b class="cm-n">${esc(nomeDe(tid,m.autor))}</b>`)
    +(w?`<button class="cm-ref" type="button" data-cv-obra="${esc(w.id)}">${thumb(w.id)?`<img src="${thumb(w.id)}" alt="" loading="lazy">`:""}<span>${m.x!=null?"Comentou em cima de":"Sobre"} <i>${esc(w.t)}</i></span></button>`:"")
    +(resp?`<p class="cm-q">${esc(nomeDe(tid,resp.autor))}: ${esc(textoDe(resp).slice(0,80))}</p>`:"")
    +`<p class="cm-t${m.frase?" frase":""}">${esc(textoDe(m))}</p>`
    +`<div class="cm-r">${reacs}<time datetime="${new Date(m.criada).toISOString()}">${fmtHora.format(m.criada)}</time><button class="cm-mais" type="button" data-cv-mais aria-label="Ações da mensagem de ${esc(nomeDe(tid,m.autor))}">⋯</button></div>`
    +`</div></article>`;
}
function desenharConversa(novo){
  if(!cv.tid) return;
  const t=T.state().turmas.find(x=>x.id===cv.tid);
  if(!t){ fecharConversa(); toast("Você não faz mais parte desta turma."); return; }
  const n=Object.keys(T.membros(cv.tid)).length;
  $("#cv-t").textContent=t.nome;
  $("#cv-sub").textContent=`${n} ${n===1?"pessoa":"pessoas"}`+(cv.obra&&W[cv.obra]?` · ${W[cv.obra].t}`:"");
  const perto=lista.scrollHeight-lista.scrollTop-lista.clientHeight<120;
  const vis=cv.msgs.filter(m=>!bloqueado(m.autor));
  if(!vis.length){ lista.innerHTML=`<p class="cv-vazio">Nenhuma mensagem ainda. Que tal começar pela obra do dia?</p>`; return; }
  let dia="", html="", ant=null;
  for(const m of vis){ const d=diaDe(m.criada); if(d!==dia){ dia=d; ant=null; html+=`<p class="cv-dia">${esc(d)}</p>`; } html+=msgHTML(m,ant); ant=m; }
  lista.innerHTML=html;
  if(novo===true||perto) lista.scrollTop=lista.scrollHeight;
}
function desenharComposer(){
  const st=T.state(), ctx=$("#cv-ctx"), fr=$("#cv-frases"), row=$("#cv-row"), note=$("#cv-note"), livre=podeDigitar(cv.tid);
  const w=cv.obra&&W[cv.obra], r=cv.resp&&cv.msgs.find(x=>x.id===cv.resp);
  ctx.innerHTML=(w?`<span class="cv-chip">Sobre <i>${esc(w.t)}</i><button type="button" data-cv="sem-obra" aria-label="Não falar desta obra">${X}</button></span>`:"")
    +(r?`<span class="cv-chip">Respondendo a ${esc(nomeDe(cv.tid,r.autor))}<button type="button" data-cv="sem-resp" aria-label="Cancelar a resposta">${X}</button></span>`:"");
  ctx.hidden=!ctx.innerHTML;
  fr.innerHTML=T.FRASES.map(f=>`<button type="button" class="cv-fr" data-frase="${f.id}">${esc(f.t)}</button>`).join("");
  const mostrar=!livre||cv.frases;
  fr.hidden=!mostrar; $("#cv-fr").setAttribute("aria-expanded",String(mostrar));
  row.hidden=!livre;
  note.innerHTML=st.maior===true&&livre?"Só a turma vê. Toque em ⋯ numa mensagem para reagir, responder, denunciar ou bloquear."
    :livre?"Só a turma vê. Na primeira mensagem, confirmamos que você tem 18 anos ou mais."
    :!turmaLivre(cv.tid)?(souDono(cv.tid)?`Nesta turma valem só frases prontas. <button type="button" class="linkbtn" data-cv="config">Liberar mensagens livres</button>`:"Nesta turma, quem criou escolheu só frases prontas.")
    :`Mensagens livres são só para quem tem 18 anos ou mais. <button type="button" class="linkbtn" data-cv="idade">Corrigir minha idade</button>`;
}
async function enviar(dados){
  const r=await T.enviar(cv.tid,{obra:cv.obra,resp:cv.resp,...dados});
  if(!r.ok){ if(r.code==="idade") abrirIdade(); else toast(erro(r)); return false; }
  cv.resp=null; desenharComposer(); lista.scrollTop=lista.scrollHeight; return true;
}
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const v=entrada.value.trim(); if(!v) return;
  if(T.temLink(v)){ toast(ERROS.link); return; }
  if(T.state().maior!==true){ pedirIdade(async()=>{ if(await enviar({texto:v})&&entrada.value.trim()===v) entrada.value=""; }); return; }
  entrada.disabled=true;
  if(await enviar({texto:v})) entrada.value="";
  entrada.disabled=false; entrada.focus({preventScroll:true});
});
layer.addEventListener("click",e=>{
  const t=e.target, a=t.closest("[data-cv]");
  if(a){
    const k=a.dataset.cv;
    if(k==="fechar") fecharConversa();
    else if(k==="turmas") abrirTurmas("gerenciar",cv.tid);
    else if(k==="sem-obra"){ cv.obra=null; desenharComposer(); desenharConversa(); }
    else if(k==="sem-resp"){ cv.resp=null; desenharComposer(); }
    else if(k==="idade") abrirIdade();
    else if(k==="config") abrirTurmas("config",cv.tid);
    return;
  }
  if(t.closest("#cv-fr")){ cv.frases=!cv.frases; desenharComposer(); return; }
  const f=t.closest("[data-frase]"); if(f){ enviar({frase:f.dataset.frase}).then(ok=>{ if(ok&&podeDigitar(cv.tid)){ cv.frases=false; desenharComposer(); } }); return; }
  const o=t.closest("[data-cv-obra]"); if(o){ const id=o.dataset.cvObra; fecharConversa(); GBNav.after(()=>G.open(id,"acervo")); return; }
  const art=t.closest(".cm"), m=art&&cv.msgs.find(x=>x.id===art.dataset.mid); if(!m) return;
  const rc=t.closest("[data-cv-reac]"); if(rc){ T.reagir(cv.tid,m.id,m.reac[eu()]===rc.dataset.cvReac?null:rc.dataset.cvReac).then(r=>{ if(!r.ok) toast(erro(r)); }); return; }
  if(t.closest("[data-cv-mais]")) abrirAcoes(m);
});
lista.addEventListener("contextmenu",e=>{ const art=e.target.closest(".cm"), m=art&&cv.msgs.find(x=>x.id===art.dataset.mid); if(m){ e.preventDefault(); abrirAcoes(m); } });
addEventListener("keydown",e=>{
  if(e.key!=="Escape"||e.defaultPrevented||document.querySelector(".sheet:not([hidden])")) return;   // Esc numa folha fecha só a folha
  if(!$("#pins").hidden){ e.preventDefault(); fecharPins(); } else if(!layer.hidden){ e.preventDefault(); fecharConversa(); }
},true);

/* ---------- ações de uma mensagem ---------- */
const tmsg=$("#tmsg");
function abrirAcoes(m,vista){
  const tid=cv.tid, meu=m.autor===eu(), t=T.state().turmas.find(x=>x.id===tid), dono=t&&t.dono===eu(), nome=nomeDe(tid,m.autor), bl=bloqueado(m.autor);
  $("#tmsg-t").textContent=meu?"Sua mensagem":`Mensagem de ${nome}`;
  const corpo=$("#tm-body");
  if(vista==="denunciar"){
    corpo.innerHTML=`<p class="set-note">Por que você quer denunciar esta mensagem? A moderação da Galeria vai olhar. ${esc(nome)} não fica sabendo quem denunciou.</p><div class="ts-acts">`
      +[["ofensa","Ofensa ou discurso de ódio"],["assedio","Assédio ou ameaça"],["spam","Spam ou golpe"],["outro","Outro motivo"]].map(([k,v])=>`<button class="btn wide" type="button" data-tm-mot="${k}">${v}</button>`).join("")+`</div>`;
  } else {
    corpo.innerHTML=`<p class="tm-quote">${esc(textoDe(m))}</p>`
      +`<div class="tm-reac" role="group" aria-label="Reagir">${T.REACOES.map(r=>`<button type="button" data-tm-reac="${r.id}" aria-pressed="${m.reac[eu()]===r.id}" aria-label="${r.n}">${r.e}</button>`).join("")}</div>`
      +`<div class="ts-acts"><button class="btn wide" type="button" data-tm="responder">Responder</button>`
      +(m.obra&&W[m.obra]?`<button class="btn wide" type="button" data-tm="obra">Ver a obra</button>`:"")
      +(meu||dono?`<button class="btn wide danger" type="button" data-tm="apagar">Apagar mensagem</button>`:"")
      +(meu?"":`<button class="btn wide" type="button" data-tm="denunciar">Denunciar</button><button class="btn wide" type="button" data-tm="bloquear">${bl?"Desbloquear":"Bloquear"} ${esc(nome)}</button>`)
      +`</div>`;
  }
  tmsg._m=m;
  if(tmsg.hidden) GBAuth.openSheet(tmsg); else { const f=corpo.querySelector("button"); if(f) f.focus({preventScroll:true}); }
}
tmsg.addEventListener("click",async e=>{
  if(e.target===tmsg||e.target.closest("[data-close]")){ GBAuth.closeSheet(tmsg); return; }
  const m=tmsg._m; if(!m) return;
  const rc=e.target.closest("[data-tm-reac]");
  if(rc){ GBAuth.closeSheet(tmsg); const r=await T.reagir(cv.tid,m.id,m.reac[eu()]===rc.dataset.tmReac?null:rc.dataset.tmReac); if(!r.ok) toast(erro(r)); return; }
  const mot=e.target.closest("[data-tm-mot]");
  if(mot){ GBAuth.closeSheet(tmsg); const r=await T.denunciar(cv.tid,m,mot.dataset.tmMot); toast(r.ok?"Denúncia enviada. Obrigado por avisar.":erro(r)); return; }
  const b=e.target.closest("[data-tm]"); if(!b) return;
  const k=b.dataset.tm;
  if(k==="denunciar"){ abrirAcoes(m,"denunciar"); return; }
  GBAuth.closeSheet(tmsg);
  if(k==="responder"){ cv.resp=m.id; desenharComposer(); GBNav.after(()=>{ const i=podeEscrever(cv.tid)?entrada:$("#cv-frases button"); if(i) i.focus({preventScroll:true}); }); }
  else if(k==="obra"){ const id=m.obra; GBNav.after(()=>{ fecharConversa(); GBNav.after(()=>G.open(id,"acervo")); }); }
  else if(k==="apagar"){ const r=await T.apagarMsg(cv.tid,m.id); toast(r.ok?"Mensagem apagada":erro(r)); }
  else if(k==="bloquear"){ const on=!bloqueado(m.autor); T.bloquear(m.autor,on); desenharConversa();
    toast(on?`Você não vai mais ver as mensagens de ${nomeDe(cv.tid,m.autor)} neste aparelho.`:`${nomeDe(cv.tid,m.autor)} foi desbloqueado.`); }
});

/* ---------- idade ---------- */
const tidade=$("#tidade"), mes=$("#ti-mes"), ano=$("#ti-ano");
["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"].forEach((n,i)=>mes.add(new Option(n,String(i+1))));
for(let a=new Date().getFullYear()-5;a>=new Date().getFullYear()-100;a--) ano.add(new Option(String(a),String(a)));
function abrirIdade(){
  $("#ti-err").textContent=""; GBAuth.openSheet(tidade);
}
tidade.addEventListener("click",e=>{ if(e.target===tidade||e.target.closest("[data-close]")){ depoisDaIdade=null; GBAuth.closeSheet(tidade); } });
$("#ti-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const m=+mes.value, a=+ano.value;
  if(!m||!a){ $("#ti-err").textContent="Escolha o mês e o ano em que você nasceu."; return; }
  const h=new Date(), idade=h.getFullYear()-a-((h.getMonth()+1)<m?1:0);   // mês do aniversário conta como já feito
  const r=await T.declararIdade(idade>=18);
  if(!r.ok){ $("#ti-err").textContent=erro(r); return; }
  GBAuth.closeSheet(tidade);
  const acao=depoisDaIdade; depoisDaIdade=null;
  desenharComposer(); if(!$("#pins").hidden) desenharPins();
  if(idade>=18&&acao) await acao();
  else toast(idade>=18?"Pronto. Agora você pode escrever o que quiser.":"Tudo bem. Você continua com as frases prontas.");
});

/* ---------- comentários em cima da obra ---------- */
const pins=$("#pins"), art=$("#pn-alvo"), pimg=$("#pn-img"), pinsBox=$("#pn-pins"), bal=$("#pn-bal"), pfoot=$("#pn-foot");
const pn={tid:null,w:null,msgs:[],parar:null,modo:"coment",novo:null,sel:null};
function abrirPins(tid,w){
  if(pn.parar) pn.parar();
  Object.assign(pn,{tid,w,msgs:[],modo:"coment",novo:null,sel:null,volta:document.activeElement});
  const o=ownImg(w.id);
  pimg.src=`img/obras/${w.id}-1200.webp?v=${o.v}`; pimg.alt=`${w.t}, ${deAutor(G.ARTISTS[w.a]||{name:""})}`;
  $("#pn-art").style.setProperty("--ar",o.w&&o.h?(o.w/o.h).toFixed(4):String(w.ar||1));   // a caixa tem a proporção da pintura: os pinos caem no ponto certo
  abrirLayer(pins,"pins",fecharPins);
  pn.parar=T.ouvir(tid,{obra:w.id},m=>{ if(m){ pn.msgs=m; desenharPins(); } });
  desenharPins();
  pins.querySelector('[data-pn="fechar"]').focus({preventScroll:true});
}
function fecharPins(o){
  if(pn.parar){ pn.parar(); pn.parar=null; }
  fecharLayer(pins,"pins",o);
  if(!(o&&o.fromHistory)&&pn.volta&&document.contains(pn.volta)) pn.volta.focus({preventScroll:true});
}
function desenharPins(){
  if(!pn.w) return;
  const lista=pn.msgs.filter(m=>m.x!=null&&!bloqueado(m.autor));
  $("#pn-n").textContent=lista.length;
  pins.querySelectorAll(".pn-seg [data-pn]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pn===pn.modo)));
  pins.classList.toggle("so-obra",pn.modo==="obra");
  art.setAttribute("aria-label",pn.modo==="coment"?"Comentar num ponto da obra":"Obra sem comentários à vista");
  pinsBox.innerHTML=lista.map(m=>`<button type="button" class="pn-pin${pn.sel===m.id?" on":""}" data-pin="${esc(m.id)}" style="left:${m.x*100}%;top:${m.y*100}%" aria-label="${esc(nomeDe(pn.tid,m.autor))}: ${esc(textoDe(m))}">${faceHTML(pn.tid,m.autor)}</button>`).join("")
    +(pn.novo?`<span class="pn-pin novo" style="left:${pn.novo.x*100}%;top:${pn.novo.y*100}%" aria-hidden="true">${faceHTML(pn.tid,eu())}</span>`:"");
  const s=pn.sel&&lista.find(m=>m.id===pn.sel);
  if(s&&pn.modo==="coment"){
    bal.hidden=false; bal.className="pn-bal"+(s.x>.55?" esq":"")+(s.y>.6?" cima":"");
    bal.style.left=s.x*100+"%"; bal.style.top=s.y*100+"%";
    bal.innerHTML=`<b>${esc(nomeDe(pn.tid,s.autor))}</b><p>${esc(textoDe(s))}</p>`;
  } else bal.hidden=true;
  desenharPe(lista);
}
function desenharPe(lista){
  const st=T.state();
  if(pn.novo){
    pfoot.innerHTML=`<p class="pn-h">Comentar neste ponto</p><div class="cv-frases pn-fr">${T.FRASES.map(f=>`<button type="button" class="cv-fr" data-pn-frase="${f.id}">${esc(f.t)}</button>`).join("")}</div>`
      +(podeDigitar(pn.tid)?`<form class="cv-row pn-form" novalidate><label class="sr" for="pn-in">Comentário</label><input id="pn-in" maxlength="280" autocomplete="off" enterkeyhint="send" placeholder="Escreva aqui..."><button class="cv-send" type="submit" aria-label="Comentar">${$(".cv-send").innerHTML}</button></form>`
        :st.maior===false&&turmaLivre(pn.tid)?`<p class="pn-dica">Mensagens livres são só para quem tem 18 anos ou mais. <button type="button" class="linkbtn" data-pn="idade">Corrigir minha idade</button></p>`:"")
      +`<button class="btn wide" type="button" data-pn="cancelar">Cancelar</button>`;
    return;
  }
  pfoot.innerHTML=`<p class="pn-dica">${pn.modo==="coment"?"Toque em qualquer ponto da pintura para comentar ali. Só a sua turma vê.":"Só a obra, sem comentários."}</p>`
    +(lista.length&&pn.modo==="coment"?`<ul class="pn-lista">${lista.slice().reverse().map(m=>`<li><button type="button" data-pin="${esc(m.id)}" aria-pressed="${pn.sel===m.id}">${faceHTML(pn.tid,m.autor)}<span><b>${esc(nomeDe(pn.tid,m.autor))}</b> ${esc(textoDe(m))}</span></button></li>`).join("")}</ul>`:"");
}
function marcar(x,y){ pn.novo={x:Math.min(.98,Math.max(.02,x)),y:Math.min(.98,Math.max(.02,y))}; pn.sel=null; desenharPins();
  const f=pfoot.querySelector("#pn-in")||pfoot.querySelector("[data-pn-frase]"); if(f) f.focus({preventScroll:true}); }
async function comentar(dados){
  const r=await T.enviar(pn.tid,{obra:pn.w.id,x:pn.novo.x,y:pn.novo.y,...dados});
  if(!r.ok){ if(r.code==="idade") abrirIdade(); else toast(erro(r)); return; }
  pn.novo=null; desenharPins(); toast("Comentário deixado na obra");
}
pins.addEventListener("click",e=>{
  const t=e.target, a=t.closest("[data-pn]");
  if(a){ const k=a.dataset.pn;
    if(k==="fechar") fecharPins();
    else if(k==="obra"||k==="coment"){ pn.modo=k; pn.novo=null; pn.sel=null; desenharPins(); }
    else if(k==="cancelar"){ pn.novo=null; desenharPins(); art.focus({preventScroll:true}); }
    else if(k==="idade") abrirIdade();
    return; }
  const p=t.closest("[data-pin]"); if(p){ pn.sel=pn.sel===p.dataset.pin?null:p.dataset.pin; pn.novo=null; desenharPins(); return; }
  const f=t.closest("[data-pn-frase]"); if(f){ comentar({frase:f.dataset.pnFrase}); return; }
  if(t.closest("#pn-alvo")&&pn.modo==="coment"){
    const r=art.getBoundingClientRect(); marcar((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height); return; }
  if(t.closest("#pn-bal")){ pn.sel=null; desenharPins(); }
});
pins.addEventListener("submit",e=>{
  e.preventDefault(); const i=$("#pn-in"), v=i&&i.value.trim(); if(!v) return;
  if(T.temLink(v)){ toast(ERROS.link); return; }
  if(T.state().maior!==true){ const novo=pn.novo; pedirIdade(()=>{ if(!pn.novo) pn.novo=novo; return comentar({texto:v}); }); return; }
  comentar({texto:v});
});
art.addEventListener("keydown",e=>{
  if(e.target!==art||pn.modo!=="coment") return;
  if(e.key==="Enter"||e.key===" "){ e.preventDefault(); if(!pn.novo) marcar(.5,.5); else { const f=pfoot.querySelector("#pn-in")||pfoot.querySelector("[data-pn-frase]"); if(f) f.focus(); } return; }
  const d={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[e.key];
  if(d&&pn.novo){ e.preventDefault(); pn.novo.x=Math.min(.98,Math.max(.02,pn.novo.x+d[0])); pn.novo.y=Math.min(.98,Math.max(.02,pn.novo.y+d[1])); desenharPins(); art.focus({preventScroll:true}); }
});

/* ---------- suas turmas ---------- */
const tsheet=$("#tsheet"), tsb=$("#ts-body");
let tsVista="lista", tsTid=null;
function abrirTurmas(vista="lista",tid=null){
  if(!GBCloud.state().signedIn){ GBAuth.open(); return; }
  tsVista=T.state().turmas.length||vista!=="lista"?vista:"criar"; tsTid=tid;
  desenharTurmas();
  GBAuth.openSheet(tsheet);
}
function desenharTurmas(){
  const st=T.state(), t=tsTid&&st.turmas.find(x=>x.id===tsTid);
  if((tsVista==="gerenciar"||tsVista==="convidar"||tsVista==="config")&&!t) tsVista="lista";
  if(tsVista==="config"&&t.dono!==st.uid) tsVista="gerenciar";
  if(tsVista==="lista"&&!st.turmas.length) tsVista="criar";
  if(tsVista==="criar"){
    $("#tsheet-t").textContent="Criar uma turma";
    tsb.innerHTML=`<form class="ts-form" id="ts-criar" novalidate>
      <label class="field"><span>Nome da turma</span><input name="nome" maxlength="40" required placeholder="Ex.: Turma da facul" autocomplete="off"></label>
      <label class="field"><span>Seu nome na turma</span><input name="eu" maxlength="40" required autocomplete="given-name" value="${esc(st.nomeSugerido)}"></label>
      ${camposConfig({tema:"dia",epocas:[],livre:true})}
      <p class="set-note set-err" id="ts-err" role="alert"></p>
      <button class="btn gold wide" type="submit">Criar turma e gerar o link</button>
      ${st.turmas.length?`<button class="linkbtn" type="button" data-ts="lista">Voltar para suas turmas</button>`:""}
      <p class="legal">Até ${T.MAX_MEMBROS} pessoas. Só quem recebe o link de convite entra, e só a turma vê o que vocês escrevem.</p></form>`;
  } else if(tsVista==="convidar"){
    $("#tsheet-t").textContent="Convidar para "+t.nome;
    const link=T.linkConvite(t);
    tsb.innerHTML=`<p class="ts-resumo"><span class="label">A turma conversa sobre</span>${esc(resumo(t))}</p>
      <p class="set-note">Mande este link para quem vai participar. Quem abrir o link entra na conta e já cai dentro da turma.</p>
      <label class="field"><span>Link de convite</span><input id="ts-link" readonly value="${esc(link)}"></label>
      <div class="ts-acts"><button class="btn gold wide" type="button" data-ts="compartilhar">Compartilhar o link</button><button class="btn wide" type="button" data-ts="copiar">Copiar o link</button>
      <button class="linkbtn" type="button" data-ts="lista">Voltar para suas turmas</button></div>`;
  } else if(tsVista==="gerenciar"){
    const ms=T.membros(t.id), dono=t.dono===st.uid, uids=Object.keys(ms).sort((a,b)=>(a===t.dono?-1:b===t.dono?1:0)||String(ms[a].nome).localeCompare(ms[b].nome));
    $("#tsheet-t").textContent=t.nome;
    tsb.innerHTML=`<p class="set-note">${uids.length} ${uids.length===1?"pessoa":"pessoas"} · ${dono?"você criou esta turma":"criada por "+esc(nomeDe(t.id,t.dono))}</p>
      <p class="ts-resumo"><span class="label">A turma conversa sobre</span>${esc(resumo(t))}</p>
      <ul class="ts-membros">${uids.map(u=>`<li>${faceHTML(t.id,u)}<span><b>${esc(u===st.uid?ms[u].nome+" (você)":ms[u].nome)}</b>${u===t.dono?"<small>criou a turma</small>":bloqueado(u)?"<small>bloqueada neste aparelho</small>":""}</span>`
        +(dono&&u!==st.uid?`<button class="linkbtn danger" type="button" data-ts-tirar="${esc(u)}" aria-label="Tirar ${esc(ms[u].nome)} da turma">Tirar</button>`:"")+`</li>`).join("")}</ul>
      <form class="ts-form" id="ts-nome" novalidate><label class="field"><span>Seu nome na turma</span><input name="eu" maxlength="40" required value="${esc((ms[st.uid]||{}).nome||"")}"></label><button class="btn wide" type="submit">Salvar nome</button></form>
      <div class="ts-acts"><button class="btn gold wide" type="button" data-ts="convidar">Convidar amigos</button>
      ${dono?`<button class="btn wide" type="button" data-ts="config">Configurações da turma</button><button class="btn wide" type="button" data-ts="novo-link">Trocar o link de convite</button><button class="btn wide danger" type="button" data-ts="apagar">Apagar a turma</button>`
        :`<button class="btn wide danger" type="button" data-ts="sair">Sair da turma</button>`}
      <button class="linkbtn" type="button" data-ts="lista">Voltar para suas turmas</button></div>`;
  } else if(tsVista==="config"){
    $("#tsheet-t").textContent="Configurações da turma";
    tsb.innerHTML=`<form class="ts-form" id="ts-config" novalidate>
      <label class="field"><span>Nome da turma</span><input name="nome" maxlength="40" required autocomplete="off" value="${esc(t.nome)}"></label>
      ${camposConfig(T.config(t))}
      <p class="set-note set-err" id="ts-err" role="alert"></p>
      <button class="btn gold wide" type="submit">Salvar</button>
      <button class="linkbtn" type="button" data-ts="gerenciar">Voltar</button>
      <p class="legal">Quem já está na turma passa a ver as mudanças na hora. As mensagens antigas continuam.</p></form>`;
  } else {
    $("#tsheet-t").textContent="Suas turmas";
    tsb.innerHTML=`<ul class="ts-lista">${st.turmas.map(x=>{ const n=Object.keys(T.membros(x.id)).length;
      return `<li><div><b>${esc(x.nome)}</b><small>${n} ${n===1?"pessoa":"pessoas"}${x.dono===st.uid?" · você criou":""}</small></div>
        <div class="ts-row"><button class="btn" type="button" data-ts-abrir="${esc(x.id)}">Conversa</button><button class="btn" type="button" data-ts-conv="${esc(x.id)}">Convidar</button><button class="btn" type="button" data-ts-ger="${esc(x.id)}">Membros</button></div></li>`; }).join("")}</ul>
      <div class="ts-acts"><button class="btn gold wide" type="button" data-ts="criar">Criar nova turma</button></div>
      <p class="legal">Recebeu um convite? É só abrir o link que te mandaram.</p>`;
  }
  // foco no primeiro campo ou botão da vista nova
  if(!tsheet.hidden){ const f=tsb.querySelector("input:not([readonly]),button"); if(f) f.focus({preventScroll:true}); }
}
async function compartilhar(t){
  const link=T.linkConvite(t), texto=`Entra na turma "${t.nome}" na Galeria de Bolso: a gente comenta juntos uma obra de arte por dia.`;
  if(navigator.share){ try{ await navigator.share({title:"Galeria de Bolso",text:texto,url:link}); return; }catch(e){ if(e&&e.name==="AbortError") return; } }
  copiar(link);
}
function copiar(txt){
  const ok=()=>toast("Link copiado. É só colar na conversa."), falhou=()=>{ const i=$("#ts-link"); if(i){ i.select(); } toast("Copie o link do campo acima."); };
  try{ navigator.clipboard.writeText(txt).then(ok,falhou); }catch(e){ falhou(); }
}
tsheet.addEventListener("click",async e=>{
  if(e.target===tsheet||e.target.closest("[data-close]")){ GBAuth.closeSheet(tsheet); return; }
  const t=e.target, st=T.state(), cur=tsTid&&st.turmas.find(x=>x.id===tsTid);
  const ab=t.closest("[data-ts-abrir]"); if(ab){ const id=ab.dataset.tsAbrir; GBAuth.closeSheet(tsheet); GBNav.after(()=>abrirConversa(id)); return; }
  const cv_=t.closest("[data-ts-conv]"); if(cv_){ tsTid=cv_.dataset.tsConv; tsVista="convidar"; desenharTurmas(); return; }
  const gr=t.closest("[data-ts-ger]"); if(gr){ tsTid=gr.dataset.tsGer; tsVista="gerenciar"; desenharTurmas(); return; }
  const tir=t.closest("[data-ts-tirar]");
  if(tir&&cur){ const nome=(T.membros(cur.id)[tir.dataset.tsTirar]||{}).nome; if(!confirm(`Tirar ${nome} da turma?`)) return;
    const r=await T.remover(cur.id,tir.dataset.tsTirar); toast(r.ok?`${nome} saiu da turma`:erro(r)); return; }
  const b=t.closest("[data-ts]"); if(!b) return;
  const k=b.dataset.ts;
  if(k==="lista"||k==="criar"||k==="convidar"||k==="config"||k==="gerenciar"){ tsVista=k; desenharTurmas(); }
  else if(k==="compartilhar"&&cur) compartilhar(cur);
  else if(k==="copiar"&&cur) copiar(T.linkConvite(cur));
  else if(k==="novo-link"&&cur){ if(!confirm("Trocar o link de convite? O link antigo para de funcionar.")) return;
    const r=await T.novoConvite(cur.id); if(r.ok){ tsVista="convidar"; desenharTurmas(); toast("Link novo criado. O antigo não funciona mais."); } else toast(erro(r)); }
  else if(k==="apagar"&&cur){ if(!confirm(`Apagar a turma "${cur.nome}"? As mensagens e os votos de todos somem e isso não pode ser desfeito.`)) return;
    const r=await T.apagar(cur.id); if(r.ok){ tsVista="lista"; tsTid=null; desenharTurmas(); toast("Turma apagada"); } else toast(erro(r)); }
  else if(k==="sair"&&cur){ if(!confirm(`Sair da turma "${cur.nome}"? Suas mensagens continuam lá, sem o seu nome. Para voltar, você vai precisar de um convite novo.`)) return;
    const r=await T.sair(cur.id); if(r.ok){ tsVista="lista"; tsTid=null; desenharTurmas(); if(!$("#conversa").hidden&&cv.tid===cur.id) fecharConversa(); toast("Você saiu da turma"); } else toast(erro(r)); }
});
tsheet.addEventListener("change",e=>{
  if(e.target.name==="tema"){ const eps=$("#ts-eps"); if(eps) eps.hidden=e.target.value!=="epocas"; }
  if(e.target.name==="tema"||e.target.name==="ep"){ const err=$("#ts-err"); if(err) err.textContent=""; }
});
tsheet.addEventListener("submit",async e=>{
  e.preventDefault();
  const f=e.target, err=$("#ts-err");
  if(f.id==="ts-criar"){
    const r=await T.criar(f.nome.value,f.eu.value,lerConfig(f));
    if(!r.ok){ err.textContent=r.code==="vazio"?"Dê um nome para a turma e diga como ela vai te chamar.":erro(r); return; }
    tsTid=r.turma.id; tsVista="convidar"; desenharTurmas(); toast("Turma criada. Agora é só convidar.");
  } else if(f.id==="ts-config"&&tsTid){
    const r=await T.configurar(tsTid,{nome:f.nome.value,...lerConfig(f)});
    if(!r.ok){ err.textContent=r.code==="vazio"?"Dê um nome para a turma.":erro(r); return; }
    tsVista="gerenciar"; desenharTurmas(); toast("Configurações salvas");
  } else if(f.id==="ts-nome"&&tsTid){
    const r=await T.meuNomeNa(tsTid,f.eu.value); toast(r.ok?"Nome salvo":erro(r));
  }
});

/* ---------- convite (#turma=código) ---------- */
const tjoin=$("#tjoin"), tjb=$("#tj-body");
/* O código do convite fica só nesta aba (sobrevive ao login e a recarregar a página). */
const conv={get(){ try{ return sessionStorage.getItem("gb-convite"); }catch(e){ return null; } },
  set(v){ try{ v?sessionStorage.setItem("gb-convite",v):sessionStorage.removeItem("gb-convite"); }catch(e){} }};
function lerHash(){
  const m=(location.hash||"").match(/^#turma=([A-Za-z0-9]{16,32})$/); if(!m) return;
  conv.set(m[1]);
  // o convite abre na aba Turma; "voltar" leva para Hoje, como nas outras abas
  try{ history.replaceState(null,"","#hoje"); history.pushState({gbTab:true},"","#turma"); }catch(e){}
  GBViews.show("turma",{push:false,scroll:false});
  pendente();
}
/* Quem abre o link sem conta vai direto para o login; ao entrar, já cai dentro da turma
   (com o primeiro nome da conta, que dá para mudar em "Membros e convite"). */
let mostrando=false, manter=false, pediuLogin=null;
new MutationObserver(()=>{ if(!tjoin.hidden) return; mostrando=false; if(!manter) conv.set(null); manter=false; })
  .observe(tjoin,{attributes:true,attributeFilter:["hidden"]});
const NOTA_CONVITE="Você recebeu um convite para uma turma da Galeria de Bolso. Entre na sua conta e você já cai dentro da turma.";
async function pendente(){
  const cod=conv.get(); if(!cod||mostrando) return;
  const logado=GBCloud.state().signedIn, st=T.state();
  if(!logado){
    if(GBCloud.cached()&&!GBCloud.state().known) return;        // ainda confirmando a sessão
    if(pediuLogin===cod||!$("#welcome").hidden) return;
    pediuLogin=cod; GBAuth.open({nota:NOTA_CONVITE}); return;
  }
  if(!st.pronto) return;
  mostrando=true;
  const c=await T.convite(cod);
  if(!c.ok){ mostrarConvite(`<p class="set-note">${esc(erro(c))}</p><div class="ts-acts"><button class="btn wide" type="button" data-close>Fechar</button></div>`); return; }
  if(c.ja){ conv.set(null); mostrando=false; T.escolher(c.turma); irParaTurma(); toast(`Você já está na turma ${c.nome}`); return; }
  if(T.state().nomeSugerido){ await entrarNa(cod,T.state().nomeSugerido); return; }
  mostrarConvite(`<p class="tj-nome">${esc(c.nome)}</p>
    <form class="ts-form" id="tj-form" novalidate><label class="field"><span>Seu nome na turma</span><input name="eu" maxlength="40" required autocomplete="given-name"></label>
    <p class="set-note set-err" id="tj-err" role="alert"></p>
    <button class="btn gold wide" type="submit">Entrar na turma</button></form>
    <p class="legal">Só a turma vê o que você escreve. Seja gentil: mensagens ofensivas podem ser denunciadas e removidas.</p>`,"Entrar na turma");
  const i=tjb.querySelector("input"); if(i) i.focus({preventScroll:true});
}
function mostrarConvite(html,titulo="Convite para uma turma"){
  $("#tjoin-t").textContent=titulo; tjb.innerHTML=html;
  if(tjoin.hidden) GBAuth.openSheet(tjoin);
}
function irParaTurma(){ if(GBViews.current()!=="turma") GBViews.show("turma"); }
async function entrarNa(cod,nome){
  const r=await T.entrar(cod,nome);
  if(!r.ok){
    if(!tjoin.hidden&&$("#tj-err")){ $("#tj-err").textContent=r.code==="vazio"?"Diga como a turma vai te chamar.":erro(r); return; }
    mostrarConvite(`<p class="set-note">${esc(erro(r))}</p><div class="ts-acts"><button class="btn wide" type="button" data-close>Fechar</button></div>`); return;
  }
  if(!tjoin.hidden) GBAuth.closeSheet(tjoin); else { conv.set(null); mostrando=false; }
  irParaTurma();
  toast(`Bem-vindo à turma ${r.turma.nome}!`);
}
tjoin.addEventListener("click",e=>{
  if(e.target===tjoin||e.target.closest("[data-close]")){ GBAuth.closeSheet(tjoin); }
});
tjoin.addEventListener("submit",async e=>{
  e.preventDefault(); const cod=conv.get(); if(!cod) return;
  await entrarNa(cod,e.target.eu.value);
});
addEventListener("hashchange",lerHash);
lerHash(); renderHoje();

return {turmas:()=>abrirTurmas(),conversa:abrirConversa};
})();
