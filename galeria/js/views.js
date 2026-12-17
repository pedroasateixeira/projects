/* Navegação por telas, como num app: cada aba mostra uma tela inteira e não
   uma página longa. Hoje, Épocas, Turma, Acervo e Favoritas vêm da barra
   inferior (Artistas fica dentro do Acervo); Ajustes vem do menu do perfil.
   A cor da aba escolhida escorre como líquido de uma aba para a outra.
   Avisa as outras partes do app com o evento "gb:tela". Carregado depois de js/app.js. */
const GBViews=(()=>{
  const SCREENS={
    hoje:["hoje","quiz-sec","arquivo"],
    epocas:["salas"],
    turma:["turma"],
    acervo:["acervo"],
    favoritas:["favoritas"],
    ajustes:["ajustes"]
  };
  const ALIAS={salas:"epocas",artistas:"acervo"};   // âncora da seção -> nome da tela
  const ENTRY={hoje:"hoje",epocas:"salas",turma:"turma",acervo:"acervo",favoritas:"favoritas",ajustes:"ajustes"};
  const ALL=[...new Set(Object.values(SCREENS).flat())];

  const resolve=name=>{ const n=ALIAS[name]||name; return SCREENS[n]?n:null; };

  /* ---------- tinta líquida da barra ----------
     Uma gota vinho fica atrás da aba escolhida. Ao trocar de aba, a frente da gota corre até a
     aba nova enquanto a cauda ainda está na antiga (estica e afina), depois a cauda alcança a
     frente; uma gotinha vem atrás e se junta. O filtro SVG #liquido (desfoque + contraste)
     funde as formas, como líquido. Sem animação para quem pede menos movimento. */
  const bar=document.querySelector(".tabbar"), tinta=bar&&bar.querySelector(".tab-ink");
  const gota=tinta&&tinta.querySelector(".ink-m"), pingo=tinta&&tinta.querySelector(".ink-d");
  const calmo=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caixa=a=>({l:a.offsetLeft,w:a.offsetWidth});
  function pousar(a){ if(!gota||!a) return; const r=caixa(a); gota.style.left=r.l+"px"; gota.style.width=r.w+"px"; bar.classList.add("tinta"); }
  function escorrer(de,para){
    if(!gota||!para) return;
    if(!de||de===para||calmo()||!gota.animate||!bar.classList.contains("tinta")){ gota.getAnimations&&gota.getAnimations().forEach(x=>x.cancel()); pousar(para); return; }
    const cs=getComputedStyle(gota), A={l:parseFloat(cs.left),w:parseFloat(cs.width)}, B=caixa(para);   // parte de onde a gota está (mesmo no meio de outra troca)
    gota.getAnimations().forEach(x=>x.cancel()); pingo.getAnimations().forEach(x=>x.cancel());
    pousar(para);
    const dir=B.l>A.l?1:-1, dist=Math.abs(B.l-A.l), t=Math.min(560,340+dist*.45);
    // meio do caminho: a frente já chegou, a cauda recuou só um pouco
    const meio=dir>0?{l:A.l+A.w*.38,w:B.l+B.w-(A.l+A.w*.38)}:{l:B.l,w:A.l+A.w*.62-B.l};
    gota.animate([
      {left:A.l+"px",width:A.w+"px",transform:"scaleY(1)",easing:"cubic-bezier(.55,0,.75,.35)"},
      {left:meio.l+"px",width:meio.w+"px",transform:"scaleY(.74)",offset:.46,easing:"cubic-bezier(.2,.7,.25,1)"},
      {left:B.l+"px",width:B.w+"px",transform:"scaleY(1)"}
    ],{duration:t});
    // gotinha: segue a cauda; no meio do caminho se solta um pouco e volta a se juntar no fim
    const d=gota.offsetHeight*.56, k0=dir>0?A.l:A.l+A.w, km=dir>0?meio.l:meio.l+meio.w, k1=dir>0?B.l:B.l+B.w,
      x=(p,a,b)=>a+(b-a)*p-d/2, cb=B.l+B.w/2-d/2;
    pingo.style.width=pingo.style.height=d+"px"; pingo.style.marginTop=-d/2+"px";
    pingo.animate([
      {transform:`translateX(${A.l+A.w/2-d/2}px) scale(.3)`,opacity:0},
      {transform:`translateX(${x(.2,k0,km)+dir*d*.35}px) scale(1)`,opacity:1,offset:.28},
      {transform:`translateX(${x(.62,km,k1)-dir*d*.45}px) scale(.92)`,opacity:1,offset:.62},
      {transform:`translateX(${x(.93,km,k1)-dir*d*.2}px) scale(.7)`,opacity:1,offset:.84},
      {transform:`translateX(${cb}px) scale(.3)`,opacity:0}
    ],{duration:t,easing:"ease-in-out"});
  }
  addEventListener("resize",()=>pousar(bar&&bar.querySelector('a[aria-current="true"]')));
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>pousar(bar&&bar.querySelector('a[aria-current="true"]')));

  let current=null;
  const rolagem={};   /* como nos apps: cada aba lembra onde a pessoa parou; tocar na aba de novo volta ao topo */
  function show(name,{push=true,scroll=true}={}){
    const v=resolve(name); if(!v) return false;
    if(v!=="hoje"&&window.GALERIA&&GALERIA.ensure) GALERIA.ensure();   // monta as outras telas, se ainda não montou
    const antes=current; if(antes) rolagem[antes]=window.scrollY; current=v; document.body.dataset.view=v; document.documentElement.dataset.view=v;
    ALL.forEach(id=>{ const el=document.getElementById(id); if(el) el.hidden=!SCREENS[v].includes(id); });
    const foot=document.querySelector("footer"); if(foot) foot.hidden=v!=="ajustes";
    const de=bar&&bar.querySelector('a[aria-current="true"]');
    document.querySelectorAll(".tabbar a").forEach(a=>a.setAttribute("aria-current",a.getAttribute("href")==="#"+ENTRY[v]?"true":"false"));
    const para=bar&&bar.querySelector('a[aria-current="true"]');
    if(para){ if(v!==antes) escorrer(antes?de:null,para); }   // a mesma tela de novo (ex.: o "voltar" para Hoje) não corta a tinta
    else if(tinta) bar.classList.remove("tinta");   // Ajustes: nenhuma aba
    if(push) GBNav.after(()=>{ if(location.hash!=="#"+ENTRY[v]) history_(v); });
    if(scroll) window.scrollTo({top:v===antes?0:(rolagem[v]||0),behavior:"auto"});
    if(antes&&v!==antes&&!calmo()){   // a tela nova entra com um leve deslizar, em vez de "trocar de página"
      SCREENS[v].forEach(id=>{ const el=document.getElementById(id); if(el&&el.animate) el.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:220,easing:"cubic-bezier(.2,.7,.25,1)"}); });
    }
    if(antes&&v!==antes&&navigator.vibrate&&document.documentElement.classList.contains("app-instalado")) try{ navigator.vibrate(8); }catch(e){}
    document.dispatchEvent(new CustomEvent("gb:tela",{detail:{tela:v,antes,pedido:name}}));
    return true;
  }
  /* Hoje é a base. Ir de Hoje para outra aba cria uma entrada; trocar entre abas
     só substitui; voltar para Hoje desfaz. Assim o "voltar" leva para Hoje e depois sai. */
  function history_(v){
    const h="#"+ENTRY[v], tab=history.state&&history.state.gbTab;
    try{
      if(v==="hoje"){ if(tab) history.back(); else history.replaceState(null,"",h); }
      else if(tab) history.replaceState({gbTab:true},"",h);
      else history.pushState({gbTab:true},"",h);
    }catch(e){}
  }

  /* Quem chega por um link direto para outra aba (ex.: #acervo) ganha Hoje como base
     no histórico: o "voltar" e a aba Hoje levam para Hoje, como em quem abriu pelo início. */
  function baseHoje(){
    if(current==="hoje"||!current||(history.state&&history.state.gbTab)) return;
    try{ const h=location.hash; history.replaceState(null,"","#hoje"); history.pushState({gbTab:true},"",h); }catch(e){}
  }

  function route(){
    const h=(location.hash||"").slice(1);
    if(h.startsWith("obra-")){ if(!current) show("hoje",{push:false,scroll:false}); return; }   // o visualizador cuida da obra
    if(show(h,{push:false,scroll:false})) return;
    if(window.GALERIA&&GALERIA.PERIODS.some(p=>p.id===h)){ show("epocas",{push:false,scroll:false}); return; }
    show("hoje",{push:false,scroll:false});
  }

  /* Links internos (barra, marca, menus) trocam de tela sem recarregar. */
  document.addEventListener("click",e=>{
    const a=e.target.closest('a[href^="#"]'); if(!a) return;
    const h=a.getAttribute("href").slice(1); if(!resolve(h)) return;
    e.preventDefault(); show(h);
  });
  addEventListener("hashchange",route);
  route(); baseHoje();
  requestAnimationFrame(()=>document.documentElement.classList.remove("booting"));
  return {show,route,current:()=>current};
})();
