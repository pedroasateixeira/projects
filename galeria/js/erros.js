/* Erros do app: quando o servidor está ativo, cada erro inesperado vai para o
   registro de erros do Google Cloud (Error Reporting), para ser corrigido rápido.
   Vai só a mensagem, a pilha, a tela e a versão: nada de e-mail, nome ou conta.
   No máximo 5 por visita. */
(function(){
  "use strict";
  var VERSAO="1.1.1", fila=[], enviados=0, pronto=false;
  function enviar(m,s){
    if(enviados>=5||!m||m==="Script error.") return;
    if(!pronto){ if(fila.length<5) fila.push([m,s]); return; }
    if(typeof GB_SERVER==="undefined"||!GB_SERVER.ativo||!navigator.sendBeacon) return;
    enviados++;
    var corpo=JSON.stringify({m:String(m).slice(0,500),s:String(s||"").slice(0,4000),u:location.origin+location.pathname+location.hash,v:VERSAO});
    try{ navigator.sendBeacon(GB_SERVER.api+"/registrarErro",new Blob([corpo],{type:"text/plain"})); }catch(e){}
  }
  addEventListener("error",function(e){ if(e.message) enviar(e.message,(e.error&&e.error.stack)||(e.filename+":"+e.lineno+":"+e.colno)); });
  addEventListener("unhandledrejection",function(e){ var r=e.reason; enviar((r&&r.message)||String(r),r&&r.stack); });
  addEventListener("load",function(){ pronto=true; fila.splice(0).forEach(function(x){ enviar(x[0],x[1]); }); });
})();
