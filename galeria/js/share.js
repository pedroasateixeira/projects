/* Compartilhar uma obra: abre a folha de compartilhar do celular (WhatsApp,
   Instagram, mensagens...). Sem suporte, copia o link. O link abre direto na obra. */
const GBShare={
  /* Página própria da obra (o/<id>.html): mostra a prévia da obra no WhatsApp e nas redes. */
  link(id){ return location.origin+location.pathname.replace(/[^/]*$/,"")+"o/"+id+".html"; },
  text(w,artist){ return `${w.t} (${w.y}), ${deAutor(artist)}. Vi na Galeria de Bolso:`; },
  /* Resultado: "shared" | "cancel" | "copied" | "fail" */
  async share(w,artist){
    const url=this.link(w.id), text=this.text(w,artist);
    if(navigator.share){
      try{ await navigator.share({title:w.t,text,url}); return "shared"; }
      catch(e){ if(e&&e.name==="AbortError") return "cancel"; }
    }
    const full=text+" "+url;
    try{ await navigator.clipboard.writeText(full); return "copied"; }catch(e){}
    try{
      const ta=document.createElement("textarea"); ta.value=full; ta.style.cssText="position:fixed;top:0;left:0;opacity:0";
      document.body.append(ta); ta.select(); const ok=document.execCommand("copy"); ta.remove(); return ok?"copied":"fail";
    }catch(e){ return "fail"; }
  }
};
