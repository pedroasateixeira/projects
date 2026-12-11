/* Páginas de compartilhamento (o/<id>.html): leva direto para a obra dentro do app,
   substituindo a página no histórico (o "voltar" não cai de novo aqui). */
(function(){ var id=document.documentElement.getAttribute("data-obra"); if(id) location.replace("../#obra-"+encodeURIComponent(id)); })();
