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
    try{ for(const u of await dep.imageUrls(w)){ try{ return {img:await loadImg(u,true),credit:typeof OWN_IMG!=="undefined"&&OWN_IMG[w.id]?"Imagem: "+OWN_IMG[w.id].cr:"Imagem: Wikimedia Commons"}; }catch(e){} } }catch(e){}
    const cv=document.createElement("canvas"); cv.width=904; cv.height=620; dep.drawStudy(cv,w);
    return {img:cv,credit:"Estudo de cores inspirado na obra"};
  }

  /* Capa em tela cheia, com um cartão de vidro (blur, véu translúcido e borda
     de luz) onde ficam a explicação e uma curiosidade da obra. */
  function roundRect(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
  async function render(w,dep){
    await fonts();
    const [logo,art]=await Promise.all([loadImg("img/logo.png"),artwork(w,dep)]);
    const iw=art.img.width||art.img.naturalWidth, ih=art.img.height||art.img.naturalHeight;

    // fundo: a obra cobrindo a tela inteira, com véus para o texto e a marca
    const bg=document.createElement("canvas"); bg.width=W; bg.height=H; const bgc=bg.getContext("2d");
    const s=Math.max(W/iw,H/ih), dw=iw*s, dh=ih*s;
    bgc.drawImage(art.img,(W-dw)/2,(H-dh)/2,dw,dh);
    const vb=bgc.createLinearGradient(0,0,0,H); vb.addColorStop(0,"rgba(20,37,31,.55)"); vb.addColorStop(.42,"rgba(20,37,31,0)"); vb.addColorStop(1,"rgba(20,37,31,.25)"); bgc.fillStyle=vb; bgc.fillRect(0,0,W,H);

    const cv=document.createElement("canvas"); cv.width=W; cv.height=H; const g=cv.getContext("2d");
    const ls=px=>{ if("letterSpacing" in g) g.letterSpacing=px+"px"; };
    g.drawImage(bg,0,0);

    // topo: marca e rótulo
    const lg=tint(logo,C.bege,150); g.drawImage(lg,M,150);
    g.textAlign="right"; g.fillStyle=C.dourado; g.font=`600 24px ${SANS}`; ls(5); g.fillText("OBRA DO DIA",W-M,190); ls(0);

    // medidas do texto (a fonte já está carregada)
    const PAD=56, TW=W-2*64-2*PAD, CARD_X=64, CARD_W=W-128, CARD_BOTTOM=1640;
    g.textAlign="left";
    g.font=`600 58px ${SERIF}`; const title=wrap(g,w.t,TW,2);
    g.font=`500 31px ${SANS}`; const about=wrap(g,w.about,TW,4);
    const curio=(w.facts&&w.facts[0])||"";
    g.font=`italic 500 42px ${SERIF}`; const curioLines=curio?wrap(g,curio,TW,3):[];
    const H_TITLE=title.length*66, H_META=34, H_ABOUT=about.length*46, H_CURIO=curioLines.length*52;
    const innerH=H_TITLE+14+H_META+36+H_ABOUT+(curioLines.length?40+30+14+H_CURIO:0)+36+24;
    const CARD_H=innerH+2*PAD, CARD_Y=CARD_BOTTOM-CARD_H;

    // cartão de vidro: borra o fundo por baixo, tinge de verde e acende a borda
    g.save(); roundRect(g,CARD_X,CARD_Y,CARD_W,CARD_H,56); g.clip();
    g.filter="blur(34px)"; g.drawImage(bg,0,0); g.filter="none";
    g.fillStyle="rgba(27,47,40,.58)"; g.fillRect(CARD_X,CARD_Y,CARD_W,CARD_H);
    const hl=g.createLinearGradient(CARD_X,CARD_Y,CARD_X+CARD_W*.6,CARD_Y+CARD_H*.5); hl.addColorStop(0,"rgba(233,224,207,.22)"); hl.addColorStop(1,"rgba(233,224,207,0)"); g.fillStyle=hl; g.fillRect(CARD_X,CARD_Y,CARD_W,CARD_H);
    g.restore();
    roundRect(g,CARD_X,CARD_Y,CARD_W,CARD_H,56); g.strokeStyle="rgba(233,224,207,.38)"; g.lineWidth=2.5; g.stroke();

    // conteúdo do cartão
    let y=CARD_Y+PAD;
    g.fillStyle=C.bege; g.font=`600 58px ${SERIF}`;
    title.forEach((l,i)=>g.fillText(l,CARD_X+PAD,y+50+i*66)); y+=H_TITLE+14;
    g.fillStyle=C.salvia; g.font=`500 26px ${SANS}`;
    g.fillText(`${dep.artist.name} · ${w.y}`,CARD_X+PAD,y+26); y+=H_META+36;
    g.fillStyle=C.bege; g.font=`500 31px ${SANS}`;
    about.forEach((l,i)=>g.fillText(l,CARD_X+PAD,y+i*46+24)); y+=H_ABOUT;
    if(curioLines.length){
      y+=40; g.fillStyle=C.dourado; g.font=`600 22px ${SANS}`; ls(5); g.fillText("VOCÊ SABIA?",CARD_X+PAD,y+22); ls(0); y+=30+14;
      g.fillStyle=C.bege; g.font=`italic 500 42px ${SERIF}`;
      curioLines.forEach((l,i)=>g.fillText(l,CARD_X+PAD,y+i*52+36));
    }
    // rodapé do cartão: crédito e endereço
    g.fillStyle=C.salvia; g.font=`500 20px ${SANS}`;
    g.fillText(`${w.mus}, ${w.city} · ${art.credit}`,CARD_X+PAD,CARD_BOTTOM-PAD-4);
    return cv;
  }

  /* ---------- Folha de prévia ---------- */
  const $=s=>document.querySelector(s);
  let url=null, file=null, opener=null;
  function close(o){ const s=$("#story"); if(s.hidden) return; s.hidden=true; document.body.classList.remove("lock");
    if(!(o&&o.fromHistory)&&typeof GBNav!=="undefined") GBNav.closed("story"); if(url){ URL.revokeObjectURL(url); url=null; } file=null; if(opener) opener.focus({preventScroll:true}); }
  function save(){
    if(!file) return false;
    const a=document.createElement("a"); a.href=URL.createObjectURL(file); a.download=file.name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),3000); return true;
  }
  async function open(w,dep){
    const s=$("#story"), img=$("#story-img"), st=$("#story-status"), bs=$("#story-share"), bd=$("#story-save");
    opener=document.activeElement; s.hidden=false; document.body.classList.add("lock");
    if(typeof GBNav!=="undefined") GBNav.open("story",close);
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
    $("#story-close").addEventListener("click",()=>close());
    $("#story").addEventListener("click",e=>{ if(e.target.id==="story") close(); });
    addEventListener("keydown",e=>{ if(e.key==="Escape"&&!$("#story").hidden){ e.stopPropagation(); close(); } },true);
    $("#story-save").addEventListener("click",()=>{ if(save()) getDep().toast("Imagem salva na galeria do celular"); });
    $("#story-share").addEventListener("click",()=>{ const d=getDep(); share(d.W[$("#story").dataset.work],d); });
  }
  return {open,bind,render};
})();
