/* Sequência: comemora os marcos (7, 14, 30... dias seguidos), avisa quando um congelamento
   salvou a sequência e conta quando a pessoa abre o app por um aviso (?av=mensagem).
   Carregado por último (usa GALERIA, GBAuth e GBNotify). */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const G=window.GALERIA, sq=G.sequencia, MARCOS=[7,14,30,50,100,200,365];

/* Aberto por um aviso: conta para o servidor aprender quais mensagens funcionam. */
/* (js/pwa.js já tirou o ?av= do endereço e guardou em GB_AV.) */
try{
  const av=window.GB_AV||new URLSearchParams(location.search).get("av");
  if(av&&/^[a-z]-[a-z0-9-]{1,30}$/.test(av)) GBNotify.abriu(av);
}catch(e){}

const sheet=$("#marco");
function livre(){ return $("#welcome").hidden&&!document.querySelector(".sheet:not([hidden]),.layer:not([hidden])")&&!$("#viewer:not([hidden])"); }
function quando(f,tentativas=10){ if(livre()) f(); else if(tentativas>0) setTimeout(()=>quando(f,tentativas-1),1500); }

if(sq.novoDia&&MARCOS.includes(sq.s)&&GBStore.get("gb-marco",0)!==sq.s){
  setTimeout(()=>quando(()=>{
    GBStore.set("gb-marco",sq.s);
    $("#marco-n").textContent=sq.s;
    $("#marco-t").textContent=`${sq.s} dias seguidos!`;
    $("#marco-p").textContent=(sq.s===7?"Uma semana inteira de arte.":sq.s===30?"Um mês inteiro de arte. Pouca gente chega aqui.":sq.s>=100?"Isso já é um hábito de colecionador.":"Você não para.")
      +(sq.s%7===0&&sq.gelo?" Você ganhou um congelamento 🧊: se pular um dia, a sequência continua.":"");
    GBAuth.openSheet(sheet);
  }),900);
} else if(sq.usou){
  setTimeout(()=>quando(()=>G.toast(`🧊 Um congelamento salvou sua sequência de ${sq.s} dias`)),900);
}
sheet.addEventListener("click",e=>{ if(e.target===sheet||e.target.closest("[data-close]")) GBAuth.closeSheet(sheet); });
})();
