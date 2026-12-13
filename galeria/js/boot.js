/* Roda antes de a página aparecer: escolhe a tela inicial pelo endereço e decide se a
   tela de boas-vindas aparece, para nada "pular" no primeiro quadro. Precisa ser pequeno. */
(function(){
  var d=document.documentElement, h=(location.hash||"").slice(1);
  var M={hoje:"hoje",salas:"epocas",epocas:"epocas",turma:"turma",artistas:"acervo",acervo:"acervo",favoritas:"favoritas",ajustes:"ajustes"};
  d.setAttribute("data-view",M[h]||(/^turma=/.test(h)?"turma":"hoje"));   // #turma=<código>: convite
  /* O conteúdo só aparece quando o app terminou de montar a tela (sem saltos de layout). */
  d.classList.add("booting"); setTimeout(function(){ d.classList.remove("booting"); },3000);
  try{ if(!localStorage.getItem("gb-welcome")&&!JSON.parse(localStorage.getItem("gb-account")||"null")&&!h) d.classList.add("first-run"); }catch(e){}
})();
