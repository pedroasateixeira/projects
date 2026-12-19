/* Turmas: grupos fechados de amigos que comentam as obras juntos.
   Só dados (Cloud Firestore); as telas ficam em js/conversa.js.

   No banco (regras em firebase/firestore.rules):
   - turmas/{tid} = { nome, dono, convite, criada, tema, epocas, livre }
       tema "dia": a obra do dia do app; tema "epocas": todo dia uma obra das épocas escolhidas
       (para um professor dar aula sobre um período). livre false: só frases prontas.
   - turmas/{tid}/membros/{uid} = { nome, avatar, convite, desde }
   - turmas/{tid}/msgs/{mid} = { autor, obra, texto | frase, x, y, resp, reac: {uid: reação}, criada }
       x e y (0 a 1) marcam um comentário em cima da pintura
   - turmas/{tid}/vereditos/{obra} = { votos: {uid: opção} }
   - convites/{código} = { turma, nome, dono, criado }   o link de convite leva o código
   - denuncias/{id}                                       vai para a moderação
   - users/{uid}.turmas e users/{uid}.maior               turmas da pessoa e idade declarada

   Mensagens livres só para quem declarou 18 anos ou mais. Os demais usam as frases prontas
   (FRASES), que também servem para quem quer responder rápido.
   Precisa de js/storage.js e js/cloud.js (GBCloud.fire). */
const GBTurmas=(()=>{
"use strict";
const FRASES=[
  ["obra-prima","Obra-prima. Sem defeitos."],["nao-entendi","Não entendi nada 🤔"],["sobrinho","Meu sobrinho faria igual 🖍️"],
  ["olha-isso","Olha isso aqui 👀"],["que-cara","Que cara é essa? 😂"],["nariz","Repara no nariz 👃"],
  ["cores","Essas cores são lindas 🎨"],["medo","Deu até medo 😱"],["eu-hoje","Eu hoje 😅"],
  ["detalhe","Que detalhe incrível 🔍"],["quero-ver","Quero ver essa ao vivo"],["concordo","Concordo 👍"],
  ["discordo","Discordo total 🙅"],["kkk","kkkkkkkk"],["pegou","Agora você me pegou 🧐"]
].map(([id,t])=>({id,t}));
const REACOES=[{id:"riso",e:"😂",n:"Rir"},{id:"uau",e:"😮",n:"Uau"},{id:"amor",e:"❤️",n:"Amei"},{id:"hmm",e:"🧐",n:"Hmm"}];
const VEREDITOS=[{id:"prima",e:"🖼️",t:"Obra-prima"},{id:"naoentendi",e:"🤔",t:"Não entendi"},{id:"sobrinho",e:"🖍️",t:"Meu sobrinho faria"}];
const MAX_TURMAS=20, MAX_MEMBROS=30, MAX_TEXTO=280;
const EPOCAS=PERIODS.map(p=>p.id);
/* Configurações da turma, com os valores de antes delas existirem. */
function config(t){
  const epocas=Array.isArray(t&&t.epocas)?t.epocas.filter(e=>EPOCAS.includes(e)):[];
  return {tema:t&&t.tema==="epocas"&&epocas.length?"epocas":"dia",epocas,livre:!(t&&t.livre===false)};
}
function limparConfig(o={}){
  const epocas=[...new Set((o.epocas||[]).filter(e=>EPOCAS.includes(e)))];
  return {tema:o.tema==="epocas"?"epocas":"dia",epocas:o.tema==="epocas"?epocas:[],livre:o.livre!==false};
}
/* Obra da turma no dia: a do app, ou uma das épocas escolhidas (a mesma para todos da turma). */
function obraDoDia(t,d=new Date()){
  const c=config(t); if(c.tema!=="epocas") return null;
  let pool=poolDoDia(dayNum(d)).filter(w=>c.epocas.includes(w.p));
  if(!pool.length) pool=WORKS.filter(w=>c.epocas.includes(w.p));
  if(!pool.length) return null;
  return pool[(dayNum(d)+hash(t.id))%pool.length];
}
const BLOQ="gb-bloqueados", ATUAL="gb-turma-atual", VISTO="gb-turma-visto";
// até quando a pessoa já viu a conversa; por conta, para duas contas no mesmo aparelho não se confundirem
const chaveVisto=tid=>VISTO+"-"+(fire?fire.uid+"-":"")+tid;

let fire=null, turmas=[], membros={}, maior=null, pronto=false, unsubs=[];
const subs=new Set();
const emit=()=>subs.forEach(f=>{ try{ f(); }catch(e){ console.warn(e); } });
const ms=t=>t&&typeof t.toMillis==="function"?t.toMillis():typeof t==="number"?t:t&&t.seconds?t.seconds*1000:Date.now();
const fail=e=>({ok:false,code:e&&e.code||"unknown"});
const temLink=s=>/(https?:|www\.)/i.test(s);
function codigoNovo(){
  const a="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", b=new Uint32Array(20);
  crypto.getRandomValues(b); return [...b].map(x=>a[x%a.length]).join("");
}
const P=(...p)=>fire.F.doc(fire.db,...p);
const C=(...p)=>fire.F.collection(fire.db,...p);

/* ---------- conta ---------- */
async function iniciar(){
  parar();
  try{ fire=await GBCloud.fire(); }catch(e){ fire=null; }
  if(!fire){ pronto=true; emit(); return; }
  try{
    const u=await fire.F.getDoc(P("users",fire.uid)), d=u.exists()?u.data():{};
    maior=typeof d.maior==="boolean"?d.maior:null;
    const ids=Array.isArray(d.turmas)?d.turmas:[];
    const lidas=await Promise.all(ids.map(id=>fire.F.getDoc(P("turmas",id)).then(s=>s.exists()?{id,...s.data()}:null).catch(()=>null)));
    turmas=lidas.filter(Boolean);
    if(turmas.length!==ids.length) salvarLista().catch(()=>{});     // tira da lista turmas que acabaram
    turmas.forEach(ouvirMembros);
  }catch(e){ console.warn("Turmas indisponíveis:",e.code||e); }
  pronto=true; emit();
}
function parar(){ unsubs.forEach(f=>f()); unsubs=[]; turmas=[]; membros={}; maior=null; pronto=false; fire=null; }
function ouvirMembros(t){
  // nome e configurações mudam quando quem criou edita a turma
  unsubs.push(fire.F.onSnapshot(P("turmas",t.id),s=>{ if(!s.exists()) return; Object.assign(t,s.data()); emit(); },()=>{}));
  // se a pessoa foi tirada da turma (ou a turma acabou), ela some da lista
  const fora=()=>{ if(!fire||!turmas.some(x=>x.id===t.id)) return; turmas=turmas.filter(x=>x.id!==t.id); salvarLista().catch(()=>{}); emit(); };
  unsubs.push(fire.F.onSnapshot(C("turmas",t.id,"membros"),s=>{
    const m={}; s.docs.forEach(d=>{ m[d.id]=d.data(); }); membros[t.id]=m;
    if(fire&&!m[fire.uid]) return fora();
    emit();
  },e=>{ if(e&&e.code==="permission-denied") fora(); }));
}
const salvarLista=()=>fire.F.setDoc(P("users",fire.uid),{turmas:turmas.map(t=>t.id),updatedAt:fire.F.serverTimestamp()},{merge:true});
const meuNome=()=>{ const u=fire&&fire.user; return ((u&&u.displayName)||"").trim().split(/\s+/)[0].slice(0,40); };
const minhaFoto=()=>{ const a=typeof GBAvatar!=="undefined"?GBAvatar.chosen():null; return a&&GBAvatar.byId(a)?a:null; };

/* ---------- turmas ---------- */
async function criar(nome,eu,opcoes={}){
  if(!fire) return {ok:false,code:"no-user"};
  if(turmas.length>=MAX_TURMAS) return {ok:false,code:"limite"};
  nome=String(nome||"").trim().slice(0,40); eu=String(eu||"").trim().slice(0,40);
  if(!nome||!eu) return {ok:false,code:"vazio"};
  const cfg=limparConfig(opcoes); if(cfg.tema==="epocas"&&!cfg.epocas.length) return {ok:false,code:"epocas"};
  try{
    const F=fire.F, ref=F.doc(C("turmas")), tid=typeof ref==="string"?ref.split("/").pop():ref.id, cod=codigoNovo(), b=F.writeBatch(fire.db);
    b.set(ref,{nome,dono:fire.uid,convite:cod,criada:F.serverTimestamp(),...cfg});
    b.set(P("turmas",tid,"membros",fire.uid),{nome:eu,avatar:minhaFoto(),convite:cod,desde:F.serverTimestamp()});
    b.set(P("convites",cod),{turma:tid,nome,dono:fire.uid,criado:F.serverTimestamp()});
    await b.commit();
    const t={id:tid,nome,dono:fire.uid,convite:cod,...cfg};
    turmas.push(t); ouvirMembros(t); await salvarLista();
    GBStore.set(ATUAL,tid); emit();
    return {ok:true,turma:t};
  }catch(e){ return fail(e); }
}
/* Convite aberto pelo link: em que turma a pessoa vai entrar. */
async function convite(cod){
  if(!/^[A-Za-z0-9]{16,32}$/.test(cod||"")) return {ok:false,code:"convite"};
  if(!fire) return {ok:false,code:"no-user"};
  try{
    const s=await fire.F.getDoc(P("convites",cod));
    if(!s.exists()) return {ok:false,code:"convite"};
    const d=s.data(); return {ok:true,turma:d.turma,nome:d.nome,ja:turmas.some(t=>t.id===d.turma)};
  }catch(e){ return fail(e); }
}
async function entrar(cod,eu){
  const c=await convite(cod); if(!c.ok) return c;
  if(c.ja){ GBStore.set(ATUAL,c.turma); emit(); return {ok:true,turma:turmas.find(t=>t.id===c.turma)}; }
  if(turmas.length>=MAX_TURMAS) return {ok:false,code:"limite"};
  eu=String(eu||"").trim().slice(0,40); if(!eu) return {ok:false,code:"vazio"};
  try{
    const F=fire.F;
    await F.setDoc(P("turmas",c.turma,"membros",fire.uid),{nome:eu,avatar:minhaFoto(),convite:cod,desde:F.serverTimestamp()});
    // as regras do banco não contam pessoas: quem passa do limite sai na hora
    const ms=await F.getDocs(C("turmas",c.turma,"membros"));
    if(ms.size>MAX_MEMBROS){ await F.deleteDoc(P("turmas",c.turma,"membros",fire.uid)).catch(()=>{}); return {ok:false,code:"cheia"}; }
    const s=await F.getDoc(P("turmas",c.turma)), t={id:c.turma,...s.data()};
    turmas.push(t); ouvirMembros(t); await salvarLista();
    GBStore.set(ATUAL,t.id); emit();
    return {ok:true,turma:t};
  }catch(e){ return fail(e); }
}
async function sair(tid){
  try{
    await fire.F.deleteDoc(P("turmas",tid,"membros",fire.uid));
    turmas=turmas.filter(t=>t.id!==tid); await salvarLista(); emit(); return {ok:true};
  }catch(e){ return fail(e); }
}
/* Só quem criou: apaga mensagens, votos, membros, convite e a turma. */
async function apagar(tid){
  const t=turmas.find(x=>x.id===tid); if(!t||t.dono!==fire.uid) return {ok:false,code:"permission-denied"};
  try{
    const F=fire.F;
    for(const col of ["msgs","vereditos"]){
      const s=await F.getDocs(C("turmas",tid,col));
      for(let i=0;i<s.docs.length;i+=400){ const b=F.writeBatch(fire.db); s.docs.slice(i,i+400).forEach(d=>b.delete(d.ref)); await b.commit(); }
    }
    const m=await F.getDocs(C("turmas",tid,"membros")), b=F.writeBatch(fire.db);
    m.docs.filter(d=>d.id!==fire.uid).forEach(d=>b.delete(d.ref));
    b.delete(P("convites",t.convite));
    await b.commit();
    await F.deleteDoc(P("turmas",tid,"membros",fire.uid));
    await F.deleteDoc(P("turmas",tid));
    turmas=turmas.filter(x=>x.id!==tid); await salvarLista(); emit(); return {ok:true};
  }catch(e){ return fail(e); }
}
async function novoConvite(tid){
  const t=turmas.find(x=>x.id===tid); if(!t||t.dono!==fire.uid) return {ok:false,code:"permission-denied"};
  try{
    const F=fire.F, cod=codigoNovo(), b=F.writeBatch(fire.db);
    b.update(P("turmas",tid),{convite:cod});
    b.set(P("convites",cod),{turma:tid,nome:t.nome,dono:fire.uid,criado:F.serverTimestamp()});
    if(t.convite) b.delete(P("convites",t.convite));
    await b.commit(); t.convite=cod; emit(); return {ok:true,convite:cod};
  }catch(e){ return fail(e); }
}
/* Só quem criou: nome e configurações. O convite leva o nome novo. */
async function configurar(tid,{nome,...opcoes}){
  const t=turmas.find(x=>x.id===tid); if(!t||t.dono!==fire.uid) return {ok:false,code:"permission-denied"};
  nome=String(nome||"").trim().slice(0,40); if(!nome) return {ok:false,code:"vazio"};
  const cfg=limparConfig(opcoes); if(cfg.tema==="epocas"&&!cfg.epocas.length) return {ok:false,code:"epocas"};
  try{
    const F=fire.F, b=F.writeBatch(fire.db);
    b.update(P("turmas",tid),{nome,...cfg});
    if(nome!==t.nome&&t.convite) b.update(P("convites",t.convite),{nome});
    await b.commit(); Object.assign(t,{nome,...cfg}); emit(); return {ok:true};
  }catch(e){ return fail(e); }
}
async function remover(tid,uid){
  try{ await fire.F.deleteDoc(P("turmas",tid,"membros",uid)); return {ok:true}; }catch(e){ return fail(e); }
}
async function meuNomeNa(tid,nome){
  nome=String(nome||"").trim().slice(0,40); if(!nome) return {ok:false,code:"vazio"};
  try{ await fire.F.updateDoc(P("turmas",tid,"membros",fire.uid),{nome}); return {ok:true}; }catch(e){ return fail(e); }
}
/* A foto de perfil acompanha a pessoa em todas as turmas. */
GBStore.on("gb-avatar",()=>{ if(!fire) return; const a=minhaFoto();
  turmas.forEach(t=>{ const m=membros[t.id]&&membros[t.id][fire.uid]; if(m&&(m.avatar||null)!==a) fire.F.updateDoc(P("turmas",t.id,"membros",fire.uid),{avatar:a}).catch(()=>{}); }); });

/* ---------- mensagens ---------- */
const lerMsg=d=>{ const x=d.data({serverTimestamps:"estimate"})||{}; return {id:d.id,autor:x.autor,obra:x.obra||null,texto:x.texto||"",frase:x.frase||"",x:x.x,y:x.y,resp:x.resp||null,reac:x.reac||{},criada:ms(x.criada)}; };
/* Escuta as mensagens da turma (de uma obra, ou as mais recentes de todas). */
function ouvir(tid,{obra}={},cb){
  if(!fire) return ()=>{};
  const F=fire.F, q=obra?F.query(C("turmas",tid,"msgs"),F.where("obra","==",obra)):F.query(C("turmas",tid,"msgs"),F.orderBy("criada","desc"),F.limit(120));
  return F.onSnapshot(q,s=>cb(s.docs.map(lerMsg).sort((a,b)=>a.criada-b.criada)),e=>cb(null,e));
}
/* Mensagens que chegaram depois de um momento (para o aviso na aba Turma). Lê no máximo 10. */
function ouvirNovas(tid,desde,cb){
  if(!fire) return ()=>{};
  const F=fire.F, q=F.query(C("turmas",tid,"msgs"),F.where("criada",">",new Date(desde||0)),F.orderBy("criada"),F.limit(10));
  return F.onSnapshot(q,s=>cb(s.docs.map(lerMsg)),()=>cb([]));
}
async function enviar(tid,{obra=null,texto,frase,x,y,resp}={}){
  if(!fire) return {ok:false,code:"no-user"};
  const d={autor:fire.uid,obra:obra||null,criada:fire.F.serverTimestamp()};
  if(texto!=null){
    texto=String(texto).replace(/\s+\n/g,"\n").trim().slice(0,MAX_TEXTO);
    if(!texto) return {ok:false,code:"vazio"};
    if(temLink(texto)) return {ok:false,code:"link"};
    if(maior!==true) return {ok:false,code:"idade"};
    if(!config(turmas.find(t=>t.id===tid)).livre) return {ok:false,code:"livre"};
    d.texto=texto;
  } else if(frase&&FRASES.some(f=>f.id===frase)) d.frase=frase;
  else return {ok:false,code:"vazio"};
  if(typeof x==="number"&&typeof y==="number"&&obra){ d.x=Math.min(1,Math.max(0,+x.toFixed(4))); d.y=Math.min(1,Math.max(0,+y.toFixed(4))); }
  if(resp) d.resp=resp;
  try{ await fire.F.addDoc(C("turmas",tid,"msgs"),d); GBStore.set(chaveVisto(tid),Date.now()); return {ok:true}; }catch(e){ return fail(e); }
}
async function reagir(tid,mid,r){
  try{ await fire.F.updateDoc(P("turmas",tid,"msgs",mid),{["reac."+fire.uid]:r?r:fire.F.deleteField()}); return {ok:true}; }catch(e){ return fail(e); }
}
async function apagarMsg(tid,mid){ try{ await fire.F.deleteDoc(P("turmas",tid,"msgs",mid)); return {ok:true}; }catch(e){ return fail(e); } }
async function denunciar(tid,m,motivo){
  try{
    await fire.F.addDoc(C("denuncias"),{turma:tid,msg:m.id,autor:m.autor,texto:(m.texto||textoFrase(m.frase)).slice(0,300),motivo,por:fire.uid,criada:fire.F.serverTimestamp()});
    return {ok:true};
  }catch(e){ return fail(e); }
}

/* ---------- veredito ---------- */
function ouvirVeredito(tid,obra,cb){
  if(!fire) return ()=>{};
  return fire.F.onSnapshot(P("turmas",tid,"vereditos",obra),s=>cb((s.exists()&&s.data().votos)||{}),()=>cb({}));
}
async function votar(tid,obra,op){
  try{
    const F=fire.F;
    if(op) await F.setDoc(P("turmas",tid,"vereditos",obra),{votos:{[fire.uid]:op}},{merge:true});
    else await F.updateDoc(P("turmas",tid,"vereditos",obra),{["votos."+fire.uid]:F.deleteField()});
    return {ok:true};
  }catch(e){ return fail(e); }
}

/* ---------- idade declarada ---------- */
async function declararIdade(ehMaior){
  if(!fire) return {ok:false,code:"no-user"};
  try{ await fire.F.setDoc(P("users",fire.uid),{maior:!!ehMaior,updatedAt:fire.F.serverTimestamp()},{merge:true}); maior=!!ehMaior; emit(); return {ok:true}; }
  catch(e){ return fail(e); }
}

/* ---------- bloquear (só neste aparelho) ---------- */
const bloqueados=()=>GBStore.get(BLOQ,{});
function bloquear(uid,on){ const b=bloqueados(); if(on) b[uid]=1; else delete b[uid]; GBStore.set(BLOQ,b); emit(); }

/* ---------- excluir conta ---------- */
async function limparConta(){
  if(!fire){ try{ fire=await GBCloud.fire(); }catch(e){} }
  if(!fire) return;
  const F=fire.F, uid=fire.uid;
  for(const t of [...turmas]){
    if(t.dono===uid){ await apagar(t.id).catch(()=>{}); continue; }
    try{
      const s=await F.getDocs(F.query(C("turmas",t.id,"msgs"),F.where("autor","==",uid)));
      for(let i=0;i<s.docs.length;i+=400){ const b=F.writeBatch(fire.db); s.docs.slice(i,i+400).forEach(d=>b.delete(d.ref)); await b.commit(); }
      const v=await F.getDocs(C("turmas",t.id,"vereditos"));
      await Promise.all(v.docs.filter(d=>d.data().votos&&d.data().votos[uid]).map(d=>F.updateDoc(d.ref,{["votos."+uid]:F.deleteField()})));
      await F.deleteDoc(P("turmas",t.id,"membros",uid));
    }catch(e){ console.warn("Turma não limpa:",t.id,e.code||e); }
  }
  try{ Object.keys(localStorage).filter(k=>k.startsWith(VISTO+"-"+uid+"-")).forEach(k=>localStorage.removeItem(k)); }catch(e){}
  turmas=[]; emit();
}

const textoFrase=id=>{ const f=FRASES.find(x=>x.id===id); return f?f.t:"…"; };
GBCloud.subscribe(st=>{
  if(st.signedIn&&!fire&&!iniciar.rodando){ iniciar.rodando=true; iniciar().finally(()=>{ iniciar.rodando=false; }); }
  else if(!st.signedIn&&st.known&&(fire||turmas.length)){ parar(); pronto=true; emit(); }
});

return {
  FRASES,REACOES,VEREDITOS,MAX_MEMBROS,MAX_TEXTO,
  subscribe(f){ subs.add(f); return ()=>subs.delete(f); },
  state:()=>({pronto,logado:!!fire,uid:fire&&fire.uid,turmas:turmas.slice(),maior,nomeSugerido:meuNome()}),
  membros:tid=>membros[tid]||{},
  atual(){ const id=GBStore.get(ATUAL,null); return turmas.find(t=>t.id===id)||turmas[0]||null; },
  escolher(tid){ GBStore.set(ATUAL,tid); emit(); },
  visto:(tid,t)=>t==null?GBStore.get(chaveVisto(tid),0):GBStore.set(chaveVisto(tid),t),
  bloqueados,bloquear,textoFrase,temLink,
  criar,convite,entrar,sair,apagar,novoConvite,remover,meuNomeNa,configurar,config,obraDoDia,EPOCAS,
  ouvir,ouvirNovas,enviar,reagir,apagarMsg,denunciar,ouvirVeredito,votar,declararIdade,limparConta,
  linkConvite:t=>location.origin+location.pathname.replace(/[^/]*$/,"")+"#turma="+t.convite
};
})();
