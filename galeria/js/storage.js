/* Guarda dados no aparelho (localStorage). Todo o app lê e grava por aqui.
   Quem quiser saber de uma mudança (como js/cloud.js, que sincroniza as favoritas
   com a conta) se inscreve com GBStore.on(chave, função). */
const GBStore=(()=>{
  const listeners={};
  return {
    get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
    set(k,v){
      try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){}
      (listeners[k]||[]).forEach(f=>{ try{ f(v); }catch(e){} });
    },
    on(k,f){ (listeners[k]=listeners[k]||[]).push(f); }
  };
})();
