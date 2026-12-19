/* Celular com "Site para computador" ligado no Chrome: a página é desenhada com ~980px de largura
   e tudo fica miúdo, com o layout de computador. O app nunca deve aparecer assim num celular.
   Aqui ele percebe isso, aplica um zoom que devolve a largura real da tela e marca <html class="celular">,
   para o CSS usar as regras de tela estreita (as media queries continuam vendo os 980px).
   Roda no <head>, antes de qualquer coisa aparecer. */
(function(){
  var d=document.documentElement;
  function ajustar(){
    var tela=screen.width||0, menor=Math.min(screen.width||0,screen.height||0);
    var toque=(navigator.maxTouchPoints||0)>0;
    var antes=d.style.zoom; d.style.zoom="";
    var larg=d.clientWidth||window.innerWidth||0;
    if(toque&&menor>0&&menor<=600&&tela>0&&larg>tela*1.15){
      d.style.zoom=String(larg/tela);
      d.classList.add("celular");
    }else{
      d.classList.remove("celular");
      if(antes) d.style.zoom="";
    }
  }
  ajustar();
  window.addEventListener("orientationchange",function(){ setTimeout(ajustar,300); });
  window.addEventListener("resize",function(){ clearTimeout(ajustar.t); ajustar.t=setTimeout(ajustar,150); });
  /* Aberto como app (Play Store ou instalado): marca <html class="app-instalado"> antes de desenhar,
     para o CSS tirar comportamentos de página (selecionar texto, menu de toque longo, puxar para recarregar).
     O ?origem=app só vem na primeira tela, então fica guardado na sessão. */
  try{
    var app=matchMedia("(display-mode: standalone)").matches||/[?&]origem=app\b/.test(location.search)||
      document.referrer.indexOf("android-app://")===0||sessionStorage.getItem("gb-app")==="1";
    if(app){
      d.classList.add("app-instalado"); sessionStorage.setItem("gb-app","1");
      /* toque longo num link ou imagem não abre o menu do navegador ("abrir em nova guia", "baixar imagem");
         campos de texto continuam com copiar e colar, e a conversa da turma tem o próprio menu */
      document.addEventListener("contextmenu",function(e){
        var t=e.target; if(t&&t.closest&&t.closest("input,textarea,select,[contenteditable=true],.doc-body")) return;
        e.preventDefault();
      });
    }
  }catch(e){}
  /* Diagnóstico para quem testa o app Android: no fim dos Ajustes aparece qual app abriu a página
     (o Chrome informa "android-app://<pacote>" na primeira tela) e se ela abriu em tela cheia
     (site verificado pelo Android) ou com a barra do navegador (verificação falhou). Só aparece quando
     a página veio de um app; no navegador comum não aparece nada. */
  try{
    var pac=(document.referrer.match(/^android-app:\/\/([^\/?#]+)/)||[])[1];
    if(pac) sessionStorage.setItem("gb-app-pacote",pac); else pac=sessionStorage.getItem("gb-app-pacote");
    if(pac) document.addEventListener("DOMContentLoaded",function(){
      var el=document.getElementById("app-info"); if(!el) return;
      var cheia=matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||matchMedia("(display-mode: minimal-ui)").matches;
      el.textContent="App Android "+pac+" · "+(cheia?"tela cheia ✓":"com a barra do navegador (site não verificado)");
      el.hidden=false;
    });
  }catch(e){}
  /* Fator de zoom em uso: quem posiciona algo com coordenadas da tela divide por ele. */
  window.GBZoom=function(){ return parseFloat(d.style.zoom)||1; };
})();
