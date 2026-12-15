/* Grava a navegação real do app (vídeo) para os anúncios. Uso: node scripts/anuncio.mjs
   Base do script de imagens da loja: Imagens da ficha da Google Play: capturas de tela do celular (1080×1920) e a imagem
   de destaque (1024×500). Rode com o servidor de testes: npx playwright test --config=... não é preciso;
   este script sobe o próprio servidor estático. Uso: node scripts/loja.mjs */
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const aqui = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(aqui, "../../../galeria"), SAIDA = path.resolve(aqui, "../../../loja/anuncios");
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
const ctx = await nav.newContext({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 1, locale: "pt-BR", serviceWorkers: "block", recordVideo: { dir: SAIDA + "/_bruto", size: { width: 405, height: 720 } } });
await ctx.route(/wikipedia\.org|wikimedia\.org|gstatic\.com\/firebasejs/, r => r.abort());
const page = await ctx.newPage();
const DIA = new Date(2026, 11, 16, 12);
const hoje = Math.floor(Date.UTC(DIA.getFullYear(), DIA.getMonth(), DIA.getDate()) / 864e5);
await page.clock.setFixedTime(DIA);
await page.addInitScript(([h]) => {
  localStorage.setItem("gb-welcome", '"guest"');
  localStorage.setItem("gb-visits", JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => h - n)));
  localStorage.setItem("gb-marco", "10");
  localStorage.setItem("gb-veil", "true");
}, [hoje]);
const rolar = async (total, passos = 30, ms = 30) => { for (let i = 0; i < passos; i++) { await page.mouse.wheel(0, total / passos); await page.waitForTimeout(ms); } };
await page.goto(URL_);
await page.waitForSelector("#streak");
await page.waitForTimeout(2200);
await rolar(520); await page.waitForTimeout(1500);
await page.evaluate(() => { location.hash = "#obra-noite-estrelada"; }); await page.reload(); await page.waitForTimeout(2500);
await rolar(700, 40, 35); await page.waitForTimeout(1800);
await page.evaluate(() => { location.hash = "#salas"; }); await page.reload(); await page.waitForTimeout(1800);
await rolar(520); await page.waitForTimeout(1800);
await ctx.close(); await nav.close(); srv.close();
console.log("gravado");
