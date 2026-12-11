/* Navegação por telas, como num app: cada aba mostra uma tela inteira e não
   uma página longa. Hoje, Épocas, Artistas, Acervo e Favoritas vêm da barra
   inferior; Ajustes vem do menu do perfil. Carregado depois de js/app.js. */
const GBViews=(()=>{
  const SCREENS={
    hoje:["hoje","quiz-sec","arquivo"],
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

  function show(name,{push=true,scroll=true}={}){
    const v=resolve(name); if(!v) return false;
    ALL.forEach(id=>{ const el=document.getElementById(id); if(el) el.hidden=!SCREENS[v].includes(id); });
    const foot=document.querySelector("footer"); if(foot) foot.hidden=v!=="ajustes";
    document.querySelectorAll(".tabbar a").forEach(a=>a.setAttribute("aria-current",a.getAttribute("href")==="#"+ENTRY[v]?"true":"false"));
    if(push&&location.hash!=="#"+ENTRY[v]) try{ history.replaceState(null,"","#"+ENTRY[v]); }catch(e){}
    if(scroll) window.scrollTo({top:0,behavior:"auto"});
    return true;
  }

  function route(){
    const h=(location.hash||"").slice(1);
    if(h.startsWith("obra-")) return;                // link de obra: o visualizador cuida disso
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
  route();
  return {show,route};
})();
