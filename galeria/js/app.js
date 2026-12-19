(function(){
"use strict";
/* ============ utilidades ============ */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const norm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const motionOK=!matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer=matchMedia("(pointer: fine)").matches;
const store=GBStore;
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),2600); }
function hexRGB(h){ const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function rgba(h,a){ const [r,g,b]=hexRGB(h); return `rgba(${r},${g},${b},${a})`; }
function lum(h){ const c=hexRGB(h).map(v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }); return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
function mix(h1,h2,t){ const a=hexRGB(h1),b=hexRGB(h2); return "#"+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,"0")).join(""); }
const ICON={
  seal:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/></svg>',
  copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>',
  out:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="6" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="m8 11 8-4M8 13l8 4"/></svg>',
  story:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><circle cx="12" cy="12" r="3.2"/><path d="M10 5.5h4"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m15 5-7 7 7 7"/></svg>',
  next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 5 7 7-7 7"/></svg>',
};

/* ============ dados ============ */
const PER=Object.fromEntries(PERIODS.map(p=>[p.id,p]));
const W=Object.fromEntries(WORKS.map(w=>[w.id,w]));
const BY_YEAR=WORKS.slice().sort((a,b)=>a.yr-b.yr);
const THEMES=["retrato","paisagem","religião","mitologia","história","vida cotidiana","alegoria","natureza-morta","animais","abstração"];
PERIODS.forEach(p=>{ p.wallD=mix(p.wall,"#0b100d",lum(p.wall)>.35?.68:.5); p.ink=lum(p.wall)>.3?"#1f1b16":"#f3ece0"; p.inkD="#efe6d6"; });
function artistOf(w){ return ARTISTS[w.a]; }
function frameKind(w){ return ["impressionismo","posimp","realismo"].includes(w.p)?"f-wood":w.p==="modernismo"?"f-black":"f-gold"; }
function setWall(el,p){ el.style.setProperty("--wall-l",p.wall); el.style.setProperty("--wall-d",p.wallD); el.style.setProperty("--wall-ink-l",p.ink); el.style.setProperty("--wall-ink-d",p.inkD); }

/* ============ datas e obra do dia ============ */
const now=new Date();
const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const TODAY=dayNum(now);
const POOL=DAILY_POOL;
const fmtLong=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long"});
const fmtShort=new Intl.DateTimeFormat("pt-BR",{weekday:"short",day:"numeric",month:"short"});
/* Sequência: dias seguidos com o app aberto.
   Congelamento: a cada 7 dias seguidos a pessoa ganha 1 (guarda no máximo 2). Se ela pula
   exatamente um dia, um congelamento cobre esse dia e a sequência continua. */
const GELO_MAX=2;
function streak(){
  const v=new Set(store.get("gb-visits",[])), cob=new Set(store.get("gb-gelo-dias",[]));
  const tem=n=>v.has(n)||cob.has(n), novoDia=!v.has(TODAY);
  let gelo=Math.min(GELO_MAX,Math.max(0,store.get("gb-gelo",0)|0)), usou=false;
  if(novoDia&&!tem(TODAY-1)&&tem(TODAY-2)&&gelo>0){ gelo--; cob.add(TODAY-1); usou=true; }
  v.add(TODAY);
  let s=0; while(tem(TODAY-s)) s++;
  if(novoDia&&s>0&&s%7===0&&gelo<GELO_MAX) gelo++;
  const recentes=set=>[...set].filter(n=>TODAY-n<400).sort((a,b)=>a-b);
  store.set("gb-visits",recentes(v)); store.set("gb-gelo-dias",recentes(cob)); store.set("gb-gelo",gelo);
  return {s,gelo,usou,novoDia};
}

/* ============ favoritas ============ */
let FAV=new Set(store.get("gb-favs",[]));
/* Atualiza os botões "Guardar obra" já desenhados (todos, ou só os de uma obra). */
function paintFavButtons(id){ document.querySelectorAll(id?`[data-fav="${id}"]`:"[data-fav]").forEach(b=>{ const on=FAV.has(b.dataset.fav); b.setAttribute("aria-pressed",on); const t=b.querySelector(".fav-t"); if(t) t.textContent=on?"Obra guardada":"Guardar obra"; }); }
function toggleFav(id){ if(FAV.has(id)) FAV.delete(id); else FAV.add(id); store.set("gb-favs",[...FAV]); renderFavs(); paintFavButtons(id); return FAV.has(id); }

/* ============ imagens (Wikipédia / Wikimedia Commons) ============
   Tamanhos sempre nos degraus padrão do Wikimedia (500 e 960 px): tamanhos fora
   do padrão costumam ser recusados pelo servidor de miniaturas. */
const IMG=store.get("gb-img-v2",{});
Object.keys(IMG).forEach(k=>{ if(!IMG[k]) delete IMG[k]; });   // versões antigas gravavam "sem imagem" para sempre
let IMG_BLOCKED=false, IMG_OK=false, IMG_FAILS=0;
const imgRetry=new Set();      // molduras que ficaram sem imagem por falta de rede
/* Sem rede: mostra o estudo de cor e tenta de novo quando a conexão voltar.
   Com rede e 3 falhas seguidas: o navegador está bloqueando outros sites. */
function netFail(){
  if(!navigator.onLine){ offlineNotice(true); return; }
  if(++IMG_FAILS>=3){ IMG_BLOCKED=true; imagesUnavailable(); }
}
addEventListener("online",()=>{ IMG_FAILS=0; offlineNotice(false); const fs=[...imgRetry]; imgRetry.clear(); fs.forEach(f=>f()); });
addEventListener("offline",()=>offlineNotice(true));
const imgWaiters=new Map(); let firstJob=null;
let active=0; const waiting=[];
function slot(){ return new Promise(r=>{ if(active<4){ active++; r(); } else waiting.push(r); }); }
function release(){ const n=waiting.shift(); if(n) n(); else active--; }
function urlFor(res,want){
  if(!res) return [];
  if(res.own) return [`${res.own}-${want<=500?480:1200}.webp?v=${res.v}`];      // imagem própria (img/obras)
  const out=[];
  if(res.ow&&res.ow<=want) out.push(res.orig);
  else if(res.thumb) out.push(res.thumb.replace(/\/\d+px-([^/]+)$/,`/${want}px-$1`));
  if(res.thumb) out.push(res.thumb);
  if(res.orig&&res.ow&&res.ow<=3000) out.push(res.orig);
  return [...new Set(out)];
}
/* Crédito da imagem com o link da licença (CC BY-SA e CC0 pedem isso) e aviso de que a imagem foi redimensionada. */
const LICENCAS={"CC BY-SA 3.0":"https://creativecommons.org/licenses/by-sa/3.0/deed.pt","CC BY-SA 4.0":"https://creativecommons.org/licenses/by-sa/4.0/deed.pt","CC BY 4.0":"https://creativecommons.org/licenses/by/4.0/deed.pt","CC0":"https://creativecommons.org/publicdomain/zero/1.0/deed.pt"};
function creditoHtml(cr){
  const partes=String(cr||"").split(" · ").map(esc), nomes=String(cr||"").split(" · ");
  const i=nomes.findIndex(x=>LICENCAS[x]); if(i<0) return partes.join(" · ");
  partes[i]=`<a href="${LICENCAS[nomes[i]]}" target="_blank" rel="noopener license">${partes[i]}</a>`+(/^CC BY/.test(nomes[i])?" (imagem redimensionada)":"");
  return partes.join(" · ");
}

const ownImg=w=>typeof OWN_IMG!=="undefined"&&OWN_IMG[w.id]||null;
/* Baixa a imagem da obra (só as que o app tem, todas com licença livre). Funciona sem internet, pois vem do próprio app. */
async function baixarImagem(w,btn){
  const own=ownImg(w); if(!w||!own) return;
  if(btn) btn.disabled=true;
  try{
    const r=await fetch(`img/obras/${w.id}-1200.webp?v=${own.v}`); if(!r.ok) throw new Error(r.status);
    const url=URL.createObjectURL(await r.blob()), a=document.createElement("a");
    a.href=url; a.download=`galeria-de-bolso-${w.id}.webp`; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    toast("Imagem salva. Crédito: "+own.cr.replace(/ · Wikimedia Commons$/,""));
  }catch(e){ toast("Não foi possível baixar a imagem"); }
  finally{ if(btn) btn.disabled=false; }
}
async function imageFor(w){
  const own=ownImg(w); if(own) return {own:"img/obras/"+w.id,v:own.v};       // servida pelo próprio app: rápida e offline
  if(w.rights||IMG_BLOCKED) return null;
  if(IMG[w.id]!==undefined) return IMG[w.id];
  if(imgWaiters.has(w.id)) return imgWaiters.get(w.id);
  const job=(async()=>{
    if(firstJob) await firstJob; if(IMG_BLOCKED) return null;
    await slot();
    let res=null;
    try{
      if(w.wiki){
        let r;
        try{ r=await fetch(`https://${w.wl||"en"}.wikipedia.org/api/rest_v1/page/summary/`+encodeURIComponent(w.wiki.replace(/ /g,"_"))); }
        catch(e){ netFail(); return undefined; }
        IMG_FAILS=0;
        if(r.ok){ const j=await r.json(); if(j.thumbnail&&j.thumbnail.source) res={thumb:j.thumbnail.source,orig:j.originalimage&&j.originalimage.source,ow:j.originalimage&&j.originalimage.width}; }
      }
      if(!res){
        try{
          const q=encodeURIComponent(w.cq||(artistOf(w).anon?(w.o||w.t):`${w.o||w.t} ${artistOf(w).name}`));
          const r=await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=1&prop=imageinfo&iiprop=url|size&iiurlwidth=960`);
          const j=await r.json(); const pg=j.query&&Object.values(j.query.pages)[0]; const ii=pg&&pg.imageinfo&&pg.imageinfo[0];
          if(ii&&ii.thumburl) res={thumb:ii.thumburl,orig:ii.url,ow:ii.width};
        }catch(e){ if(!w.wiki){ netFail(); return undefined; } }
      }
    } finally { release(); }
    if(res){ IMG[w.id]=res; store.set("gb-img-v2",IMG); }    // "não achei" não fica gravado: tenta de novo outro dia
    return res;
  })();
  if(!firstJob) firstJob=job.catch(()=>null);
  imgWaiters.set(w.id,job);
  job.then(r=>{ if(r===undefined){ imgWaiters.delete(w.id); if(firstJob&&IMG_FAILS) firstJob=null; } });
  return job.then(r=>r||null);
}
let offlineBox=null;
function offlineNotice(on){
  if(on&&!offlineBox){
    offlineBox=document.createElement("div"); offlineBox.className="notice"; offlineBox.setAttribute("role","status");
    offlineBox.innerHTML='<div><b>Você está sem internet.</b> As obras aparecem como <i>estudos de cor</i> feitos com a paleta de cada uma. As imagens voltam sozinhas quando a conexão voltar.</div>';
    $("#today-reading").before(offlineBox); offlineBox.style.margin="22px 0 0";
  } else if(!on&&offlineBox){ offlineBox.remove(); offlineBox=null; }
}
let unavailableShown=false;
function imagesUnavailable(){
  if(unavailableShown) return; unavailableShown=true;
  document.querySelectorAll(".study-note[data-pending]").forEach(n=>{ n.hidden=false; });
  $("#img-about").textContent="Esta visualização bloqueia imagens de outros sites, por isso cada obra aparece como um estudo de cor feito a partir da paleta dela. Hospedado em outro endereço, o site carrega as imagens da Wikipédia e do Wikimedia Commons, com obras em domínio público. Obras ainda protegidas por direito autoral aparecem só com ficha e texto.";
  const n=document.createElement("div"); n.className="notice"; n.innerHTML='<div><b>As imagens não carregaram aqui.</b> Esta visualização bloqueia imagens de outros sites. Cada obra aparece como um <i>estudo de cor</i> feito com a paleta dela, e o link “Ver a pintura” abre a imagem original.</div>';
  $("#today-reading").before(n); n.style.margin="22px 0 0";
}

/* ============ estudo de cor (canvas) ============ */
function drawStudy(cv,w){
  const Wd=cv.width,H=cv.height,g=cv.getContext("2d"),R=rng(hash(w.id)),P=w.pal,pick=()=>P[Math.floor(R()*P.length)];
  const blob=(x,y,r,c,a)=>{ const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,rgba(c,a)); gr.addColorStop(.6,rgba(c,a*.45)); gr.addColorStop(1,rgba(c,0)); g.fillStyle=gr; g.fillRect(x-r,y-r,r*2,r*2); };
  g.fillStyle=P[0]; g.fillRect(0,0,Wd,H);
  let dir=null;
  if(w.id==="composicao-mondrian"){
    g.fillStyle="#efebe2"; g.fillRect(0,0,Wd,H);
    g.fillStyle=P[1]; g.fillRect(Wd*.3,0,Wd*.7,H*.68); g.fillStyle=P[2]; g.fillRect(0,H*.68,Wd*.3,H*.32); g.fillStyle=P[3]; g.fillRect(Wd*.92,H*.86,Wd*.08,H*.14);
    g.fillStyle="#141414"; const lw=Wd*.022; [[.3,0,.3,1],[0,.68,1,.68],[0,.34,.3,.34],[.92,.68,.92,1],[.92,.86,1,.86]].forEach(([x1,y1,x2,y2])=>{ if(x1===x2) g.fillRect(Wd*x1-lw/2,H*y1,lw,H*(y2-y1)); else g.fillRect(Wd*x1,H*y1-lw/2,Wd*(x2-x1),lw); });
  } else if(w.id==="quadrado-preto"){
    g.fillStyle="#e9e4d8"; g.fillRect(0,0,Wd,H); g.fillStyle="#151413"; g.fillRect(Wd*.12,H*.11,Wd*.75,H*.77);
    g.strokeStyle="rgba(200,190,170,.18)"; g.lineWidth=1; for(let i=0;i<70;i++){ g.beginPath(); let x=Wd*(.12+R()*.75),y=H*(.11+R()*.77); g.moveTo(x,y); for(let k=0;k<4;k++){ x+=(R()-.5)*Wd*.06; y+=(R()-.5)*H*.06; g.lineTo(x,y); } g.stroke(); }
  } else if(w.th==="abstração"){
    for(let i=0;i<10;i++) blob(R()*Wd,R()*H,Wd*(.12+R()*.25),pick(),.55);
    for(let i=0;i<14;i++){ g.beginPath(); g.arc(R()*Wd,R()*H,Wd*(.02+R()*.08),0,7); g.fillStyle=rgba(pick(),.6+R()*.3); g.fill(); }
    g.strokeStyle="#151515"; for(let i=0;i<16;i++){ g.lineWidth=1+R()*Wd*.008; g.beginPath(); g.moveTo(R()*Wd,R()*H); g.quadraticCurveTo(R()*Wd,R()*H,R()*Wd,R()*H); g.stroke(); }
  } else if(w.th==="paisagem"){
    const hz=H*(.42+R()*.2); const sky=g.createLinearGradient(0,0,0,hz); sky.addColorStop(0,P[3]); sky.addColorStop(1,mix(P[3],P[0],.5)); g.fillStyle=sky; g.fillRect(0,0,Wd,hz);
    const land=g.createLinearGradient(0,hz,0,H); land.addColorStop(0,P[1]); land.addColorStop(1,P[2]); g.fillStyle=land; g.fillRect(0,hz,Wd,H-hz);
    for(let i=0;i<9;i++) blob(R()*Wd,hz+(R()-.5)*H*.3,Wd*(.08+R()*.18),pick(),.45);
    blob(Wd*(.2+R()*.6),H*(.12+R()*.2),Wd*.14,P[4]&&lum(P[4])>lum(P[0])?P[4]:P[3],.7);
    dir=0;
  } else if(w.th==="retrato"){
    const bg=g.createRadialGradient(Wd*.5,H*.35,0,Wd*.5,H*.4,Math.max(Wd,H)*.8); bg.addColorStop(0,mix(P[0],P[3],.25)); bg.addColorStop(1,P[0]); g.fillStyle=bg; g.fillRect(0,0,Wd,H);
    blob(Wd*.5,H*.72,Wd*.55,P[1],.9); blob(Wd*.5,H*.66,Wd*.35,P[2],.55); blob(Wd*.5,H*.32,Wd*.2,P[3],.95); blob(Wd*.48,H*.29,Wd*.08,"#ffffff",.25);
    dir=Math.PI/2;
  } else if(w.th==="natureza-morta"){
    g.fillStyle=mix(P[0],P[2],.3); g.fillRect(0,H*.6,Wd,H*.4);
    for(let i=0;i<7;i++) blob(Wd*(.2+R()*.6),H*(.55+R()*.15),Wd*(.06+R()*.08),pick(),.95);
  } else {
    const light=lum(P[0])<.12;
    for(let i=0;i<7;i++) blob(R()*Wd,H*(.3+R()*.6),Wd*(.12+R()*.24),pick(),.6);
    if(light){ blob(Wd*(.3+R()*.4),H*(.35+R()*.25),Wd*.32,P[3],.75); }
  }
  if(w.th!=="abstração"){
    const data=g.getImageData(0,0,Wd,H).data; g.lineCap="round";
    const N=Math.round(Wd*H/260);
    for(let i=0;i<N;i++){
      const x=R()*Wd,y=R()*H,o=(Math.floor(y)*Wd+Math.floor(x))*4, j=(R()-.5)*34;
      const c=`rgba(${Math.max(0,Math.min(255,data[o]+j))|0},${Math.max(0,Math.min(255,data[o+1]+j))|0},${Math.max(0,Math.min(255,data[o+2]+j))|0},${(.35+R()*.4).toFixed(2)})`;
      const len=Wd*(.012+R()*.03), a=dir==null?(R()-.5)*1.6+(R()<.5?0:Math.PI/2):dir+(R()-.5)*.5;
      g.strokeStyle=c; g.lineWidth=Wd*(.006+R()*.012);
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len); g.stroke();
    }
    for(let i=0;i<N/40;i++){ g.strokeStyle=rgba(pick(),.06+R()*.1); g.lineWidth=Wd*(.004+R()*.008); const x=R()*Wd,y=R()*H,a=dir==null?R()*6.3:dir+(R()-.5)*.5,len=Wd*(.02+R()*.04); g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len); g.stroke(); }
  }
  for(let i=0;i<Wd*H/220;i++){ g.fillStyle=R()<.5?"rgba(255,255,255,.05)":"rgba(0,0,0,.06)"; g.fillRect(R()*Wd,R()*H,1.4,1.4); }
  const v=g.createRadialGradient(Wd/2,H/2,Math.min(Wd,H)*.3,Wd/2,H/2,Math.max(Wd,H)*.75); v.addColorStop(0,"rgba(0,0,0,0)"); v.addColorStop(1,"rgba(0,0,0,.32)"); g.fillStyle=v; g.fillRect(0,0,Wd,H);
}
const studyQueue=[]; let studyIO=null;
function scheduleStudy(cv,w){
  if(!("IntersectionObserver" in window)){ drawStudy(cv,w); return; }
  if(!studyIO) studyIO=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ studyIO.unobserve(e.target); const it=e.target._w; drawStudy(e.target,it); } }),{rootMargin:"300px"});
  cv._w=w; studyIO.observe(cv);
}

/* ============ moldura ============ */
let lazyIO=null;
function lazyImg(el,fn){ if(!lazyIO) lazyIO=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ lazyIO.unobserve(e.target); e.target._load(); } }),{rootMargin:"500px"}); el._load=fn; lazyIO.observe(el); }
function altText(w){ return `${w.t}, ${deAutor(artistOf(w))} (${w.y}). ${w.about.split(". ")[0].replace(/\.$/,"")}.`; }
function wikiLink(w){ const a=artistOf(w); return "https://pt.wikipedia.org/w/index.php?search="+encodeURIComponent(a.anon?w.t:`${w.o||w.t} ${a.name}`); }
/* Filtro opcional (Ajustes): obras com nudez artística aparecem desfocadas até a pessoa tocar. */
const UNVEILED=new Set();
const veilOn=()=>store.get("gb-veil",false);
const veiled=w=>typeof SENSITIVE!=="undefined"&&SENSITIVE.has(w.id)&&veilOn()&&!UNVEILED.has(w.id);
function applyVeil(f,w,hero){
  f.classList.toggle("veil",veiled(w));
  if(!f.querySelector(".veil-tag")) f.querySelector(".pic").insertAdjacentHTML("beforeend",hero
    ?`<button class="veil-tag" type="button" data-unveil="${w.id}">Nudez artística · Toque para ver</button>`
    :`<span class="veil-tag">Nudez artística</span>`);
}
function refreshVeils(){ document.querySelectorAll(".frame[data-id]").forEach(f=>{ const w=W[f.dataset.id]; if(w&&SENSITIVE.has(w.id)) applyVeil(f,w,f.dataset.size==="hero"); }); }
store.on("gb-veil",refreshVeils);
function makeFrame(w,{size="thumb",maxh}={}){
  const f=document.createElement("figure"); f.className="frame "+frameKind(w); f.dataset.id=w.id; f.dataset.size=size; f.style.setProperty("--ar",w.ar); if(maxh) f.style.setProperty("--maxh",maxh);
  f.innerHTML=`<div class="gild"><div class="mat"><div class="pic"><canvas aria-hidden="true"></canvas><img alt="${esc(altText(w))}" decoding="async" crossorigin="anonymous" referrerpolicy="strict-origin-when-cross-origin"><div class="sheen"></div></div></div></div>`;
  const cv=f.querySelector("canvas"), base=size==="hero"?820:340;
  cv.width=Math.round(w.ar>=1?base:base*w.ar); cv.height=Math.round(w.ar>=1?base/w.ar:base);
  if(size==="hero") drawStudy(cv,w); else scheduleStudy(cv,w);
  const img=f.querySelector("img");
  const load=()=>imageFor(w).then(res=>{ if(!res){ if(!IMG_BLOCKED&&(!navigator.onLine||IMG_FAILS)) imgRetry.add(load); return; } let tried=0; const urls=urlFor(res,size==="hero"?960:500);
    img.onload=()=>{ IMG_OK=true; img.classList.add("on"); if(img.naturalWidth) f.style.setProperty("--ar",(img.naturalWidth/img.naturalHeight).toFixed(3)); };
    img.onerror=()=>{ tried++; if(urls[tried]) img.src=urls[tried]; else { delete IMG[w.id]; if(!navigator.onLine){ offlineNotice(true); imgRetry.add(load); } } };
    if(urls[0]) img.src=urls[0]; });
  if(!w.rights){ if(size==="hero"||!("IntersectionObserver" in window)) load(); else lazyImg(f,load); }
  if(size==="hero"&&finePointer&&motionOK) addTilt(f);
  if(typeof SENSITIVE!=="undefined"&&SENSITIVE.has(w.id)) applyVeil(f,w,size==="hero");
  return f;
}
function addTilt(f){
  f.classList.add("tilt");
  f.addEventListener("pointermove",e=>{ const r=f.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
    f.style.setProperty("--ry",((x-.5)*7).toFixed(2)+"deg"); f.style.setProperty("--rx",((.5-y)*5).toFixed(2)+"deg"); f.style.setProperty("--mx",(x*100).toFixed(1)+"%"); f.style.setProperty("--my",(y*100).toFixed(1)+"%"); });
  f.addEventListener("pointerleave",()=>{ f.style.setProperty("--rx","0deg"); f.style.setProperty("--ry","0deg"); });
}
function studyNote(w){
  const n=document.createElement("p"); n.className="study-note";
  if(w.rights){ n.innerHTML=`<span>Imagem não exibida: obra protegida por direito autoral. Este é um estudo de cor.</span><a href="${wikiLink(w)}" target="_blank" rel="noopener">Ver a pintura ↗</a>`; return n; }
  n.innerHTML=`<span>Estudo de cor a partir da paleta da obra.</span><a href="${wikiLink(w)}" target="_blank" rel="noopener">Ver a pintura ↗</a>`;
  if(!IMG_BLOCKED){ n.hidden=true; n.dataset.pending="1"; imageFor(w).then(res=>{ if(!res) n.hidden=false; }); }
  return n;
}

/* ============ exibição de uma obra ============ */
function placardHTML(w){
  const a=artistOf(w), p=PER[w.p];
  return `<div class="placard">
    <p class="p-artist">${esc(a.name)}<span>${esc(a.nat)}, ${esc(a.life)}</span></p>
    <h1 class="p-title">${esc(w.t)}</h1>
    ${w.o&&norm(w.o)!==norm(w.t)?`<p class="p-orig">${esc(w.o)}</p>`:`<p class="p-orig"></p>`}
    <dl class="p-meta"><dt>Data</dt><dd>${esc(w.y)}</dd><dt>Técnica</dt><dd>${esc(w.tech)}</dd><dt>Onde está</dt><dd>${esc(w.mus)}, ${esc(w.city)}</dd></dl>
    ${ownImg(w)?`<p class="p-credit">Imagem: ${creditoHtml(ownImg(w).cr)} · <a href="${esc(ownImg(w).src)}" target="_blank" rel="noopener">ver fonte</a></p>`:""}
    <div class="p-tags"><button class="tag" data-room="${p.id}" style="--c:${p.wall}"><i></i>${esc(p.name)}</button><button class="tag" data-theme-go="${esc(w.th)}">${esc(w.th[0].toUpperCase()+w.th.slice(1))}</button><button class="tag" data-artist="${w.a}">Mais ${esc(a.de||"de "+a.name.split(",")[0])}</button></div>
    <div class="p-actions">
      <button class="btn seal" data-fav="${w.id}" aria-pressed="${FAV.has(w.id)}"><span class="wax">${ICON.seal}</span><span class="fav-t">${FAV.has(w.id)?"Obra guardada":"Guardar obra"}</span></button>
      <button class="btn" data-share="${w.id}">${ICON.share}Compartilhar</button>
      ${ownImg(w)?`<button class="btn" data-download="${w.id}">${ICON.down}Baixar imagem</button>`:""}
      <button class="btn" data-story="${w.id}">${ICON.story}Publicar no story</button>
      <button class="btn" data-copy="${w.id}">${ICON.copy}Copiar ficha</button>
      <a class="btn" href="${wikiLink(w)}" target="_blank" rel="noopener">${ICON.out}Wikipédia</a>
    </div>
  </div>`;
}
function readingHTML(w){
  const p=PER[w.p];
  return `<div class="col rv"><div><span class="label">Sobre a obra</span><h2 class="sr">Sobre a obra</h2><p class="lead">${esc(w.about)}</p></div>
      <div class="ctx"><span class="label">No contexto</span><p><b style="color:var(--ink);font-weight:600">${esc(p.name)}, ${esc(p.label)}.</b> ${esc(p.intro)}</p><button class="btn" data-room="${p.id}">Entrar na sala ${esc(salaDe(p))}</button></div></div>
    <div class="col">
      <div class="rv" style="--d:80ms"><h2>Como olhar</h2><ol class="look">${w.look.map(l=>`<li>${esc(l)}</li>`).join("")}</ol></div>
      <div class="rv" style="--d:160ms"><h2>Curiosidades</h2><ul class="facts">${w.facts.map(l=>`<li>${esc(l)}</li>`).join("")}</ul></div>
    </div>`;
}
function stageInto(stage,w){
  stage.innerHTML="";
  const art=document.createElement("div"); art.className="art";
  const holder=document.createElement("div"); holder.style.cssText="display:flex;flex-direction:column;align-items:center;width:100%;min-width:0";
  const fr=makeFrame(w,{size:"hero"}); holder.append(fr,studyNote(w)); art.append(holder);
  stage.append(art); stage.insertAdjacentHTML("beforeend",placardHTML(w));
  return fr;
}

/* ============ hoje ============ */
const todayWork=workForDay(TODAY);
const SEQ=streak();
let heroFrame=null;
function renderToday(){
  const w=todayWork; setWall($("#today-wall"),PER[w.p]);
  $("#today-date").textContent=fmtLong.format(now);
  const sq=SEQ; $("#streak span").textContent=(sq.s>1?`${sq.s} dias seguidos`:"1º dia da sua sequência")+(sq.gelo?` · 🧊 ${sq.gelo}`:"");
  $("#streak").title=sq.gelo?`${sq.gelo} ${sq.gelo>1?"congelamentos guardados":"congelamento guardado"}: se você pular um dia, a sequência continua.`:"";
  heroFrame=stageInto($("#today-stage"),w);
  $("#today-reading").innerHTML=readingHTML(w);
}

/* ============ quiz ============ */
function renderQuiz(){
  const r=rng(TODAY*7+3), w=todayWork, key="gb-quiz-"+dayKey(now), saved=store.get(key,{});
  const others=shuffle(POOL.filter(x=>x!==w),r);
  const per=shuffle([w.p,...shuffle(PERIODS.map(p=>p.id).filter(id=>id!==w.p),r).slice(0,3)],r);
  // "Quem pintou?" só com artistas de nome conhecido (obras anônimas não entram, nem como alternativa)
  const w2=others.find(x=>!ARTISTS[x.a].anon), resto=others.filter(x=>x!==w2);
  const arts=shuffle([w2.a,...shuffle([...new Set(WORKS.map(x=>x.a))].filter(a=>a!==w2.a&&!ARTISTS[a].anon),r).slice(0,3)],r);
  const w3=resto[0]; const opts3=shuffle([w3.id,resto[1].id,resto[2].id],r);
  const Q=[
    {q:`“${w.t}”, a obra de hoje, pertence a qual período?`, opts:per.map(id=>({v:id,t:PER[id].name})), ans:w.p, ex:`${PER[w.p].name} (${PER[w.p].label}).`},
    {q:`Quem pintou “${w2.t}”?`, opts:arts.map(a=>({v:a,t:ARTISTS[a].name})), ans:w2.a, ex:`${ARTISTS[w2.a].name}, em ${w2.y}.`},
    {q:"Detalhe misterioso: de qual obra é isto?", opts:opts3.map(id=>({v:id,t:W[id].t})), ans:w3.id, ex:`É “${w3.t}”, ${deAutor(artistOf(w3))}.`, mystery:w3},
  ];
  const box=$("#quiz"); box.innerHTML="";
  let answered=0, right=0;
  Q.forEach((it,i)=>{
    const card=document.createElement("div"); card.className="q rv"; card.style.setProperty("--d",(i*90)+"ms");
    card.innerHTML=`<span class="label">Pergunta ${i+1} de 3</span>${it.mystery?`<div class="mystery"><div class="swatches">${it.mystery.pal.map(c=>`<i style="background:${c}"></i>`).join("")}</div></div>`:""}<h3>${esc(it.q)}</h3><div class="opts">${it.opts.map(o=>`<button class="opt" data-val="${esc(o.v)}">${esc(o.t)}</button>`).join("")}</div><p class="fb" aria-live="polite"></p>`;
    box.append(card);
    if(it.mystery){ const m=card.querySelector(".mystery"); const hint=card.querySelector("h3");
      hint.textContent="Detalhe misterioso: de qual obra é esta paleta?";
      imageFor(it.mystery).then(res=>{ if(!res) return; const im=new Image(); im.onload=()=>{ const z=document.createElement("div"); z.className="zoom"; const rr=rng(TODAY); z.style.backgroundImage=`url("${im.src}")`; z.style.backgroundPosition=`${20+rr()*60}% ${20+rr()*60}%`; m.append(z); hint.textContent="Detalhe misterioso: de qual obra é este pedaço?"; }; im.src=urlFor(res,960)[0]; }); }
    const finish=(v,silent)=>{ const ok=v===it.ans; answered++; if(ok) right++;
      card.querySelectorAll(".opt").forEach(b=>{ b.disabled=true; if(b.dataset.val===it.ans) b.classList.add("right"); else if(b.dataset.val===v) b.classList.add("wrong"); });
      card.querySelector(".fb").textContent=(ok?"Isso mesmo. ":"Quase. ")+it.ex;
      const m=card.querySelector(".mystery"); if(m) m.classList.add("reveal");
      if(!silent){ saved[i]=v; store.set(key,saved); }
      if(answered===3){ const s=document.createElement("p"); s.className="score"; s.textContent=right===3?"Três de três. Olho de curador.":right===2?"Dois de três. Muito bom.":right===1?"Um de três. Amanhã tem mais.":"Nenhum desta vez. Amanhã tem revanche."; box.append(s); }
    };
    card.querySelectorAll(".opt").forEach(b=>b.addEventListener("click",()=>finish(b.dataset.val)));
    if(saved[i]!=null) finish(saved[i],true);
  });
  observeReveal(box);
}

/* ============ arquivo ============ */
function renderStrip(){
  const s=$("#strip"); s.innerHTML="";
  for(let k=1;k<=7;k++){
    const d=new Date(now); d.setDate(d.getDate()-k); const w=workForDay(TODAY-k);
    const b=document.createElement("button"); b.className="mini"; b.dataset.open=w.id; b.dataset.list="arquivo";
    b.innerHTML=`<span class="when">${k===1?"Ontem":esc(fmtShort.format(d).replace(/\./g,""))}</span>`;
    b.append(makeFrame(w,{maxh:"150px"})); b.insertAdjacentHTML("beforeend",`<b>${esc(w.t)}</b><small>${esc(artistOf(w).name)}</small>`);
    s.append(b);
  }
}

/* ============ linha do tempo ============ */
/* A régua tem dois trechos: da Antiguidade até 1250, mais comprimida (cada século ocupa
   menos espaço), e de 1250 a 1950 na escala de sempre. Posições em pixels. */
const REGUA=[{de:-800,ate:1250,px:1560},{de:1250,ate:1950,px:2400}];
const REGUA_M=30;   /* margem nas pontas: os anos 800 a.C. e 1950 aparecem inteiros */
const REGUA_W=REGUA.reduce((s,t)=>s+t.px,0)+2*REGUA_M;
function xRegua(y){ let x=REGUA_M; for(const t of REGUA){ if(y<=t.ate) return x+Math.max(0,y-t.de)/(t.ate-t.de)*t.px; x+=t.px; } return x; }
const anoRegua=y=>y<0?`${-y} a.C.`:y===0?"1 d.C.":String(y);
let ROOM=todayWork.p;
function renderRuler(){
  const r=$("#ruler"); const x=y=>xRegua(y).toFixed(1)+"px";
  r.style.width=REGUA_W+"px";
  const lanes=[]; let html="";
  PERIODS.slice().sort((a,b)=>a.from-b.from).forEach(p=>{ let l=lanes.findIndex(e=>e<=p.from); if(l<0){ l=lanes.length; lanes.push(0); } lanes[l]=p.to;
    html+=`<button class="band" title="${esc(p.name)}, ${esc(p.label)}" data-room="${p.id}" aria-pressed="${p.id===ROOM}" style="left:${x(p.from)};width:${(xRegua(p.to)-xRegua(p.from)-3).toFixed(1)}px;top:${l*40}px;--bc:${p.wall};--bi:${p.ink}">${esc(p.name)}</button>`; });
  html+=`<div class="axis"></div>`;
  // Antiguidade: um tracinho por século, ano escrito a cada dois; depois de 1250, a cada 50 anos
  for(let y=-800;y<1250;y+=100) html+=`<div class="tick${y%200===0?" big":""}" style="left:${x(y)}">${y%200===0?`<span>${anoRegua(y)}</span>`:""}</div>`;
  html+=`<div class="quebra" style="left:${x(1250)}" title="Daqui em diante a régua fica mais espaçada"></div>`;
  for(let y=1300;y<=1950;y+=50) html+=`<div class="tick${y%100===0?" big":""}" style="left:${x(y)}">${y%100===0?`<span>${y}</span>`:""}</div>`;
  BY_YEAR.forEach(w=>{ html+=`<button class="dot" data-open="${w.id}" data-list="tempo" style="left:${x(w.yr)};--dc:${PER[w.p].wall}" aria-label="${esc(w.t)}, ${esc(w.y)}" title="${esc(w.t)} · ${esc(w.y)}"></button>`; });
  r.innerHTML=html;
}
function renderRooms(){
  const box=$("#rooms");
  box.innerHTML=PERIODS.map(p=>{ const ws=WORKS.filter(w=>w.p===p.id).slice(0,4);
    return `<button class="room-card" data-room="${p.id}" aria-pressed="${p.id===ROOM}" style="--rc:${p.wall};--ri:${p.ink}"><span>${esc(p.label)}</span><b>${esc(p.name)}</b><span>${WORKS.filter(w=>w.p===p.id).length} obras</span><div class="pals">${ws.map(w=>`<i style="background:linear-gradient(${w.pal.slice(0,3).join(",")})"></i>`).join("")}</div></button>`; }).join("");
  magnify();
}
function magnify(){
  const box=$("#rooms"); if(!motionOK) return; const c=box.getBoundingClientRect(); const mid=c.left+Math.min(c.width,900)*.32;
  box.querySelectorAll(".room-card").forEach(el=>{ const r=el.getBoundingClientRect(); const d=Math.abs(r.left+r.width/2-mid)/Math.max(300,c.width*.6); const s=1.04-Math.min(d,1)*.12; el.style.setProperty("--s",s.toFixed(3)); el.style.setProperty("--o","1");   /* sem esmaecer as salas vizinhas: o texto branco perdia contraste (WCAG AA) */ });
}
function renderRoom(scroll){
  const p=PER[ROOM]; const box=$("#room"); const ws=WORKS.filter(w=>w.p===p.id).sort((a,b)=>a.yr-b.yr);
  const arts=[...new Set(ws.map(w=>w.a))];
  box.innerHTML=`<div class="wall" id="room-wall"><div class="room-head"><div><span class="label">Sala · ${esc(p.label)}</span><h3>${esc(p.name)}</h3></div><p>${esc(p.intro)}</p></div><ul class="traits">${p.traits.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>
    <div class="room-body"><span class="label">Artistas desta sala</span><div class="artist-chips">${arts.map(a=>`<button class="tag" data-artist="${a}">${esc(ARTISTS[a].name)}</button>`).join("")}</div><div class="grid" id="room-grid"></div></div>`;
  setWall($("#room-wall"),p);
  const g=$("#room-grid"); ws.forEach((w,i)=>g.append(cardFor(w,"sala",i)));
  document.querySelectorAll("[data-room]").forEach(b=>{ if(b.getAttribute("aria-pressed")!=null) b.setAttribute("aria-pressed",b.dataset.room===ROOM); });
  observeReveal(box);
  if(scroll==="room") box.scrollIntoView({behavior:motionOK?"smooth":"auto",block:"start"});
  else if(scroll){ if(typeof GBViews!=="undefined") GBViews.show("epocas",{scroll:false}); $("#salas").scrollIntoView({behavior:motionOK?"smooth":"auto",block:"start"}); }
  const band=$(`#ruler [data-room="${ROOM}"]`), rs=$("#ruler-scroll"); if(band) rs.scrollTo({left:band.offsetLeft-rs.clientWidth/2+band.offsetWidth/2,behavior:motionOK&&scroll?"smooth":"auto"});
  const card=$(`#rooms [data-room="${ROOM}"]`); if(card){ const bx=$("#rooms"); bx.scrollTo({left:card.offsetLeft-bx.offsetLeft-4,behavior:motionOK?"smooth":"auto"}); }
}
function cardFor(w,list,i=0){
  const b=document.createElement("button"); b.className="card rv"; b.dataset.open=w.id; b.dataset.list=list; b.style.setProperty("--d",(i%6*60)+"ms");
  b.append(makeFrame(w)); b.insertAdjacentHTML("beforeend",`<span class="cap"><span class="yr">${esc(w.y)}</span><b>${esc(w.t)}</b><small>${esc(artistOf(w).name)}</small></span>`);
  return b;
}

/* ============ artistas ============ */
const ARTIST_ORDER=[...new Set(BY_YEAR.map(w=>w.a))];
/* Retratos dos artistas: pedidos à Wikipédia só quando a seção aparece na tela.
   Guardados no aparelho (gb-artist-photos). Sem retrato, fica a inicial. */
const ARTIST_PHOTOS=store.get("gb-artist-photos",{});
async function artistPhoto(id,name){
  if(id in ARTIST_PHOTOS) return ARTIST_PHOTOS[id];
  for(const lang of ["pt","en"]){
    try{
      const r=await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/`+encodeURIComponent(name.replace(/ /g,"_")));
      if(r.ok){ const j=await r.json(); const u=j.thumbnail&&j.thumbnail.source; if(u){ ARTIST_PHOTOS[id]=u.replace(/\/\d+px-/,"/240px-"); store.set("gb-artist-photos",ARTIST_PHOTOS); return ARTIST_PHOTOS[id]; } }
    }catch(e){ return null; }
  }
  ARTIST_PHOTOS[id]=null; store.set("gb-artist-photos",ARTIST_PHOTOS); return null;
}
const artistIO="IntersectionObserver" in window ? new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting) return; artistIO.unobserve(e.target);
  const el=e.target, id=el.dataset.artist, sw=el.querySelector(".sw");
  artistPhoto(id,ARTISTS[id].name).then(url=>{ if(url){ sw.style.backgroundImage=`url("${url}")`; sw.classList.add("has-photo"); } });
}),{rootMargin:"200px"}) : null;
function renderArtists(){
  const box=$("#artists");
  box.innerHTML=ARTIST_ORDER.map((id,i)=>{ const a=ARTISTS[id]; const ws=WORKS.filter(w=>w.a===id); const pal=ws[0].pal;
    return `<button class="artist rv" data-artist="${id}" data-q="${esc(norm(a.name+" "+a.nat+" "+a.life))}" style="--d:${(i%8)*40}ms;--a1:${pal[0]};--a2:${pal[1]};--a3:${pal[3]}"><span class="sw" style="background:linear-gradient(var(--a1),var(--a2))"><span class="ini">${esc(a.name.split(" ").filter(w=>/^[A-ZÀ-Ý]/.test(w)).slice(0,2).map(w=>w[0]).join(""))}</span></span><b>${esc(a.name)}</b><small>${esc(a.life)} · ${ws.length} ${ws.length>1?"obras":"obra"}</small></button>`;
  }).join("")+`<p class="artist-empty" id="artist-empty" hidden>Nenhum artista com esse nome.</p>`;
  box.querySelectorAll(".artist").forEach(el=>{ if(artistIO) artistIO.observe(el); });
  const q=$("#artist-q");
  q.addEventListener("input",()=>{
    const t=norm(q.value.trim()); let n=0;
    box.querySelectorAll(".artist").forEach(el=>{ const ok=!t||el.dataset.q.includes(t); el.hidden=!ok; if(ok) n++; });
    $("#artist-empty").hidden=n>0;
  });
}

/* ============ acervo ============ */
let THEME=null;
function renderFilters(){
  $("#fp").innerHTML=`<option value="">Todos os períodos</option>`+PERIODS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");
  $("#themes").innerHTML=THEMES.filter(t=>WORKS.some(w=>w.th===t)).map(t=>`<button class="tag" data-th="${esc(t)}" aria-pressed="false">${esc(t[0].toUpperCase()+t.slice(1))}</button>`).join("");
  $("#themes").addEventListener("click",e=>{ const b=e.target.closest("[data-th]"); if(!b) return; THEME=THEME===b.dataset.th?null:b.dataset.th; document.querySelectorAll("#themes [data-th]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.th===THEME)); renderGrid(); });
  $("#q").addEventListener("input",()=>{ clearTimeout(renderGrid.t); renderGrid.t=setTimeout(renderGrid,120); });
  $("#fp").addEventListener("change",renderGrid);
}
/* Acervo: obras ou artistas (os artistas moram dentro do acervo; #artistas abre direto neles). */
function acvPainel(p){
  const art=p==="artistas";
  $("#acv-obras").hidden=art; $("#artistas").hidden=!art;
  document.querySelectorAll("[data-acv]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.acv===p)));
  $("#col-label").textContent=art?"Quem pintou":"Acervo completo";
  $("#col-title").innerHTML=art?"Os <em>artistas</em>":"Todas as <em>obras</em>";
  $("#col-sub").hidden=!art;
}
document.querySelector(".acv-seg").addEventListener("click",e=>{ const b=e.target.closest("[data-acv]"); if(b) acvPainel(b.dataset.acv); });
document.addEventListener("gb:tela",e=>{ if(e.detail.pedido==="artistas") acvPainel("artistas"); });
let GRID_LIST=[];
function renderGrid(){
  const q=norm($("#q").value.trim()), p=$("#fp").value;
  // quem busca um artista ganha o atalho para a página dele
  const quem=$("#acv-quem"), arts=q.length>=3?ARTIST_ORDER.filter(id=>norm(ARTISTS[id].name).includes(q)).slice(0,4):[];
  quem.hidden=!arts.length;
  quem.innerHTML=arts.length?`<span class="label">${arts.length>1?"Artistas":"Artista"}</span>`+arts.map(id=>`<button class="tag" type="button" data-artist="${id}">${esc(ARTISTS[id].name)} <span aria-hidden="true">→</span></button>`).join(""):"";
  GRID_LIST=BY_YEAR.filter(w=>(!p||w.p===p)&&(!THEME||w.th===THEME)&&(!q||norm([w.t,w.o,artistOf(w).name,w.mus,w.city,PER[w.p].name].join(" ")).includes(q)));
  $("#count").textContent=GRID_LIST.length===1?"1 obra":`${GRID_LIST.length} obras`;
  const g=$("#grid"); g.innerHTML="";
  if(!GRID_LIST.length){ g.innerHTML=`<div class="empty" style="grid-column:1/-1"><b>Nenhuma obra encontrada</b>Tente outro nome, ou limpe o filtro de período e de tema.</div>`; return; }
  GRID_LIST.forEach((w,i)=>g.append(cardFor(w,"acervo",i)));
  observeReveal(g);
}
function renderFavs(){
  const g=$("#favs"); g.innerHTML="";
  const ws=BY_YEAR.filter(w=>FAV.has(w.id));
  if(!ws.length){ g.innerHTML=`<div class="empty" style="grid-column:1/-1"><b>Nenhuma obra guardada ainda</b>Toque em “Guardar obra” na plaqueta de uma obra e ela aparece aqui.<a class="btn" href="#acervo" style="margin-top:16px">Explorar o acervo</a></div>`; return; }
  ws.forEach((w,i)=>g.append(cardFor(w,"favoritas",i)));
  observeReveal(g);
}

/* ============ visualizador ============ */
const V={list:[],i:0,last:null};
function listFor(name,id){
  if(name==="acervo") return GRID_LIST.map(w=>w.id);
  if(name==="favoritas") return BY_YEAR.filter(w=>FAV.has(w.id)).map(w=>w.id);
  if(name==="sala") return WORKS.filter(w=>w.p===ROOM).sort((a,b)=>a.yr-b.yr).map(w=>w.id);
  if(name==="arquivo"){ const a=[]; for(let k=1;k<=7;k++) a.push(workForDay(TODAY-k).id); return a; }
  if(name&&name.startsWith("artista:")){ const aid=name.slice(8); return BY_YEAR.filter(w=>w.a===aid).map(w=>w.id); }
  return BY_YEAR.map(w=>w.id);
}
const LIST_NAME={acervo:"Acervo",favoritas:"Favoritas",sala:"Sala",arquivo:"Dias anteriores",tempo:"Linha do tempo",sorteio:"Obra sorteada"};
function openViewer(id,list){
  V.list=listFor(list,id); V.i=Math.max(0,V.list.indexOf(id)); if(V.list.indexOf(id)<0){ V.list=[id]; V.i=0; }
  V.name=list&&list.startsWith("artista:")?ARTISTS[list.slice(8)].name:(LIST_NAME[list]||"Acervo");
  if(list==="sala") V.name="Sala "+salaDe(PER[ROOM]);
  V.last=document.activeElement; showViewer();
}
function showViewer(){
  const v=$("#viewer"), w=W[V.list[V.i]], n=V.list.length;
  v.innerHTML=`<div class="v-bar"><span class="ctx-name">${esc(V.name)}${n>1?` · ${V.i+1} de ${n}`:""}</span>${n>1?`<button class="iconbtn" data-v="prev" aria-label="Obra anterior">${ICON.prev}</button><button class="iconbtn" data-v="next" aria-label="Próxima obra">${ICON.next}</button>`:""}<button class="iconbtn" data-v="close" aria-label="Fechar">${ICON.x}</button></div>
    <div class="wall" id="v-wall"><div class="wrap hero"><div class="stage" id="v-stage"></div></div></div><div class="wrap"><div class="tbox tbox-v" id="v-turma" hidden></div><div class="reading" id="v-reading"></div></div>`;
  setWall($("#v-wall"),PER[w.p]); stageInto($("#v-stage"),w); $("#v-reading").innerHTML=readingHTML(w);
  v.setAttribute("aria-label",w.t);
  if(v.hidden){ v.hidden=false; document.body.style.overflow="hidden"; requestAnimationFrame(()=>requestAnimationFrame(()=>v.classList.add("on"))); }
  v.scrollTop=0; observeReveal(v,v);
  document.dispatchEvent(new CustomEvent("gb:obra",{detail:{id:w.id}}));   // js/conversa.js mostra a turma
  if(GBNav.isOpen("viewer")) GBNav.replace("#obra-"+w.id); else GBNav.open("viewer",closeViewer,"#obra-"+w.id);
  v.querySelector('[data-v="close"]').focus({preventScroll:true});
}
function openArtist(aid){
  const a=ARTISTS[aid], v=$("#viewer"), ws=BY_YEAR.filter(w=>w.a===aid), p=PER[ws[0].p];
  V.last=document.activeElement;
  v.innerHTML=`<div class="v-bar"><span class="ctx-name">Artista</span><button class="iconbtn" data-v="close" aria-label="Fechar">${ICON.x}</button></div>
    <div class="wall" id="v-wall"><div class="wrap artist-hero"><span class="label">${esc(a.nat)} · ${esc(a.life)}</span><h2>${esc(a.name)}</h2><p>${esc(a.bio)}</p></div></div>
    <div class="wrap" style="padding-block:40px 70px"><span class="label">${ws.length} ${ws.length>1?"obras":"obra"} no acervo</span><div class="grid" id="v-grid" style="margin-top:18px"></div></div>`;
  setWall($("#v-wall"),p); const g=$("#v-grid"); ws.forEach((w,i)=>g.append(cardFor(w,"artista:"+aid,i)));
  document.dispatchEvent(new CustomEvent("gb:obra",{detail:{id:null}}));
  v.setAttribute("aria-label",a.name);
  if(!GBNav.isOpen("viewer")) GBNav.open("viewer",closeViewer);
  if(v.hidden){ v.hidden=false; document.body.style.overflow="hidden"; requestAnimationFrame(()=>requestAnimationFrame(()=>v.classList.add("on"))); }
  v.scrollTop=0; observeReveal(v,v); v.querySelector('[data-v="close"]').focus({preventScroll:true});
}
function closeViewer(opts){
  const v=$("#viewer"); if(v.hidden) return; v.classList.remove("on"); document.body.style.overflow="";
  document.dispatchEvent(new CustomEvent("gb:obra",{detail:{id:null}}));
  setTimeout(()=>{ if(!v.classList.contains("on")){ v.hidden=true; v.innerHTML=""; } },motionOK?320:0);
  if(!(opts&&opts.fromHistory)) GBNav.closed("viewer");
  if(V.last&&V.last.focus) V.last.focus({preventScroll:true});
}

/* ============ revelar ao rolar ============ */
let revealIO=null;
function observeReveal(scope,root){
  if(!document.documentElement.classList.contains("motion")) return;
  const io=root?new IntersectionObserver(cb,{root,rootMargin:"0px 0px -6% 0px"}):(revealIO||(revealIO=new IntersectionObserver(cb,{rootMargin:"0px 0px -6% 0px"})));
  function cb(es,o){ es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); o.unobserve(e.target); } }); }
  (scope||document).querySelectorAll(".rv:not(.in)").forEach(el=>io.observe(el));
}

/* ============ arrastar com inércia ============ */
function dragScroll(el,onMove){
  let down=false,sx=0,sl=0,lx=0,vx=0,lt=0,raf=0,moved=false;
  el.addEventListener("pointerdown",e=>{ if(e.pointerType!=="mouse") return; down=true; moved=false; sx=lx=e.clientX; sl=el.scrollLeft; vx=0; lt=performance.now(); cancelAnimationFrame(raf); });
  addEventListener("pointermove",e=>{ if(!down) return; const dx=e.clientX-sx; if(Math.abs(dx)>4){ moved=true; el.classList.add("dragging"); } el.scrollLeft=sl-dx; const t=performance.now(); vx=(e.clientX-lx)/Math.max(1,t-lt); lx=e.clientX; lt=t; onMove&&onMove(); });
  addEventListener("pointerup",()=>{ if(!down) return; down=false; el.classList.remove("dragging");
    if(motionOK){ let v=-vx*16; const step=()=>{ if(Math.abs(v)<.4) return; el.scrollLeft+=v; v*=.93; onMove&&onMove(); raf=requestAnimationFrame(step); }; step(); } });
  el.addEventListener("click",e=>{ if(moved){ e.preventDefault(); e.stopPropagation(); moved=false; } },true);
}

/* ============ eventos globais ============ */
document.addEventListener("click",e=>{
  const t=e.target;
  const uv=t.closest("[data-unveil]"); if(uv){ UNVEILED.add(uv.dataset.unveil); refreshVeils(); return; }
  const open=t.closest("[data-open]"); if(open){ openViewer(open.dataset.open,open.dataset.list); return; }
  const room=t.closest("[data-room]"); if(room){ const inViewer=!!t.closest("#viewer"); ROOM=room.dataset.room; if(inViewer) closeViewer(); renderRoom(room.closest("#salas")&&!inViewer?"room":true); return; }
  const ar=t.closest("[data-artist]"); if(ar){ openArtist(ar.dataset.artist); return; }
  const th=t.closest("[data-theme-go]"); if(th){ closeViewer(); acvPainel("obras"); THEME=th.dataset.themeGo; $("#fp").value=""; $("#q").value=""; document.querySelectorAll("#themes [data-th]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.th===THEME)); renderGrid(); if(typeof GBViews!=="undefined") GBViews.show("acervo"); else $("#acervo").scrollIntoView({behavior:motionOK?"smooth":"auto"}); return; }
  const fav=t.closest("[data-fav]"); if(fav){ const on=toggleFav(fav.dataset.fav); if(on&&motionOK){ fav.classList.remove("stamp"); void fav.offsetWidth; fav.classList.add("stamp"); } toast(on?"Obra guardada nas favoritas":"Obra removida das favoritas"); return; }
  const dl=t.closest("[data-download]"); if(dl){ baixarImagem(W[dl.dataset.download],dl); return; }
  const sh=t.closest("[data-share]"); if(sh){ const w=W[sh.dataset.share]; GBShare.share(w,artistOf(w)).then(r=>{ if(r==="copied") toast("Link copiado. É só colar na conversa."); else if(r==="fail") toast("Não foi possível compartilhar"); }); return; }
  const stb=t.closest("[data-story]"); if(stb){ const w=W[stb.dataset.story]; GBStory.open(w,storyDeps(w)); return; }
  const cp=t.closest("[data-copy]"); if(cp){ copyFicha(W[cp.dataset.copy]); return; }
  const vb=t.closest("[data-v]"); if(vb){ const a=vb.dataset.v; if(a==="close") closeViewer(); else { V.i=(V.i+(a==="next"?1:-1)+V.list.length)%V.list.length; showViewer(); } return; }
});
function copyFicha(w){
  const a=artistOf(w); const text=`${w.t} (${w.y}), ${deAutor(a)}. ${w.tech}. ${w.mus}, ${w.city}.\n\n${w.about}\n\nVi na Galeria de Bolso.`;
  const fallback=()=>{ const ta=document.createElement("textarea"); ta.value=text; ta.style.cssText="position:fixed;top:0;left:0;opacity:0"; document.body.append(ta); ta.select(); let ok=false; try{ ok=document.execCommand("copy"); }catch(e){} ta.remove(); toast(ok?"Ficha copiada":"Não foi possível copiar aqui"); };
  try{ navigator.clipboard.writeText(text).then(()=>toast("Ficha copiada"),fallback); }catch(e){ fallback(); }
}
addEventListener("keydown",e=>{ const v=$("#viewer"); if(v.hidden||e.defaultPrevented||document.querySelector(".layer:not([hidden]),.sheet:not([hidden])")) return;   // conversa ou folha por cima
  if(e.key==="Escape") closeViewer();
  else if(e.key==="ArrowRight"&&V.list.length>1&&$("#v-stage")){ V.i=(V.i+1)%V.list.length; showViewer(); }
  else if(e.key==="ArrowLeft"&&V.list.length>1&&$("#v-stage")){ V.i=(V.i-1+V.list.length)%V.list.length; showViewer(); }
});
$("#btn-another").addEventListener("click",()=>{ const w=POOL[Math.floor(Math.random()*POOL.length)]; openViewer(w.id,"sorteio"); });

/* ============ parallax e navegação ativa ============ */
function onScroll(){
  if(heroFrame&&motionOK){ const y=Math.min(scrollY,900); heroFrame.style.setProperty("--py",(y*.07).toFixed(1)+"px"); }
}
let ticking=false; addEventListener("scroll",()=>{ if(ticking) return; ticking=true; requestAnimationFrame(()=>{ onScroll(); ticking=false; }); },{passive:true});

/* ============ início ============ */
if(motionOK&&"IntersectionObserver" in window) document.documentElement.classList.add("motion");
/* Hoje primeiro; as outras telas são montadas logo depois, sem atrasar a abertura do app. */
renderToday(); renderQuiz(); renderStrip();
let restDone=false;
function renderRest(){ if(restDone) return; restDone=true; renderRuler(); renderRooms(); renderRoom(false); renderArtists(); renderFilters(); renderGrid(); renderFavs(); observeReveal(document); magnify(); }
const firstHash=(location.hash||"").slice(1);
if(firstHash&&firstHash!=="hoje"&&!firstHash.startsWith("obra-")) renderRest();
else ("requestIdleCallback" in window?requestIdleCallback:setTimeout)(renderRest,{timeout:600});
observeReveal(document);
dragScroll($("#rooms"),magnify); dragScroll($("#ruler-scroll"));
$("#rooms").addEventListener("scroll",()=>requestAnimationFrame(magnify),{passive:true});
addEventListener("resize",magnify);
const cur=$("#curtain");
if(motionOK){ setTimeout(()=>cur.classList.add("open"),280); setTimeout(()=>{ cur.hidden=true; },1700); } else cur.hidden=true;
onScroll();
const h=(location.hash||"").slice(1);
if(h.startsWith("obra-")&&W[h.slice(5)]){ renderRest(); try{ history.replaceState(null,"","#hoje"); }catch(e){} openViewer(h.slice(5),"acervo"); }
else if(PER[h]){ ROOM=h; renderRoom(true); }
/* Dados que js/story.js usa para montar a imagem do story. */
const storyDeps=w=>({artist:artistOf(w),W,toast,drawStudy,imageUrls:async x=>urlFor(await imageFor(x),960)});
GBStory.bind(()=>storyDeps(W[document.querySelector("#story").dataset.work]));

/* Ponte para js/settings.js (backup das favoritas). */
function setFavs(ids){ FAV=new Set(ids.filter(id=>W[id])); store.set("gb-favs",[...FAV]); renderFavs(); paintFavButtons(); }
window.GALERIA={WORKS,PERIODS,ARTISTS,todayWork,sequencia:SEQ,imageFor,workForDay,TODAY,W,drawStudy,favs:{list:()=>[...FAV],set:setFavs},toast,ensure:renderRest,
  open:(id,list)=>{ renderRest(); openViewer(id,list||"acervo"); },veiled};
})();
