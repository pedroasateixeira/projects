/* Guarda dados no aparelho (localStorage). Todo o app lê e grava por aqui.
   Se um dia houver login e banco de dados online, é este arquivo que passa a
   sincronizar com a nuvem; o resto do app não precisa mudar. */
const GBStore={
  get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
};
