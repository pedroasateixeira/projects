/* Registra o service worker (modo offline e aviso diário), avisa quando há uma
   versão nova do app e guarda de onde a pessoa veio (para medir as campanhas). */
const GBSW=("serviceWorker" in navigator && location.protocol!=="file:")
  ? new Promise(res=>addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(res,()=>res(null))))
  : Promise.resolve(null);

/* Versão nova: o service worker novo assume sozinho; a página oferece recarregar. */
if("serviceWorker" in navigator && navigator.serviceWorker.controller){
  let shown=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(shown) return; shown=true;
    const b=document.createElement("div"); b.className="update-bar"; b.setAttribute("role","status");
    b.innerHTML='<span>Nova versão da Galeria disponível.</span><button type="button" class="btn gold">Atualizar</button>';
    b.querySelector("button").addEventListener("click",()=>location.reload());
    document.body.append(b);
  });
}

/* Origem da visita (?origem=, ?ref= ou ?utm_source=): guardada uma vez, vai junto do cadastro. */
(()=>{
  try{
    const q=new URLSearchParams(location.search), src=q.get("utm_source")||q.get("ref")||q.get("origem");
    if(src&&!localStorage.getItem("gb-source")) localStorage.setItem("gb-source",JSON.stringify(src.replace(/[^\w.-]/g,"").slice(0,40)));
    window.GB_AV=q.get("av");                 // aberto por um aviso (js/marcos.js conta)
    if(q.toString()) history.replaceState(history.state,"",location.pathname+location.hash);   // endereço limpo
  }catch(e){}
})();
