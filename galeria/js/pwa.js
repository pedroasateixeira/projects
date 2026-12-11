/* Registra o service worker (modo offline e aviso diário). */
const GBSW=("serviceWorker" in navigator && location.protocol!=="file:")
  ? new Promise(res=>addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(res,()=>res(null))))
  : Promise.resolve(null);
