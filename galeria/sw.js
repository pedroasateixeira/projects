/* Service worker da Galeria de Bolso: modo offline e aviso diário. */
importScripts("js/data.js","js/daily.js","js/avisos.js","js/imagens.js");

const V="galeria-v36", RT="galeria-imagens-v1", RT_MAX=180, STATE="gb-state", TAG="gb-daily";
const SHELL=["./","index.html","manifest.webmanifest","privacidade.html","termos.html","excluir-conta.html",
  "css/style.css","css/fonts.css","css/doc.css","fonts/manrope.woff2","fonts/cormorant-garamond.woff2","fonts/cormorant-garamond-italic.woff2",
  "js/celular.js","js/boot.js","js/erros.js","js/data.js","js/imagens.js","js/avatares.js","js/daily.js","js/storage.js","js/share.js","js/story.js","js/firebase-config.js","js/pwa.js","js/nav.js","js/notify.js",
  "js/cloud.js","js/avatar.js","js/turmas.js","js/app.js","js/settings.js","js/views.js","js/auth.js","js/profile.js","js/conversa.js","js/marcos.js","js/avisos.js",
  "img/logo.png","img/logo-verde.png","icon-192.png","icon-512.png"];

self.addEventListener("install",e=>{ e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>![V,RT,STATE].includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });

/* Imagens e dados da Wikipédia / Wikimedia: guardadas num cache próprio, com limite de tamanho. */
const WIKI=/(^|\.)(wikipedia\.org|wikimedia\.org)$/;

async function trim(){
  const c=await caches.open(RT), keys=await c.keys();
  for(let i=0;i<keys.length-RT_MAX;i++) await c.delete(keys[i]);   // apaga as mais antigas
}

/* Páginas, scripts e estilos do app: rede primeiro (sempre a versão mais nova), cache se estiver offline.
   Fontes e imagens do app: cache primeiro. Wikipédia: cache primeiro no cache limitado. */
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  const u=new URL(r.url);
  if(WIKI.test(u.hostname)){
    e.respondWith((async()=>{
      const c=await caches.open(RT), hit=await c.match(r);
      if(hit) return hit;
      const res=await fetch(r);
      if(res.ok&&res.type!=="opaque"){ c.put(r,res.clone()).then(trim); }
      return res;
    })());
    return;
  }
  if(u.origin!==location.origin) return;     // login, banco de dados e demais sites: direto na rede
  if(u.pathname.includes("/img/obras/")){    // imagens próprias das obras: cache limitado, como as da Wikipédia
    e.respondWith((async()=>{
      const c=await caches.open(RT), hit=await c.match(r);
      if(hit) return hit;
      const res=await fetch(r);
      if(res.ok){ c.put(r,res.clone()).then(trim); }
      return res;
    })());
    return;
  }
  const fresh=r.mode==="navigate"||["script","style","manifest"].includes(r.destination);
  e.respondWith((async()=>{
    const c=await caches.open(V), hit=await c.match(r,{ignoreSearch:r.mode==="navigate"});
    const net=fetch(r).then(res=>{ if(res&&res.ok) c.put(r,res.clone()); return res; }).catch(()=>null);
    if(fresh) return (await net)||hit||(r.mode==="navigate"?c.match("./"):Response.error());
    return hit||(await net)||Response.error();
  })());
});

/* ---------- Aviso diário ---------- */
const stateUrl=n=>new URL("state/"+n+".json",self.registration.scope).href;
async function readState(n,d){ try{ const c=await caches.open(STATE), r=await c.match(stateUrl(n)); return r?await r.json():d; }catch(e){ return d; } }
async function writeState(n,o){ const c=await caches.open(STATE); await c.put(stateUrl(n),new Response(JSON.stringify(o),{headers:{"content-type":"application/json"}})); }

/* Sem servidor: o Chrome acorda o service worker de tempos em tempos e ele decide (js/avisos.js)
   se é hora do aviso principal, do resgate da sequência ou de nada. */
async function dailyNotice(){
  const s=await readState("settings",null); if(!s||!s.on||s.push) return;   // com o servidor, quem avisa é ele
  const now=new Date(), hoje=dayNum(now), vis=await readState("visita",{}), reg=await readState("enviados",{});
  const ultimaVisita=typeof vis.dia==="number"?vis.dia:null, env=reg.dia===hoje?(reg.tipos||[]):[];
  const tipo=AVISOS.plano({hoje,hora:now.getHours(),horaEscolhida:s.hour??8,ultimaVisita,enviados:env,
    s:vis.s,menor:vis.menor,resgate:s.resgate,exata:false});
  if(!tipo) return;
  const m=AVISOS.escolher(tipo,{n:hoje,s:vis.s,k:ultimaVisita==null?1:hoje-ultimaVisita,h:now.getHours(),epoca:vis.epoca,menor:vis.menor},{ultimo:reg.ultimo});
  if(!m) return;
  const image=typeof OWN_IMG!=="undefined"&&OWN_IMG[m.obra]&&!SENSITIVE.has(m.obra)?`img/obras/og/${m.obra}.jpg`:undefined;   // a obra do dia na notificação
  await self.registration.showNotification(m.title,{body:m.body,icon:"icon-192.png",badge:"icon-192.png",tag:m.tag,image,data:{url:m.url}});
  await writeState("enviados",{dia:hoje,tipos:[...env,tipo],ultimo:m.id});
}
self.addEventListener("periodicsync",e=>{ if(e.tag===TAG) e.waitUntil(dailyNotice()); });

/* Aviso enviado pelo servidor (Firebase Cloud Messaging, mensagem só com dados). */
self.addEventListener("push",e=>{
  let p={}; try{ p=e.data?e.data.json():{}; }catch(_){ p={body:e.data&&e.data.text()}; }
  const d=p.data||p.notification||p;
  e.waitUntil(self.registration.showNotification(d.title||"Galeria de Bolso",{
    body:d.body||"", icon:"icon-192.png", badge:"icon-192.png", tag:d.tag||TAG,
    renotify:String(d.tag||"").startsWith("gb-turma"),   // cada interação da turma toca de novo, mesmo trocando a anterior
    image:d.image||undefined, data:{url:d.url||"./"}
  }));
});

self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope).href;
  e.waitUntil((async()=>{
    const all=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const c of all){ if(c.url.startsWith(self.registration.scope)&&"focus" in c){ await c.focus(); if("navigate" in c) try{ await c.navigate(url); }catch(_){} return; } }
    await clients.openWindow(url);
  })());
});
