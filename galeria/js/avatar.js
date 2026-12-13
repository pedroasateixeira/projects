/* Foto de perfil: a pessoa escolhe um dos "Rostos da Galeria", recortes das obras do
   acervo (img/avatares, lista em js/avatares.js, gerados por tools/galeria/scripts/avatares.mjs).
   A escolha fica neste aparelho (gb-avatar) e, com conta, em users/{uid}.avatar:
   js/cloud.js sincroniza. "letra" quer dizer sem foto: mostra a inicial do nome.

   Carregado depois de js/cloud.js e antes de js/settings.js (que pinta a foto em Ajustes).
   A camada de escolha usa GBAuth.openSheet, que só existe depois de js/auth.js:
   por isso só é chamada quando a pessoa abre a escolha. */
const GBAvatar=(()=>{
"use strict";
const KEY="gb-avatar", LETTER="letra";
const LIST=typeof AVATARS!=="undefined"?AVATARS:[];
const GROUPS=typeof AVATAR_GROUPS!=="undefined"?AVATAR_GROUPS:{};
const PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.6-3.6 3.5-5.5 7-5.5s6.4 1.9 7 5.5"/></svg>';
const $=s=>document.querySelector(s);
const byId=id=>LIST.find(a=>a.id===id)||null;
const chosen=()=>GBStore.get(KEY,null);
const current=()=>byId(chosen());
const src=a=>"img/avatares/"+a.id+".webp?v="+a.v;
const initial=acc=>acc&&acc.signedIn&&(acc.name||acc.email)?(acc.name||acc.email).trim()[0].toUpperCase():"";

/* Pinta a foto (ou a inicial, ou o ícone de pessoa) num círculo .pav. */
function paint(el,acc){
  if(!el) return;
  const a=current(), letter=initial(acc);
  el.classList.toggle("guest",!a&&!letter);
  if(a){
    const s=src(a), img=el.firstElementChild;
    if(img&&img.tagName==="IMG"&&img.getAttribute("src")===s) return;
    const n=document.createElement("img"); n.alt=""; n.decoding="async"; n.src=s;
    el.replaceChildren(n);
  } else if(letter) el.textContent=letter;
  else el.innerHTML=PERSON;
}

const valid=id=>id===LETTER||!!byId(id);

/* ---------- camada de escolha ---------- */
const sheet=$("#avsheet");
let account=()=>({signedIn:false});
function caption(a){
  const t=$("#av-name"), s=$("#av-from");
  if(!a){ t.textContent="Sem foto"; s.textContent=initial(account())?"Aparece a inicial do seu nome. Escolha um rosto abaixo.":"Escolha um rosto abaixo."; return; }
  const w=(typeof WORKS!=="undefined"?WORKS:[]).find(x=>x.id===a.obra), art=w&&typeof ARTISTS!=="undefined"&&ARTISTS[w.a]?ARTISTS[w.a].name:"";
  t.textContent=a.nome;
  if(!w){ s.textContent=""; return; }
  const i=document.createElement("i"); i.textContent=w.t;
  if(w.t===a.nome) s.replaceChildren("de "+art);
  else s.replaceChildren("em ",i,art?", de "+art:"");
}
function tile(a){
  const b=document.createElement("button"), img=document.createElement("img");
  b.type="button"; b.className="av-tile"; b.dataset.av=a.id; b.setAttribute("aria-label",a.nome);
  img.alt=""; img.loading="lazy"; img.decoding="async"; img.width=72; img.height=72; img.src=src(a);
  b.append(img);
  return b;
}
function build(){
  const box=$("#av-groups");
  if(box.childElementCount) return;
  const groups=Object.keys(GROUPS).length?Object.keys(GROUPS):[...new Set(LIST.map(a=>a.g))];
  groups.forEach(g=>{
    const items=LIST.filter(a=>a.g===g); if(!items.length) return;
    const sec=document.createElement("section"), h=document.createElement("h3"), grid=document.createElement("div");
    h.className="av-h"; h.id="av-g-"+g; h.textContent=GROUPS[g]||g;
    grid.className="av-grid"; grid.setAttribute("role","group"); grid.setAttribute("aria-labelledby",h.id);
    items.forEach(a=>grid.append(tile(a)));
    sec.append(h,grid); box.append(sec);
  });
}
function sync(){
  const a=current(), id=a?a.id:LETTER, acc=account();
  paint($("#av-big"),acc);
  caption(a);
  sheet.querySelectorAll(".av-tile").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.av===id)));
  sheet.querySelector('.linkbtn[data-av="'+LETTER+'"]').hidden=!a;
}
function choose(id){
  if(!valid(id)) return;
  GBStore.set(KEY,id);
  sync();
  // "Ficar sem foto" some depois do toque: o foco passa para o primeiro rosto
  if(id===LETTER) sheet.querySelector(".av-tile").focus({preventScroll:true});
}
function open(acc){
  if(typeof acc==="function") account=acc;
  build(); sync();
  GBAuth.openSheet(sheet);
  const on=sheet.querySelector('.av-tile[aria-pressed="true"]'); if(on) on.focus({preventScroll:true});
}
if(sheet){
  sheet.addEventListener("click",e=>{
    if(e.target===sheet||e.target.closest("[data-close]")){ GBAuth.closeSheet(sheet); return; }
    const b=e.target.closest("[data-av]"); if(b) choose(b.dataset.av);
  });
}

return {KEY,LETTER,list:LIST,byId,current,chosen,valid,src,paint,open};
})();
