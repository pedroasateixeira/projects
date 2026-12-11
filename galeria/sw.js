const V='galeria-v1';
const SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Páginas: rede primeiro (sempre atualizado), cache se offline.
// Imagens, fontes e demais arquivos: cache primeiro, atualiza em segundo plano.
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const nav=r.mode==='navigate';
  e.respondWith((async()=>{
    const c=await caches.open(V), hit=await c.match(r,{ignoreSearch:nav});
    const net=fetch(r).then(res=>{ if(res&&(res.ok||res.type==='opaque')) c.put(r,res.clone()); return res }).catch(()=>null);
    if(nav){ return (await net)||hit||c.match('./') }
    return hit||(await net)||Response.error();
  })());
});
