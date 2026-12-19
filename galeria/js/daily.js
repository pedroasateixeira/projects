/* Obra do dia. Este arquivo é usado pela página e pelo service worker (sw.js),
   para que o aviso diário mostre exatamente a mesma obra que o app.
   Depende de js/data.js (WORKS, ARTISTS). */

function hash(s){ let h=2166136261; for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
function shuffle(arr,r){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* Número do dia (dias desde 1970, no fuso do aparelho). */
const dayNum=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
/* "2026-12-20" -> número do dia. */
const diaDaData=s=>{ const [a,m,d]=String(s).split("-").map(Number); return Math.floor(Date.UTC(a,m-1,d)/864e5); };

/* Ordem fixa das obras (só as de domínio público), embaralhada com semente 1888.
   Obra nova traz "desde" (AAAA-MM-DD): só entra no sorteio da obra do dia a partir dessa
   data. Até lá a ordem fica exatamente como era, então a obra de hoje não troca no meio
   do dia e os dias que já passaram continuam com as mesmas obras. */
const ENTRADAS=[...new Set(WORKS.filter(w=>w.desde).map(w=>diaDaData(w.desde)))].sort((a,b)=>a-b);
const POOLS=[];
function poolDoDia(n){
  let k=0; while(k<ENTRADAS.length&&ENTRADAS[k]<=n) k++;
  return POOLS[k]||(POOLS[k]=shuffle(WORKS.filter(w=>!w.rights&&(!w.desde||diaDaData(w.desde)<=n)),rng(1888)));
}
const workForDay=n=>{ const p=poolDoDia(n); return p[((n%p.length)+p.length)%p.length]; };
/* Obras que podem ser a obra do dia hoje (o quiz e o "outra obra" usam esta lista). */
const DAILY_POOL=poolDoDia(dayNum(new Date()));

/* Texto do aviso diário para o dia n. */
function noticeFor(n){
  const w=workForDay(n), a=ARTISTS[w.a];
  return {
    title:"Obra do dia: "+w.t,
    options:{
      body:`${a.name}, ${w.y}. Toque para conhecer a história desta obra.`,
      icon:"icon-192.png", badge:"icon-192.png", tag:"gb-daily",
      data:{url:"./#obra-"+w.id}
    }
  };
}
