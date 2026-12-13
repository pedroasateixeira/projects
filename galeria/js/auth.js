/* Telas de conta: escolher como entrar (Apple, Google ou e-mail), formulário de
   e-mail (entrar, criar conta, esqueci a senha), convite para receber novidades
   (consentimento de marketing, sempre opcional e desmarcado) e exclusão da conta.
   Carregado depois de js/settings.js; usa GBCloud, GBNav e window.GALERIA. */
const GBAuth=(()=>{
"use strict";
const $=s=>document.querySelector(s);
const G=window.GALERIA;
const SEEN="gb-welcome";

const LOGO={
  apple:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.84.86-3.6 2.18-1.54 2.67-.39 6.62 1.1 8.79.73 1.06 1.6 2.25 2.74 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.08 2.65-2.14.84-1.23 1.18-2.42 1.2-2.48-.03-.01-2.3-.88-2.32-3.51zM14.2 6.13c.6-.74 1.01-1.75.9-2.77-.87.04-1.93.58-2.55 1.31-.56.65-1.05 1.69-.92 2.69.97.08 1.97-.49 2.57-1.23z"/></svg>',
  google:'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  email:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m4 7 8 6 8-6"/></svg>'
};
const LABEL={apple:"Continuar com a Apple",google:"Continuar com o Google",email:"Continuar com e-mail"};

/* Botões das formas de entrar ativas (js/firebase-config.js). */
const button=k=>`<button class="btn abtn abtn-${k}" type="button" data-provider="${k}">${LOGO[k]}<span>${LABEL[k]}</span></button>`;
function renderButtons(){
  const on=GBCloud.providers();
  document.querySelectorAll("[data-auth-btns]").forEach(box=>{
    box.innerHTML=["apple","google","email"].filter(k=>on[k]).map(button).join("");
  });
}

/* ---------- camadas (sheet) com foco preso e botão voltar ---------- */
const openers=new Map(), trapped=new WeakSet();
function openSheet(el){
  if(!el.hidden) return;
  if(!trapped.has(el)){ trapped.add(el); el.addEventListener("keydown",trap); }   // camadas de outros arquivos (ex.: foto de perfil)
  openers.set(el.id,document.activeElement);
  el.hidden=false; document.body.classList.add("lock");
  GBNav.open(el.id,o=>closeSheet(el,o));
  const f=focusables(el)[0]; if(f) f.focus({preventScroll:true});
}
function closeSheet(el,o){
  if(el.hidden) return;
  el.hidden=true;
  if(!document.querySelector(".sheet:not([hidden]),.welcome:not([hidden]),.layer:not([hidden])")) document.body.classList.remove("lock");
  if(!(o&&o.fromHistory)) GBNav.closed(el.id);
  const op=openers.get(el.id); if(op&&op.focus&&document.contains(op)) op.focus({preventScroll:true});
}
const focusables=el=>[...el.querySelectorAll("button,a[href],input,select,textarea")].filter(x=>!x.disabled&&!x.closest("[hidden]")&&x.offsetParent!==null);
function trap(e){
  const el=e.currentTarget;
  if(e.key==="Escape"&&el.id!=="welcome"&&el.id!=="optin"){ e.preventDefault(); closeSheet(el); return; }
  if(e.key!=="Tab") return;
  const f=focusables(el), i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){ e.preventDefault(); f[f.length-1].focus(); }
  else if(!e.shiftKey&&i===f.length-1){ e.preventDefault(); f[0].focus(); }
}
["#auth","#optin","#del","#welcome"].forEach(s=>{ const el=$(s); trapped.add(el); el.addEventListener("keydown",trap); });
["#auth","#del"].forEach(s=>{ const el=$(s);
  el.addEventListener("click",e=>{ if(e.target===el||e.target.closest("[data-close]")) closeSheet(el); });
});

/* ---------- entrar ---------- */
const auth=$("#auth"), form=$("#auth-form"), pick=$("#auth-pick"), err=$("#auth-err");
let mode="in", busy=false;
/* Quem criou a conta pelo Google (ou pela Apple) não tem senha: quando o e-mail
   já existe, a senha não confere ou a pessoa pede uma senha nova, o formulário
   oferece o botão do Google logo abaixo da mensagem. As mensagens não dizem se o
   e-mail tem conta: o Firebase protege contra descobrir cadastros. */
const SEM_SENHA=new Set(["auth/invalid-credential","auth/wrong-password","auth/user-not-found","auth/email-already-in-use"]);
const alt=$("#auth-alt");
function offerOthers(){
  const on=GBCloud.providers(), ks=["apple","google"].filter(k=>on[k]);
  alt.innerHTML=ks.map(button).join(""); alt.hidden=!ks.length;
  return !ks.length?"":` Se você entrou antes ${ks.length>1?"pela Apple ou pelo Google":ks[0]==="apple"?"pela Apple":"pelo Google"}, use o botão abaixo.`;
}
function clearErr(){ err.textContent=""; alt.hidden=true; alt.innerHTML=""; }

function setMode(m){
  mode=m;
  form.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===m));
  $("#f-name").hidden=m!=="up"; $("#pw-hint").hidden=m!=="up"; $("#auth-forgot").hidden=m!=="in";
  form.password.autocomplete=m==="up"?"new-password":"current-password";
  $("#auth-submit").textContent=m==="up"?"Criar conta":"Entrar";
  $("#auth-t").textContent=m==="up"?"Criar conta":"Entrar com e-mail";
  clearErr();
}
function showForm(on){
  pick.hidden=on; form.hidden=!on; clearErr();
  $("#auth-t").textContent=on?(mode==="up"?"Criar conta":"Entrar com e-mail"):"Entrar ou criar conta";
  if(on) setTimeout(()=>form.email.focus({preventScroll:true}),30);
}
const NOTA=$("#auth-pick .set-note"), NOTA_PADRAO=NOTA.textContent;
function open(opts={}){
  NOTA.textContent=opts.nota||NOTA_PADRAO;   // por que pedimos o login agora (convite, criar turma...)
  clearErr(); showForm(!!opts.email); if(opts.email) setMode(opts.mode||"in");
  openSheet(auth);
}
function done(r,where){
  if(r.ok){
    GBStore.set(SEEN,"user");
    if(!auth.hidden) closeSheet(auth);
    if(r.verifySent) G.toast("Conta criada. Enviamos um link para confirmar seu e-mail.");
    else G.toast("Pronto, você entrou");
    return true;
  }
  if(r.code==="auth/popup-closed-by-user"||r.code==="auth/cancelled-popup-request"||r.code==="auth/user-cancelled") return false;
  where.textContent=GBCloud.errorText(r.code)+(where===err&&SEM_SENHA.has(r.code)?offerOthers():""); return false;
}

document.addEventListener("click",async e=>{
  const o=e.target.closest("[data-auth-open]"); if(o){ e.preventDefault(); open(); return; }
  const b=e.target.closest("[data-provider]"); if(!b||busy) return;
  const p=b.dataset.provider, inWelcome=!!b.closest("#welcome");
  if(p==="email"){ open({email:true}); return; }
  busy=true; b.disabled=true; const where=inWelcome?$("#wel-err"):err; where.textContent="";
  const r=await GBCloud.signIn(p);
  busy=false; b.disabled=false; done(r,where);
});
form.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
$("#auth-back").addEventListener("click",()=>showForm(false));

/* Validação ao sair do campo e no envio; o erro some assim que a pessoa corrige. */
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
function check(field){
  const v=field.value;
  if(field.name==="email") return !v.trim()?"Digite seu e-mail.":emailOK(v)?"":"Confira o e-mail: parece que falta alguma coisa.";
  if(field.name==="password") return !v?"Digite sua senha.":(mode==="up"&&v.length<8)?"Use uma senha com pelo menos 8 caracteres.":"";
  return "";
}
form.addEventListener("focusout",e=>{ if(e.target.name&&e.target.value){ const m=check(e.target); e.target.setAttribute("aria-invalid",!!m); if(m) err.textContent=m; } });
form.addEventListener("input",e=>{ if(e.target.getAttribute("aria-invalid")==="true"&&!check(e.target)){ e.target.setAttribute("aria-invalid","false"); err.textContent=""; } });
form.addEventListener("submit",async e=>{
  e.preventDefault(); if(busy) return;
  for(const f of [form.email,form.password]){ const m=check(f); if(m){ f.setAttribute("aria-invalid","true"); err.textContent=m; f.focus(); return; } }
  clearErr(); busy=true; const sb=$("#auth-submit"), t=sb.textContent; sb.disabled=true; sb.textContent=mode==="up"?"Criando conta...":"Entrando...";
  const r=mode==="up"?await GBCloud.emailSignUp(form.name.value,form.email.value,form.password.value)
                     :await GBCloud.emailSignIn(form.email.value,form.password.value);
  busy=false; sb.disabled=false; sb.textContent=t;
  if(done(r,err)){ form.reset(); }
});
$("#auth-forgot").addEventListener("click",async()=>{
  clearErr();
  if(!emailOK(form.email.value)){ err.textContent="Digite seu e-mail acima e toque de novo em “Esqueci minha senha”."; form.email.focus(); return; }
  const r=await GBCloud.resetPassword(form.email.value);
  err.textContent=r.ok?"Se este e-mail tiver conta com senha, o link para criar uma nova chega em alguns minutos. Confira também a caixa de spam."+offerOthers().replace("use o botão abaixo","não há senha: use o botão abaixo"):GBCloud.errorText(r.code);
});

/* ---------- novidades por e-mail (consentimento) ---------- */
const optin=$("#optin"); let asked=false;
async function answer(on){ closeSheet(optin); const r=await GBCloud.setMarketing(on); if(r.ok&&on) G.toast("Combinado. Você vai receber nossas novidades."); }
$("#optin-yes").addEventListener("click",()=>answer(true));
$("#optin-no").addEventListener("click",()=>answer(false));
GBCloud.subscribe(st=>{
  if(st.signedIn&&st.synced&&!st.marketingAsked&&!asked){
    asked=true;
    setTimeout(()=>{ if(GBCloud.state().signedIn&&!GBCloud.state().marketingAsked&&$("#welcome").hidden&&auth.hidden) openSheet(optin); },1200);
  }
  if(!st.signedIn) asked=false;
});

/* ---------- excluir conta ---------- */
const del=$("#del");
function openDelete(){
  const st=GBCloud.state(); if(!st.signedIn) return;
  $("#del-err").textContent=""; $("#del-pw").hidden=st.provider!=="email"; $("#del-pw input").value="";
  openSheet(del);
}
$("#del-yes").addEventListener("click",async e=>{
  const b=e.currentTarget; b.disabled=true; b.textContent="Excluindo...";
  const r=await GBCloud.deleteAccount({password:$("#del-pw input").value});
  b.disabled=false; b.textContent="Excluir conta";
  if(r.ok){ closeSheet(del); G.toast("Sua conta foi excluída"); }
  else if(r.code==="auth/missing-password"){ $("#del-err").textContent="Digite sua senha para confirmar."; $("#del-pw input").focus(); }
  else $("#del-err").textContent=GBCloud.errorText(r.code);
});

renderButtons();
return {open,openDelete,openSheet,closeSheet};
})();
