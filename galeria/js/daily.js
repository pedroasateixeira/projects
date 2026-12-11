/* Obra do dia. Este arquivo é usado pela página e pelo service worker (sw.js),
   para que o aviso diário mostre exatamente a mesma obra que o app.
   Depende de js/data.js (WORKS, ARTISTS). */

function hash(s){ let h=2166136261; for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
function shuffle(arr,r){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* Número do dia (dias desde 1970, no fuso do aparelho). */
const dayNum=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);

/* Ordem fixa das obras (só as de domínio público), embaralhada com semente 1888. */
const DAILY_POOL=shuffle(WORKS.filter(w=>!w.rights),rng(1888));
const workForDay=n=>DAILY_POOL[((n%DAILY_POOL.length)+DAILY_POOL.length)%DAILY_POOL.length];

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
