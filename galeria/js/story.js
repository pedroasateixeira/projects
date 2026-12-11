/* Publicar no story: monta uma imagem 1080 × 1920 com a obra, uma explicação curta
   e a marca (seguindo o manual: Verde Museu, Bege Exposição, Cormorant Garamond e Manrope),
   mostra uma prévia e abre o compartilhar do celular com a imagem pronta.
   Fica fora das zonas do Instagram: ~270 px no topo e ~270 px na base ficam livres. */
const GBStory=(()=>{
  const W=1080, H=1920, M=88;                 // largura, altura, margem
  const C={verde:"#14251F",bege:"#E9E0CF",vinho:"#6E2438",salvia:"#879487",dourado:"#B89A5A"};
  const SERIF='"Cormorant Garamond","Cormorant",Garamond,"Times New Roman",serif';
  const SANS='Manrope,"Jost","Segoe UI",system-ui,sans-serif';
  const SITE="pedroasateixeira.github.io/projects/galeria";

  const loadImg=(src,cors)=>new Promise((ok,fail)=>{ const i=new Image(); if(cors) i.crossOrigin="anonymous"; i.onload=()=>ok(i); i.onerror=fail; i.src=src; });
  const tint=(img,color,w)=>{ const h=Math.round(w*img.height/img.width), c=document.createElement("canvas"); c.width=w; c.height=h; const g=c.getContext("2d"); g.drawImage(img,0,0,w,h); g.globalCompositeOperation="source-in"; g.fillStyle=color; g.fillRect(0,0,w,h); return c; };
  function wrap(g,text,maxW,maxLines){
    const words=text.split(/\s+/), lines=[]; let cur="";
    for(const w of words){ const t=cur?cur+" "+w:w; if(g.measureText(t).width>maxW&&cur){ lines.push(cur); cur=w; } else cur=t; }
    if(cur) lines.push(cur);
    if(lines.length>maxLines){ lines.length=maxLines; let l=lines[maxLines-1].replace(/[\s,;:.]+$/,""); while(g.measureText(l+"…").width>maxW) l=l.slice(0,l.lastIndexOf(" ")); lines[maxLines-1]=l+"…"; }
    return lines;
  }
  async function fonts(){
    try{ await Promise.all(['500 72px "Cormorant Garamond"','italic 500 44px "Cormorant Garamond"','600 26px Manrope','500 30px Manrope'].map(f=>document.fonts.load(f))); }catch(e){}
  }
  /* Primeira imagem que carrega com CORS (necessário para o canvas poder exportar). */
  async function artwork(w,dep){
    try{ for(const u of await dep.imageUrls(w)){ try{ return {img:await loadImg(u,true),credit:"Imagem: Wikimedia Commons"}; }catch(e){} } }catch(e){}
    const cv=document.createElement("canvas"); cv.width=904; cv.height=620; dep.drawStudy(cv,w);
    return {img:cv,credit:"Estudo de cores inspirado na obra"};
  }

  async function render(w,dep){
    await fonts();
    const [logo,art]=await Promise.all([loadImg("img/logo.png"),artwork(w,dep)]);
    const cv=document.createElement("canvas"); cv.width=W; cv.height=H; const g=cv.getContext("2d");
    const ls=(px)=>{ if("letterSpacing" in g) g.letterSpacing=px+"px"; };
    g.fillStyle=C.verde; g.fillRect(0,0,W,H);

    // topo: marca à esquerda, assinatura à direita
    const LW=190, lg=tint(logo,C.bege,LW), top=270;
    g.drawImage(lg,M,top);
    g.textAlign="right"; g.textBaseline="alphabetic"; g.fillStyle=C.dourado; g.font=`italic 500 46px ${SERIF}`; ls(0);
    g.fillText("Uma obra por dia.",W-M,top+lg.height);
    g.fillStyle=C.salvia; g.font=`600 24px ${SANS}`; ls(5); g.fillText("OBRA DO DIA",W-M,top+lg.height-62); ls(0);

    // bloco de texto, de baixo para cima
    g.textAlign="left"; const maxW=W-2*M, bottom=1600;
    g.font=`500 72px ${SERIF}`; const title=wrap(g,w.t,maxW,2);
    g.font=`italic 500 44px ${SERIF}`; const about=wrap(g,w.about,maxW,5);
    const tH=title.length*80, aH=about.length*58;
    const total=tH+14+38+44+4+34+aH;
    let y=bottom-total;
    const textTop=y;

    // obra: ocupa o espaço entre a marca e o texto
    const artTop=top+lg.height+60, artBottom=textTop-64, boxW=maxW, boxH=Math.min(780,artBottom-artTop);
    const iw=art.img.width||art.img.naturalWidth, ih=art.img.height||art.img.naturalHeight;
    const s=Math.min(boxW/iw,boxH/ih), dw=Math.round(iw*s), dh=Math.round(ih*s);
    const dx=Math.round((W-dw)/2), dy=Math.round(artTop+(boxH-dh)/2);
    g.save(); g.shadowColor="rgba(0,0,0,.5)"; g.shadowBlur=60; g.shadowOffsetY=18; g.fillStyle="#000"; g.fillRect(dx,dy,dw,dh); g.restore();
    g.drawImage(art.img,dx,dy,dw,dh);

    // título, ficha e explicação
    g.fillStyle=C.bege; g.font=`500 72px ${SERIF}`;
    title.forEach((l,i)=>g.fillText(l,M,y+66+i*80)); y+=tH+14;
    g.fillStyle=C.salvia; g.font=`500 30px ${SANS}`;
    g.fillText(`${dep.artist.name} · ${w.y}`,M,y+28); y+=38+44;
    g.fillStyle=C.vinho; g.fillRect(M,y-30,120,4); y+=4+34-30+30;
    g.fillStyle=C.bege; g.font=`italic 500 44px ${SERIF}`;
    about.forEach((l,i)=>g.fillText(l,M,y+i*58));

    // rodapé discreto: museu, crédito da imagem e endereço
    g.fillStyle=C.salvia; g.font=`500 22px ${SANS}`; g.textAlign="left";
    g.fillText(`${w.mus}, ${w.city}`,M,1640);
    g.fillText(art.credit,M,1676);
    g.textAlign="right"; g.fillText(SITE,W-M,1676);
    return cv;
  }

  /* ---------- Folha de prévia ---------- */
  const $=s=>document.querySelector(s);
  let url=null, file=null, opener=null;
  function close(){ const s=$("#story"); if(s.hidden) return; s.hidden=true; document.body.classList.remove("lock"); if(url){ URL.revokeObjectURL(url); url=null; } file=null; if(opener) opener.focus({preventScroll:true}); }
  function save(){
    if(!file) return false;
    const a=document.createElement("a"); a.href=URL.createObjectURL(file); a.download=file.name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000); return true;
  }
  async function open(w,dep){
    const s=$("#story"), img=$("#story-img"), st=$("#story-status"), bs=$("#story-share"), bd=$("#story-save");
    opener=document.activeElement; s.hidden=false; document.body.classList.add("lock");
    img.hidden=true; bs.disabled=bd.disabled=true; st.textContent="Preparando a imagem..."; $("#story-close").focus({preventScroll:true});
    s.dataset.work=w.id;
    try{
      const cv=await render(w,dep);
      const blob=await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error("blob")),"image/jpeg",.92));
      if(s.hidden||s.dataset.work!==w.id) return;
      file=new File([blob],`galeria-de-bolso-${w.id}.jpg`,{type:"image/jpeg"});
      if(url) URL.revokeObjectURL(url);
      url=URL.createObjectURL(blob); img.src=url; img.alt=`Story com a obra ${w.t}, de ${dep.artist.name}`; img.hidden=false;
      bs.disabled=bd.disabled=false; st.textContent="Toque em Compartilhar e escolha Stories no Instagram.";
      bs.dataset.id=w.id;
    }catch(e){ st.textContent="Não foi possível montar a imagem agora. Tente de novo."; }
  }
  async function share(w,dep){
    if(!file) return;
    const text=`${w.t}, de ${dep.artist.name}. Uma obra por dia na Galeria de Bolso.\n${location.origin+location.pathname}#obra-${w.id}`;
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file],title:w.t,text}); return; }
      catch(e){ if(e&&e.name==="AbortError") return; }
    }
    if(save()) dep.toast("Imagem salva. Abra o Instagram e escolha em Stories.");
  }

  /* Liga os botões uma vez; `dep` vem do app (js/app.js). */
  function bind(getDep){
    $("#story-close").addEventListener("click",close);
    $("#story").addEventListener("click",e=>{ if(e.target.id==="story") close(); });
    addEventListener("keydown",e=>{ if(e.key==="Escape"&&!$("#story").hidden){ e.stopPropagation(); close(); } },true);
    $("#story-save").addEventListener("click",()=>{ if(save()) getDep().toast("Imagem salva na galeria do celular"); });
    $("#story-share").addEventListener("click",()=>{ const d=getDep(); share(d.W[$("#story").dataset.work],d); });
  }
  return {open,bind,render};
})();
