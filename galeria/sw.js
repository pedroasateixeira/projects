/* Service worker da Galeria de Bolso: modo offline e aviso diário. */
importScripts("js/data.js","js/daily.js");

const V="galeria-v20", RT="galeria-imagens-v1", RT_MAX=180, STATE="gb-state", TAG="gb-daily";
const SHELL=["./","index.html","manifest.webmanifest","privacidade.html","termos.html",
  "css/style.css","css/fonts.css","css/doc.css","fonts/manrope.woff2","fonts/cormorant-garamond.woff2","fonts/cormorant-garamond-italic.woff2",
  "js/boot.js","js/erros.js","js/data.js","js/imagens.js","js/avatares.js","js/daily.js","js/storage.js","js/share.js","js/story.js","js/firebase-config.js","js/pwa.js","js/nav.js","js/notify.js",
  "js/cloud.js","js/avatar.js","js/turmas.js","js/app.js","js/settings.js","js/views.js","js/auth.js","js/profile.js","js/conversa.js",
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

async function dailyNotice(){
  const s=await readState("settings",null); if(!s||!s.on||s.push) return;   // com o servidor, quem avisa é ele
  const now=new Date(); if(now.getHours()<(s.hour??8)) return;
  const n=dayNum(now); if(await readState("last",0)===n) return;
  const m=noticeFor(n);
  await self.registration.showNotification(m.title,m.options);
  await writeState("last",n);
}
self.addEventListener("periodicsync",e=>{ if(e.tag===TAG) e.waitUntil(dailyNotice()); });

/* Aviso enviado pelo servidor (Firebase Cloud Messaging, mensagem só com dados). */
self.addEventListener("push",e=>{
  let p={}; try{ p=e.data?e.data.json():{}; }catch(_){ p={body:e.data&&e.data.text()}; }
  const d=p.data||p.notification||p;
  const n=dayNum(new Date());
  e.waitUntil(self.registration.showNotification(d.title||"Galeria de Bolso",{
    body:d.body||"", icon:"icon-192.png", badge:"icon-192.png", tag:d.tag||TAG,
    image:d.image||undefined, data:{url:d.url||"./"}
  }).then(()=>writeState("last",n)));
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
