/* Avisos (notificações): o que dizer e quando.
   O mesmo arquivo roda na página, no service worker (sw.js) e no servidor (functions/lib.js),
   para que o aviso seja igual venha de onde vier. Precisa de js/data.js e js/daily.js.

   Tipos de aviso:
   - principal: todo dia, na hora escolhida, com a obra do dia (mesmo para quem já abriu o app:
                aí só mensagens de curiosidade, gosto ou leves, nunca "não perca")
   - volta:     no lugar do principal, para quem sumiu há 3 dias ou mais
   - resgate:   às 21h, só se a sequência (2 dias ou mais) vai acabar hoje
   - turma:     cada interação na turma (vem do servidor): mensagem, resposta, comentário em cima
                da obra, reação, veredito e gente nova. Não conta no limite do dia.
   No máximo 2 avisos do dia (principal ou volta, e resgate). Quem declarou ter menos de 18 anos
   não recebe mensagens de pressão (sequência e resgate): só as leves e as de curiosidade. */
const AVISOS=(()=>{
"use strict";
const MAX_POR_DIA=2, HORA_RESGATE=21, MARCOS=[7,14,30,50,100,200,365];
const corta=(s,n)=>{ s=String(s||""); return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,"")+"…":s; };

/* c: {w (obra), a (artista), p (época), s (sequência), epoca (época preferida), k (dias fora), quem, turma, h (hora)} */
const MODELOS=[
  // ---- principal: curiosidade (vale para todos) ----
  {id:"p-fato",tipo:"principal",cat:"curiosidade",q:c=>c.w.facts&&c.w.facts.length,t:c=>`Você sabia? ${c.w.t}`,b:c=>corta(c.w.facts[0],170)},
  {id:"p-olhe",tipo:"principal",cat:"curiosidade",q:c=>c.w.look&&c.w.look.length,t:()=>"Tem um detalhe que quase ninguém percebe 👀",b:c=>corta(`Em ${c.w.t}: ${c.w.look[0]}`,170)},
  {id:"p-escondeu",tipo:"principal",cat:"curiosidade",q:c=>!c.a.anon,t:c=>`${c.a.name} escondeu algo nesta pintura`,b:c=>`Descubra o que tem em ${c.w.t}. Leva 1 minuto.`},
  {id:"p-perto",tipo:"principal",cat:"curiosidade",t:c=>`Já viu ${c.w.t} de perto?`,b:()=>"Hoje ela está no seu bolso. Toque para ampliar cada detalhe."},
  {id:"p-porque",tipo:"principal",cat:"curiosidade",t:c=>`Por que ${c.w.t} é tão famosa?`,b:c=>`${c.a.name}, ${c.w.y}. A resposta está na obra de hoje.`},
  // ---- principal: gosto da pessoa ----
  {id:"p-epoca",tipo:"principal",cat:"gosto",q:c=>c.epoca&&c.epoca===c.w.p,t:c=>`Você curte ${c.p.name}. Essa é para você`,b:c=>`${c.w.t}, ${deAutor(c.a)}. A obra de hoje tem a sua cara.`},
  {id:"p-gostar",tipo:"principal",cat:"gosto",t:()=>"Você vai gostar desta 🎨",b:c=>`${c.w.t}, ${deAutor(c.a)} (${c.w.y}).`},
  {id:"p-combina",tipo:"principal",cat:"gosto",t:()=>"A obra de hoje combina com você",b:c=>`${c.w.t}. Toque e veja se a gente acertou.`},
  // ---- principal: desafio e urgência leve ----
  {id:"p-quiz",tipo:"principal",cat:"desafio",t:()=>"Quiz do dia: você acerta as 3?",b:c=>`Hoje é ${c.w.t}. Teste o seu olhar em 30 segundos.`,url:()=>"./#hoje"},
  {id:"p-perca",tipo:"principal",cat:"desafio",t:()=>"Não perca a obra de hoje ⏳",b:c=>`À meia-noite ela troca. ${c.w.t}, ${deAutor(c.a)}.`},
  {id:"p-minuto",tipo:"principal",cat:"desafio",t:()=>"1 minuto de arte antes de tudo",b:c=>`${c.w.t} está te esperando.`},
  // ---- principal: sequência (não vai para menores) ----
  {id:"p-fogo",tipo:"principal",cat:"sequencia",q:c=>c.s>=3,t:c=>`${c.s} dias seguidos 🔥`,b:c=>`Mantenha o ritmo. Hoje é ${c.w.t}.`},
  {id:"p-marco",tipo:"principal",cat:"sequencia",q:c=>MARCOS.includes(c.s+1),t:c=>`Hoje você chega a ${c.s+1} dias seguidos!`,b:c=>`Só falta abrir ${c.w.t}. 🏆`},
  // ---- principal: leves (sempre podem sair) ----
  {id:"p-bomdia",tipo:"principal",cat:"leve",q:c=>c.h<12,t:()=>"Bom dia com arte ☀️",b:c=>`${c.w.t}, ${deAutor(c.a)}. Toque para ver.`},
  {id:"p-pausa",tipo:"principal",cat:"leve",t:()=>"Sua pausa de arte de hoje",b:c=>`${c.w.t}, ${deAutor(c.a)}. Toque para ver.`},
  {id:"p-classico",tipo:"principal",cat:"leve",t:c=>"Obra do dia: "+c.w.t,b:c=>`${c.a.name}, ${c.w.y}. Toque para conhecer a história desta obra.`},
  // ---- volta ----
  {id:"v-falta",tipo:"volta",cat:"leve",t:()=>"Sentimos sua falta 🖼️",b:c=>`Desde a sua última visita, ${c.k} obras passaram por aqui. A de hoje é ${c.w.t}.`},
  {id:"v-minuto",tipo:"volta",cat:"leve",t:()=>"Volta para 1 minuto de arte?",b:c=>`${c.w.t}, ${deAutor(c.a)}. Sem compromisso.`},
  {id:"v-fato",tipo:"volta",cat:"curiosidade",q:c=>c.w.facts&&c.w.facts.length,t:c=>`Você sabia? ${c.w.t}`,b:c=>corta(c.w.facts[0],170)},
  // ---- resgate (não vai para menores) ----
  {id:"r-termina",tipo:"resgate",cat:"sequencia",t:c=>`Sua sequência de ${c.s} dias acaba hoje 😬`,b:c=>`Ainda dá tempo: 1 minuto com ${c.w.t}.`},
  {id:"r-fogo",tipo:"resgate",cat:"sequencia",t:()=>"Não deixa o fogo apagar 🔥",b:c=>`${c.s} dias seguidos. Só falta abrir a obra de hoje.`},
  {id:"r-espera",tipo:"resgate",cat:"sequencia",t:()=>"A obra de hoje ainda está te esperando",b:c=>`${c.w.t} troca à meia-noite. Seus ${c.s} dias também.`},
  // ---- turma: uma mensagem por tipo de interação (c.ev); c.txt é o texto da mensagem, já curto ----
  {id:"t-msg",tipo:"turma",cat:"turma",q:c=>c.ev==="msg",t:c=>`${c.quem} · turma ${c.turma} 💬`,b:c=>c.txt||`Mandou uma mensagem sobre ${c.w.t}.`,url:()=>"./#turma"},
  {id:"t-resp",tipo:"turma",cat:"turma",q:c=>c.ev==="resp",t:c=>`${c.quem} respondeu você na turma ${c.turma}`,b:c=>c.txt||"Toque para ver a resposta.",url:()=>"./#turma"},
  {id:"t-pin",tipo:"turma",cat:"turma",q:c=>c.ev==="pin",t:c=>`${c.quem} comentou em cima de ${c.w.t}`,b:c=>(c.txt?`“${c.txt}” · `:"")+`Turma ${c.turma}`,url:()=>"./#turma"},
  {id:"t-reacao",tipo:"turma",cat:"turma",q:c=>c.ev==="reacao",t:c=>`${c.quem} reagiu à sua mensagem ${c.emoji||"✨"}`,b:c=>c.txt?`“${c.txt}” · turma ${c.turma}`:`Na turma ${c.turma}.`,url:()=>"./#turma"},
  {id:"t-voto",tipo:"turma",cat:"turma",q:c=>c.ev==="voto",t:c=>`${c.quem} deu o veredito sobre ${c.w.t} ${c.emoji||""}`.trim(),b:c=>`Veja o placar da turma ${c.turma}. E você, o que acha?`,url:()=>"./#turma"},
  {id:"t-entrou",tipo:"turma",cat:"turma",q:c=>c.ev==="entrou",t:c=>`${c.quem} entrou na turma ${c.turma} 🎉`,b:()=>"Dê as boas-vindas e mostre a obra de hoje.",url:()=>"./#turma"},
];
const JA_ABRIU=new Set(["curiosidade","gosto","leve"]);   // quem já abriu hoje: nada de "não perca" nem "só falta abrir"
const PRESSAO=new Set(["sequencia"]);

/* Escolhe a mensagem. pesos: {id: peso} aprendidos pelo servidor (1 = neutro);
   ultimo: id usado no aviso anterior (não repete); rand: função 0..1 (para testes). */
function escolher(tipo,ctx,{pesos={},ultimo=null,rand=Math.random}={}){
  const w=ctx.w||workForDay(ctx.n), c={...ctx,w,a:ARTISTS[w.a]||{name:""},p:PERIODS.find(p=>p.id===w.p)||{name:""},s:ctx.s||0,k:ctx.k||0,h:ctx.h==null?9:ctx.h};
  let ok=MODELOS.filter(m=>m.tipo===tipo&&!(ctx.menor&&PRESSAO.has(m.cat))&&!(tipo==="principal"&&ctx.k===0&&!JA_ABRIU.has(m.cat))&&(!m.q||m.q(c)));
  if(ok.length>1) ok=ok.filter(m=>m.id!==ultimo);
  if(!ok.length) return null;
  const ps=ok.map(m=>Math.max(.05,pesos[m.id]==null?1:pesos[m.id])), total=ps.reduce((x,y)=>x+y,0);
  let r=rand()*total, m=ok[ok.length-1];
  for(let i=0;i<ok.length;i++){ r-=ps[i]; if(r<0){ m=ok[i]; break; } }
  const url=(m.url?m.url(c):"./#obra-"+w.id);
  return {id:m.id,tipo,title:m.t(c),body:m.b(c),obra:w.id,
    url:url.replace("./","./?av="+m.id),tag:tipo==="turma"?"gb-turma"+(ctx.tid?"-"+ctx.tid:""):"gb-daily"};
}

/* Decide se manda e qual aviso do dia, para a hora atual.
   e: {hoje, hora, horaEscolhida, ultimaVisita, enviados: [tipos já enviados hoje], s (sequência no último
       dia aberto), menor, resgate (ligado), exata (o servidor roda na hora certa; o aparelho roda quando
       o navegador deixa)}. Avisos da turma não contam no limite. */
function plano(e){
  const env=(e.enviados||[]).filter(t=>t!=="turma"), k=e.ultimaVisita==null?1:e.hoje-e.ultimaVisita;   // sem registro de visita: como quem veio ontem
  if(env.length>=MAX_POR_DIA) return null;
  const naHora=e.exata?e.hora===e.horaEscolhida:e.hora>=e.horaEscolhida;
  if(naHora&&!env.includes("principal")&&!env.includes("volta")) return k>=3?"volta":"principal";
  const horaResgate=e.exata?e.hora===HORA_RESGATE:e.hora>=HORA_RESGATE;
  if(horaResgate&&e.resgate!==false&&!e.menor&&k===1&&(e.s||0)>=2&&e.horaEscolhida<HORA_RESGATE-1
     &&!env.includes("resgate")) return "resgate";
  return null;
}

/* Turma: toda interação avisa, enquanto o aviso da turma estiver ligado. */
const podeTurma=e=>e.turma!==false;

/* Peso de cada mensagem pela taxa de abertura, comparada com a média (1 = na média).
   As que saíram poucas vezes ficam com pelo menos 1, para continuarem sendo testadas. */
function pesos(stats){
  const est={};
  for(const [id,x] of Object.entries(stats||{})){ const env=Math.max(0,+x.enviados||0), ab=Math.min(env,Math.max(0,+x.abertos||0)); est[id]={t:(ab+1)/(env+10),env}; }
  const ids=Object.keys(est); if(!ids.length) return {};
  const media=ids.reduce((a,id)=>a+est[id].t,0)/ids.length, o={};
  for(const id of ids){ const v=est[id].t/media; o[id]=Math.round((est[id].env<30?Math.max(1,v):v)*100)/100; }
  return o;
}

return {MODELOS,escolher,plano,podeTurma,pesos,MAX_POR_DIA,HORA_RESGATE,MARCOS};
})();
if(typeof module!=="undefined"&&module.exports) module.exports=AVISOS;
