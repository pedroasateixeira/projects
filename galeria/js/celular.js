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
  /* Fator de zoom em uso: quem posiciona algo com coordenadas da tela divide por ele. */
  window.GBZoom=function(){ return parseFloat(d.style.zoom)||1; };
})();
