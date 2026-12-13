/* Imagens da ficha da Google Play: capturas de tela do celular (1080×1920) e a imagem
   de destaque (1024×500). Rode com o servidor de testes: npx playwright test --config=... não é preciso;
   este script sobe o próprio servidor estático. Uso: node scripts/loja.mjs */
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const aqui = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(aqui, "../../../galeria"), SAIDA = path.resolve(aqui, "../../../loja/imagens");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname.replace(/^\/galeria\/?/, "")) || "index.html";
  const f = path.join(APP, p.endsWith("/") ? p + "index.html" : p);
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
await new Promise(ok => srv.listen(8791, "127.0.0.1", ok));
const URL_ = "http://127.0.0.1:8791/galeria/";
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: "pt-BR", serviceWorkers: "block" });
await ctx.route(/wikipedia\.org|wikimedia\.org|gstatic\.com\/firebasejs/, r => r.abort());
const page = await ctx.newPage();
/* Um dia com uma obra colorida e sem nudez como "obra do dia" (a loja é rígida com nudez nas imagens). */
const DIA = new Date(2026, 11, 16, 12);
const hoje = Math.floor(Date.UTC(DIA.getFullYear(), DIA.getMonth(), DIA.getDate()) / 864e5);
await page.clock.setFixedTime(DIA);
await page.addInitScript(([h]) => {
  localStorage.setItem("gb-welcome", '"guest"');
  localStorage.setItem("gb-visits", JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => h - n)));
  localStorage.setItem("gb-marco", "10");
  localStorage.setItem("gb-veil", "true");
}, [hoje]);
const foto = async (nome, antes) => {
  if (antes) await antes();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SAIDA, nome + ".png") });
  console.log("ok", nome);
};
await page.goto(URL_);
await page.waitForSelector("#streak");
await foto("1-hoje");
await foto("2-acervo", async () => { await page.evaluate(() => { location.hash = "#acervo"; }); await page.waitForTimeout(500); await page.mouse.wheel(0, 520); });
await foto("3-epocas", async () => { await page.evaluate(() => { location.hash = "#salas"; }); await page.waitForTimeout(500); await page.mouse.wheel(0, 380); });
await foto("4-obra", async () => { await page.evaluate(() => { location.hash = "#obra-noite-estrelada"; }); await page.reload(); await page.waitForTimeout(1500); });
await nav.close();

/* Imagem de destaque (1024×500) */
{
  const nav2 = await chromium.launch(), p2 = await nav2.newPage({ viewport: { width: 1024, height: 500 } });
  const A = URL_.replace(/\/$/, ""), obra = id => `${A}/img/obras/${id}-1200.webp`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${A}/css/fonts.css"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1024px;height:500px;background:#E9E0CF;overflow:hidden;position:relative;font-family:Manrope,sans-serif;color:#14251F}
  .t{position:absolute;left:56px;top:96px;width:460px}
  .t small{font:700 15px Manrope;letter-spacing:.2em;color:#6E2438;text-transform:uppercase}
  .t h1{font:500 64px/1.02 "Cormorant Garamond",serif;margin:14px 0 18px}.t h1 em{color:#6E2438}
  .t p{font:500 21px/1.4 Manrope;color:#56635B}
  .q{position:absolute;border:7px solid #C9A24A;background:#F4EFE4;padding:9px;box-shadow:0 22px 40px -18px rgba(0,0,0,.5)}
  .q img{display:block;width:100%;height:100%;object-fit:cover}
  </style></head><body>
  <div class="t"><small>Galeria de Bolso</small><h1>Uma obra de arte <em>por dia</em></h1><p>A história por trás de cada pintura, no seu bolso.</p></div>
  <div class="q" style="left:560px;top:48px;width:250px;height:300px;transform:rotate(-3deg)"><img src="${obra("noite-estrelada")}"></div>
  <div class="q" style="left:760px;top:130px;width:230px;height:290px;transform:rotate(3deg)"><img src="${obra("moca-perola")}"></div>
  </body></html>`;
  await p2.route(A + "/__destaque.html", r => r.fulfill({ contentType: "text/html", body: html }));
  await p2.goto(A + "/__destaque.html");
  await p2.waitForTimeout(1200);
  await p2.screenshot({ path: path.join(SAIDA, "destaque-1024x500.png") });
  await nav2.close(); console.log("ok destaque");
}
srv.close();
