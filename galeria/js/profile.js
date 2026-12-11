/* Tela de entrada (login) e menu do perfil no topo.
   Carregado por último: usa window.GALERIA, GBCloud e GBStore. */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const SEEN="gb-welcome";                       // "user" | "guest" | vazio (ainda não escolheu)
const G=window.GALERIA;

/* Conta atual. Antes de o Firebase confirmar, usa a última conta conhecida. */
const account=()=>{ const st=GBCloud.state(); return (st.signedIn||st.known)?st:(GBCloud.cached()?Object.assign({signedIn:true},GBCloud.cached()):{signedIn:false}); };
const esc=s=>String(s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));

/* ---------- Tela de entrada ---------- */
const wel=$("#welcome"), welGuest=$("#wel-guest"), welErr=$("#wel-err");
function showWelcome(){ welErr.textContent=""; wel.hidden=false; document.body.classList.add("lock"); wel.querySelector(".wel-card").focus({preventScroll:true}); }
function hideWelcome(mode){ GBStore.set(SEEN,mode); wel.hidden=true; document.documentElement.classList.remove("first-run"); if(!document.querySelector(".sheet:not([hidden])")) document.body.classList.remove("lock"); }
welGuest.addEventListener("click",()=>hideWelcome("guest"));

/* Aparece na primeira visita. Não aparece para quem já escolheu, já tem conta
   ou abriu um link compartilhado (que vai direto para a obra). */
if(!GBStore.get(SEEN,null)&&!GBCloud.cached()&&!location.hash) showWelcome();

/* ---------- Menu do perfil ---------- */
const btn=$("#profile-btn"), menu=$("#pmenu"), back=$("#pm-backdrop");
const PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.6-3.6 3.5-5.5 7-5.5s6.4 1.9 7 5.5"/></svg>';
function avatar(el,a){
  el.classList.toggle("guest",!a.signedIn);
  if(a.signedIn&&(a.name||a.email)) el.textContent=(a.name||a.email).trim()[0].toUpperCase();
  else el.innerHTML=PERSON;
}
function render(){
  const a=account();
  avatar($("#pav"),a); avatar($("#pm-av"),a);
  $("#pm-name").textContent=a.signedIn?(a.name||"Sua conta"):"Visitante";
  $("#pm-sub").textContent=a.signedIn?a.email:"Crie uma conta para não perder suas favoritas.";
  $("#pm-auth-t").textContent=a.signedIn?"Sair da conta":"Entrar ou criar conta";
  const n=G.favs.list().length; $("#pm-count").textContent=n?String(n):"";
  $("#fav-note").textContent=a.signedIn?"Guardadas na sua conta e em todos os seus aparelhos.":"Ficam guardadas neste aparelho.";
  $("#fav-cta").hidden=!!a.signedIn||!n;
}
function openMenu(){
  render();
  const r=btn.getBoundingClientRect();
  menu.style.top=(r.bottom+8)+"px"; menu.style.right=Math.max(12,innerWidth-r.right)+"px";
  menu.hidden=false; back.hidden=false; btn.setAttribute("aria-expanded","true");
  GBNav.open("menu",o=>closeMenu(false,o));
  menu.querySelector(".pm-item").focus({preventScroll:true});
}
function closeMenu(focusBtn,o){
  if(menu.hidden) return;
  menu.hidden=true; back.hidden=true; btn.setAttribute("aria-expanded","false");
  if(!(o&&o.fromHistory)) GBNav.closed("menu");
  if(focusBtn) btn.focus({preventScroll:true});
}
btn.addEventListener("click",()=>menu.hidden?openMenu():closeMenu(true));
back.addEventListener("click",()=>closeMenu(false));
addEventListener("keydown",e=>{
  if(menu.hidden) return;
  if(e.key==="Escape"){ closeMenu(true); return; }
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    e.preventDefault();
    const items=[...menu.querySelectorAll(".pm-item")], i=items.indexOf(document.activeElement);
    items[(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length].focus();
  }
});
const goto=id=>GBViews.show(id);
menu.addEventListener("click",async e=>{
  const it=e.target.closest("[data-pm]"); if(!it) return;
  const act=it.dataset.pm; closeMenu(false);
  if(act==="favs") goto("favoritas");
  else if(act==="settings") goto("ajustes");
  else if(account().signedIn){ await GBCloud.signOut(); G.toast("Você saiu. Suas favoritas continuam salvas na sua conta."); }
  else GBNav.after(()=>GBAuth.open());
});

/* Mantém tudo em dia quando a conta ou as favoritas mudam. */
let wasSigned=account().signedIn;
GBCloud.subscribe(st=>{
  render();
  if(st.signedIn&&!wel.hidden) hideWelcome("user");
  if(wasSigned&&st.known&&!st.signedIn){ GBStore.set(SEEN,null); showWelcome(); }   // saiu da conta
  wasSigned=st.signedIn;
});
GBStore.on("gb-favs",render);
render();
})();
