/* Navegação por telas, como num app: cada aba mostra uma tela inteira e não
   uma página longa. Hoje, Épocas, Artistas, Acervo e Favoritas vêm da barra
   inferior; Ajustes vem do menu do perfil. Carregado depois de js/app.js. */
const GBViews=(()=>{
  const SCREENS={
    hoje:["hoje","turma-sec","quiz-sec","arquivo"],
    epocas:["salas"],
    artistas:["artistas"],
    acervo:["acervo"],
    favoritas:["favoritas"],
    ajustes:["ajustes"]
  };
  const ALIAS={salas:"epocas"};                     // âncora da seção -> nome da tela
  const ENTRY={hoje:"hoje",epocas:"salas",artistas:"artistas",acervo:"acervo",favoritas:"favoritas",ajustes:"ajustes"};
  const ALL=[...new Set(Object.values(SCREENS).flat())];

  const resolve=name=>{ const n=ALIAS[name]||name; return SCREENS[n]?n:null; };

  let current=null;
  function show(name,{push=true,scroll=true}={}){
    const v=resolve(name); if(!v) return false;
    if(v!=="hoje"&&window.GALERIA&&GALERIA.ensure) GALERIA.ensure();   // monta as outras telas, se ainda não montou
    current=v; document.body.dataset.view=v; document.documentElement.dataset.view=v;
    ALL.forEach(id=>{ const el=document.getElementById(id); if(el) el.hidden=!SCREENS[v].includes(id); });
    const foot=document.querySelector("footer"); if(foot) foot.hidden=v!=="ajustes";
    document.querySelectorAll(".tabbar a").forEach(a=>a.setAttribute("aria-current",a.getAttribute("href")==="#"+ENTRY[v]?"true":"false"));
    if(push) GBNav.after(()=>{ if(location.hash!=="#"+ENTRY[v]) history_(v); });
    if(scroll) window.scrollTo({top:0,behavior:"auto"});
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
