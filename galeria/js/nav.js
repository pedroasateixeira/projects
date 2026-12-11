/* Histórico de navegação, como num app: o botão "voltar" do Android (e o gesto
   de voltar do navegador) fecha primeiro o que estiver aberto por cima
   (obra, story, menu, login) e depois volta para a aba Hoje. Só então sai do app.

   Cada camada aberta empilha uma entrada no histórico. Fechar pelo botão da tela
   desfaz essa entrada; fechar pelo "voltar" chama o close da camada.
   Carregado antes de js/app.js e js/views.js. */
const GBNav=(()=>{
  try{ history.scrollRestoration="manual"; }catch(e){}   // cada tela cuida da própria rolagem
  const stack=[];               // camadas abertas: {name, close}
  let pendingBacks=0;           // history.back() pedidos por nós e ainda não processados
  const queue=[];               // ações que esperam o histórico assentar

  const settle=()=>{ while(!pendingBacks&&queue.length) queue.shift()(); };
  const top=()=>stack[stack.length-1];

  /* Abre uma camada. hash opcional (ex.: "#obra-mona-lisa") para links e recarga. */
  function open(name,close,hash){
    const run=()=>{
      const t=top();
      if(t&&t.name===name){ t.close=close; if(hash) try{ history.replaceState(history.state,"",hash); }catch(e){} return; }
      stack.push({name,close});
      try{ history.pushState({gbLayer:name,depth:stack.length},"",hash||location.href); }catch(e){}
    };
    pendingBacks?queue.push(run):run();
  }
  /* Troca o hash da camada aberta (ex.: próxima obra), sem nova entrada. */
  function replace(hash){ try{ history.replaceState(history.state,"",hash); }catch(e){} }
  /* A camada foi fechada pela própria tela: tira a entrada do histórico. */
  function closed(name){
    const i=stack.map(s=>s.name).lastIndexOf(name); if(i<0) return;
    const n=stack.length-i; stack.splice(i);
    pendingBacks++; history.go(-n);
  }
  /* Executa depois que os "voltar" pendentes terminarem (evita corrida com pushState). */
  function after(fn){ pendingBacks?queue.push(fn):fn(); }

  addEventListener("popstate",()=>{
    if(pendingBacks){ pendingBacks--; settle(); return; }
    const t=stack.pop();
    if(t) t.close({fromHistory:true});
  });

  return {open,replace,closed,after,isOpen:name=>stack.some(s=>s.name===name),depth:()=>stack.length};
})();
