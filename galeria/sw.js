/* Service worker da Galeria de Bolso: modo offline e aviso diário. */
importScripts("js/data.js","js/daily.js");

const V="galeria-v9", STATE="gb-state", TAG="gb-daily";
const SHELL=["./","index.html","manifest.webmanifest","css/style.css","js/data.js","js/daily.js","js/storage.js","js/share.js","js/story.js","img/logo.png","img/logo-verde.png","js/firebase-config.js","js/cloud.js","js/pwa.js","js/notify.js","js/app.js","js/settings.js","js/views.js","js/profile.js","icon-192.png","icon-512.png"];

self.addEventListener("install",e=>{ e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==STATE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });

const BYPASS=/(^|\.)(firestore|identitytoolkit|securetoken|firebaseinstallations)\.googleapis\.com$|(^|\.)(firebaseapp\.com|apis\.google\.com|accounts\.google\.com)$/;

/* Páginas, scripts e estilos: rede primeiro (sempre a versão mais nova), cache se estiver offline.
   Imagens e fontes: cache primeiro, atualiza em segundo plano. */
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET") return;
  if(BYPASS.test(new URL(r.url).hostname)) return;
  if(new URL(r.url).origin!==location.origin&&r.mode==="cors"&&r.destination==="image") return;   // imagem com CORS (story): direto na rede, sem cache opaco   // login e banco de dados: sempre direto na rede
  const same=new URL(r.url).origin===location.origin;
  const fresh=r.mode==="navigate"||(same&&["script","style","manifest"].includes(r.destination));
  e.respondWith((async()=>{
    const c=await caches.open(V), hit=await c.match(r,{ignoreSearch:r.mode==="navigate"});
    const net=fetch(r).then(res=>{ if(res&&(res.ok||res.type==="opaque")) c.put(r,res.clone()); return res; }).catch(()=>null);
    if(fresh) return (await net)||hit||(r.mode==="navigate"?c.match("./"):Response.error());
    return hit||(await net)||Response.error();
  })());
});

/* ---------- Aviso diário ---------- */
const stateUrl=n=>new URL("state/"+n+".json",self.registration.scope).href;
async function readState(n,d){ try{ const c=await caches.open(STATE), r=await c.match(stateUrl(n)); return r?await r.json():d; }catch(e){ return d; } }
async function writeState(n,o){ const c=await caches.open(STATE); await c.put(stateUrl(n),new Response(JSON.stringify(o),{headers:{"content-type":"application/json"}})); }

async function dailyNotice(){
  const s=await readState("settings",null); if(!s||!s.on) return;
  const now=new Date(); if(now.getHours()<(s.hour??8)) return;
  const n=dayNum(now); if(await readState("last",0)===n) return;
  const m=noticeFor(n);
  await self.registration.showNotification(m.title,m.options);
  await writeState("last",n);
}
self.addEventListener("periodicsync",e=>{ if(e.tag===TAG) e.waitUntil(dailyNotice()); });

self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope).href;
  e.waitUntil((async()=>{
    const all=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const c of all){ if(c.url.startsWith(self.registration.scope)&&"focus" in c){ await c.focus(); if("navigate" in c) try{ await c.navigate(url); }catch(_){} return; } }
    await clients.openWindow(url);
  })());
});
