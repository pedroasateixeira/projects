/* Fotos de perfil prontas ("Rostos da Galeria"): recortes quadrados das obras do acervo.
 *
 * Lê tools/galeria/dados/avatares.json e gera, para cada uma:
 *   galeria/img/avatares/<id>.webp   (256 × 256)
 * e o arquivo do app galeria/js/avatares.js (lista com nome, obra, grupo e versão).
 *
 * O recorte sai da imagem própria de 1200 px (img/obras). Quando o rosto é pequeno nela
 * (lado do recorte abaixo de 256 px, como Platão e Aristóteles na Escola de Atenas), o
 * script busca o arquivo original no Commons, que tem resolução muito maior. Sem rede,
 * ou com --local, fica com a imagem de 1200 px e tenta de novo na próxima rodada.
 *
 * Uso: node scripts/avatares.mjs [--local] [--forcar] [--so=platao,aristoteles]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { RAIZ, pedir, infoArquivo, lerIndice } from "./imagens.mjs";

const APP = path.join(RAIZ, "galeria");
const OBRAS = path.join(APP, "img/obras");
const SAIDA = path.join(APP, "img/avatares");
const SPEC = path.join(RAIZ, "tools/galeria/dados/avatares.json");
const FEITOS = path.join(RAIZ, "tools/galeria/dados/avatares-feitos.json");
const JS = path.join(APP, "js/avatares.js");
const LADO = 256;               // lado da foto de perfil, em px
const MAX_ORIGINAL = 60e6;      // acima disso (bytes), usa a miniatura de 3840 px do Commons

const ler = (f, padrao) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return padrao; } };

/* Caixa do recorte em px. recorte = [centro x, centro y, lado]: centro relativo à largura
   e à altura da imagem, lado relativo à largura. Mantém a caixa dentro da imagem. */
export function caixa([cx, cy, s], w, h) {
  const lado = Math.max(1, Math.min(Math.round(s * w), w, h));
  const left = Math.min(Math.max(0, Math.round(cx * w - lado / 2)), w - lado);
  const top = Math.min(Math.max(0, Math.round(cy * h - lado / 2)), h - lado);
  return { left, top, width: lado, height: lado };
}

async function recortar(buf, recorte) {
  const img = sharp(buf, { limitInputPixels: 4e8 }).rotate();
  const { width: w, height: h } = await img.metadata();
  const c = caixa(recorte, w, h);
  const out = await img.extract(c).resize(LADO, LADO, { kernel: "lanczos3" }).webp({ quality: 80, effort: 6 }).toBuffer();
  return { out, ladoFonte: c.width };
}

/* Imagem grande da obra no Commons: o original, ou a miniatura de 3840 px se for pesado demais.
   Espera um pouco entre um download e outro: o Commons recusa (429) pedidos seguidos de originais. */
const espera = ms => new Promise(r => setTimeout(r, ms));
let ultimo = 0;
async function original(titulo) {
  const falta = ultimo + 4000 - Date.now();
  if (falta > 0) await espera(falta);
  ultimo = Date.now();
  const info = await infoArquivo(titulo, 3840);
  if (!info) throw new Error("arquivo não encontrado no Commons");
  const url = info.size && info.size <= MAX_ORIGINAL ? info.url : info.thumburl || info.url;
  const buf = await pedir(url, "buf");
  if (!buf) throw new Error("download vazio");
  return buf;
}

async function principal() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
  const spec = ler(SPEC, null);
  if (!spec) throw new Error("dados/avatares.json não encontrado");
  const feitos = ler(FEITOS, {});
  const indice = lerIndice().obras;
  const so = args.so ? new Set(String(args.so).split(",")) : null;
  fs.mkdirSync(SAIDA, { recursive: true });

  const ids = new Set(spec.avatares.map(a => a.id));
  for (const id of Object.keys(feitos)) if (!ids.has(id)) { delete feitos[id]; fs.rmSync(path.join(SAIDA, `${id}.webp`), { force: true }); }

  const rel = { novas: [], local: [], erros: [] };
  const cacheOriginais = new Map();
  for (const a of spec.avatares) {
    const arq = path.join(SAIDA, `${a.id}.webp`);
    const antes = feitos[a.id];
    const igual = antes && antes.obra === a.obra && JSON.stringify(antes.recorte) === JSON.stringify(a.recorte) && fs.existsSync(arq);
    const querOriginal = antes && antes.fonte === "local-pequena";
    if (igual && !args.forcar && !(so && so.has(a.id)) && !(querOriginal && !args.local)) continue;
    try {
      const local = path.join(OBRAS, `${a.obra}-1200.webp`);
      if (!fs.existsSync(local)) throw new Error(`a obra ${a.obra} não tem imagem própria`);
      let r = await recortar(fs.readFileSync(local), a.recorte), fonte = "local";
      if (r.ladoFonte < LADO) {
        fonte = "local-pequena";
        const titulo = indice[a.obra] && indice[a.obra].arquivo;
        if (titulo && !args.local) {
          try {
            if (!cacheOriginais.has(titulo)) cacheOriginais.set(titulo, await original(titulo));
            const grande = await recortar(cacheOriginais.get(titulo), a.recorte);
            if (grande.ladoFonte > r.ladoFonte) { r = grande; fonte = "commons"; }
          } catch (e) { rel.erros.push(`${a.id}: original do Commons: ${e.message}`); }
        }
      }
      fs.writeFileSync(arq, r.out);
      const v = crypto.createHash("sha1").update(r.out).digest("hex").slice(0, 8);
      feitos[a.id] = { obra: a.obra, recorte: a.recorte, fonte, lado: r.ladoFonte, v };
      (fonte === "local-pequena" ? rel.local : rel.novas).push(`${a.id} (${r.ladoFonte} px de ${fonte})`);
      console.log(`✓ ${a.id}: ${r.ladoFonte} px de ${fonte}`);
    } catch (e) {
      rel.erros.push(`${a.id}: ${e.message}`);
      console.log(`✗ ${a.id}: ${e.message}`);
    }
  }

  const ord = Object.fromEntries(Object.keys(feitos).sort().map(k => [k, feitos[k]]));
  fs.writeFileSync(FEITOS, JSON.stringify(ord, null, 1) + "\n");
  const lista = spec.avatares.filter(a => feitos[a.id]).map(a => ({ id: a.id, obra: a.obra, nome: a.nome, g: a.grupo, v: feitos[a.id].v }));
  fs.writeFileSync(JS, "/* Fotos de perfil prontas (img/avatares), recortadas das obras do acervo.\n   Gerado por tools/galeria/scripts/avatares.mjs: não edite à mão. */\n"
    + "const AVATAR_GROUPS=" + JSON.stringify(spec.grupos) + ";\nconst AVATARS=" + JSON.stringify(lista) + ";\n");

  const resumo = [
    "## Fotos de perfil",
    `- ${lista.length} de ${spec.avatares.length} prontas`,
    rel.novas.length ? `- geradas agora: ${rel.novas.join(", ")}` : "",
    rel.local.length ? `- com a imagem de 1200 px por enquanto (o original fica para a próxima rodada): ${rel.local.join(", ")}` : "",
    rel.erros.length ? `- erros:\n${rel.erros.map(x => `  - ${x}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
  console.log("\n" + resumo);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal().catch(e => { console.error(e); process.exit(1); });
