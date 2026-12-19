#!/usr/bin/env node
/* Imagens próprias da Galeria de Bolso.
 *
 * Para cada obra do acervo (galeria/js/data.js) sem direito autoral vigente:
 *   1. acha a imagem no Wikimedia Commons (mesma busca que o app faz hoje);
 *   2. confere a licença: só domínio público, CC0, CC BY e CC BY-SA entram;
 *   3. gera WebP em 480 px (grade) e 1200 px (obra aberta) e um JPEG 1200 × 630
 *      para a prévia de links (WhatsApp, redes sociais);
 *   4. grava os créditos em tools/galeria/dados/imagens.json e galeria/js/imagens.js.
 *
 * Roda no GitHub Actions (workflow "Galeria · imagens"); o Wikimedia não é acessível
 * em todo lugar. Obras já processadas são puladas: rodar de novo só busca as novas.
 *
 * Campos opcionais da obra: cf (arquivo do Commons escolhido à mão, sem busca), recorte
 * ([esquerda, topo, largura, altura] em frações, para enquadrar a pintura na foto) e fotografo
 * (autor da foto, para o crédito, quando o Commons lista só o artista da obra, como em fotos de vasos).
 *
 * Uso: node scripts/imagens.mjs [--forcar] [--so=id1,id2] [--limite=N] [--minutos=N]
 * --minutos: para de começar obras novas depois desse tempo e grava o que já fez
 * (o Wikimedia limita os downloads; a próxima rodada continua de onde parou).
 * Variável opcional WIKI_UA: identificação enviada ao Wikimedia (política de uso deles
 * pede um nome e, de preferência, um contato). */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const RAIZ = path.resolve(AQUI, "../../..");
const APP = path.join(RAIZ, "galeria");
const SAIDA = path.join(APP, "img/obras");
const INDICE = path.join(RAIZ, "tools/galeria/dados/imagens.json");
const JS = path.join(APP, "js/imagens.js");
const UA = process.env.WIKI_UA || "GaleriaDeBolso-imagens/1.0 (app educativo de arte; build automatico de imagens)";
const BEGE = "#E9E0CF";

/* ---------- acervo ---------- */
export function carregarAcervo() {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(APP, "js/data.js"), "utf8") + ";this.__d={WORKS,ARTISTS,PERIODS,deAutor};", ctx);
  return ctx.__d;
}

/* ---------- licenças ---------- */
const semHTML = s => String(s || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/* Recebe o extmetadata do Commons e diz se a imagem pode ser usada, e com qual crédito. */
export function licenca(meta) {
  const v = k => (meta && meta[k] && meta[k].value) || "";
  if (/true/i.test(v("NonFree"))) return { ok: false, motivo: "imagem não livre" };
  const curta = semHTML(v("LicenseShortName")), cod = v("License").toLowerCase();
  let nome = null;
  if (/^pd|public domain|domínio público/i.test(cod) || /public domain|^pd/i.test(curta)) nome = "Domínio público";
  else if (/^cc0/.test(cod) || /cc0/i.test(curta)) nome = "CC0";
  else if (/^cc-by-sa-[\d.]+/.test(cod) || /^cc[ -]by-sa/i.test(curta)) nome = curta.toUpperCase().replace(/^CC[ -]BY-SA/, "CC BY-SA");
  else if (/^cc-by-[\d.]+/.test(cod) || /^cc[ -]by /i.test(curta + " ")) nome = curta.toUpperCase().replace(/^CC[ -]BY/, "CC BY");
  if (!nome) return { ok: false, motivo: `licença não aceita (${curta || cod || "desconhecida"})` };
  let autor = semHTML(v("Artist"));
  if (autor.length > 120) autor = autor.slice(0, 117) + "…";
  const atribuicao = nome !== "Domínio público" && nome !== "CC0";
  return { ok: true, nome, autor, url_lic: v("LicenseUrl") || null, atribuicao };
}

/* ---------- rede ---------- */
const espera = ms => new Promise(r => setTimeout(r, ms));
export async function pedir(url, tipo = "json", tentativas = 4) {
  for (let i = 0; ; i++) {
    let r;
    try { r = await fetch(url, { headers: { "user-agent": UA, "api-user-agent": UA } }); }
    catch (e) { if (i >= tentativas) throw e; await espera(1000 * 2 ** i); continue; }
    if (r.ok) return tipo === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
    if (r.status === 404) return null;
    if (i >= tentativas || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`${r.status} em ${url}`);
    await espera((Number(r.headers.get("retry-after")) || 2 ** i) * 1000);
  }
}

/* Nome do arquivo no Commons a partir de um endereço de imagem (original ou miniatura). */
export function arquivoDaUrl(src) {
  const m = String(src || "").match(/\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/);
  return m ? "File:" + decodeURIComponent(m[1]).replace(/_/g, " ") : null;
}

/* Arquivo escolhido à mão para a obra (campo "cf" no data.js), com o prefixo "File:". */
export const arquivoEscolhido = w => (w.cf ? (/^File:/.test(w.cf) ? w.cf : "File:" + w.cf) : null);

/* Candidatos a arquivo do Commons para a obra, na ordem de preferência: o arquivo escolhido
   à mão (cf), sozinho; senão a imagem principal do verbete da Wikipédia e a busca no Commons. */
export async function candidatos(w, artista) {
  if (w.cf) return { lista: [arquivoEscolhido(w)], notas: [] };
  const lista = [], notas = [];
  if (w.wiki) {
    const j = await pedir(`https://${w.wl || "en"}.wikipedia.org/api/rest_v1/page/summary/` + encodeURIComponent(w.wiki.replace(/ /g, "_")));
    const src = j && ((j.originalimage && j.originalimage.source) || (j.thumbnail && j.thumbnail.source));
    const t = arquivoDaUrl(src);
    // arquivos guardados na própria Wikipédia (fora do Commons) costumam ser de uso restrito
    if (t) lista.push(t); else if (src) notas.push("imagem do verbete fora do Commons");
  }
  const q = encodeURIComponent(w.cq || `${w.o || w.t} ${artista}`);   // (para obras anônimas, use cq ou cf)
  const j = await pedir(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=2`);
  const achados = j && j.query ? Object.values(j.query.pages).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => p.title) : [];
  for (const t of achados) if (!lista.includes(t)) lista.push(t);
  return { lista, notas };
}

export async function infoArquivo(titulo, largura = 1920) {
  const j = await pedir(`https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(titulo)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=${largura}`);
  const pg = j && j.query && Object.values(j.query.pages)[0];
  return pg && pg.imageinfo && pg.imageinfo[0];
}

/* ---------- imagens ---------- */
/* Recorte [esquerda, topo, largura, altura] em frações da imagem -> área em pixels.
   Serve para enquadrar a pintura de um vaso ou tirar a sala do museu da foto. */
export function areaRecorte(recorte, W, H) {
  const [l, t, w, h] = recorte.map(Number);
  if (![l, t, w, h].every(n => n >= 0 && n <= 1) || !w || !h) throw new Error("recorte inválido: " + JSON.stringify(recorte));
  const left = Math.round(l * W), top = Math.round(t * H);
  return { left, top, width: Math.max(1, Math.min(Math.round(w * W), W - left)), height: Math.max(1, Math.min(Math.round(h * H), H - top)) };
}

export async function gerar(buf, id, logo, recorte) {
  let base = sharp(buf, { limitInputPixels: 2e8 }).rotate().flatten({ background: BEGE }).toColourspace("srgb");
  let meta = await base.clone().metadata();
  if (recorte) {
    const { data, info } = await base.raw().toBuffer({ resolveWithObject: true });
    const a = areaRecorte(recorte, info.width, info.height);
    base = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).extract(a);
    meta = { width: a.width, height: a.height };
  }
  const w480 = await base.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toBuffer();
  const w1200 = await base.clone().resize({ width: 1200, height: 1500, fit: "inside", withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toBuffer();
  // prévia de link: obra inteira (sem cortar a pintura) sobre o Bege, com a marca à direita
  // png explícito: com recorte, a base vem de pixels crus, e o composite não lê esse formato
  const obra = await base.clone().resize({ width: 900, height: 550, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const camadas = [{ input: obra.data, left: 40 + Math.round((900 - obra.info.width) / 2), top: Math.round((630 - obra.info.height) / 2) }];
  if (logo) camadas.push({ input: logo.data, left: 940 + Math.round((260 - logo.info.width) / 2), top: Math.round((630 - logo.info.height) / 2) });
  const og = await sharp({ create: { width: 1200, height: 630, channels: 3, background: BEGE } }).composite(camadas).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  const i1200 = await sharp(w1200).metadata();
  fs.writeFileSync(path.join(SAIDA, `${id}-480.webp`), w480);
  fs.writeFileSync(path.join(SAIDA, `${id}-1200.webp`), w1200);
  fs.writeFileSync(path.join(SAIDA, `og/${id}.jpg`), og);
  const v = crypto.createHash("sha1").update(w1200).digest("hex").slice(0, 8);
  return { w: i1200.width, h: i1200.height, v, orig: { w: meta.width, h: meta.height } };
}

/* ---------- índice e arquivo do app ---------- */
export function lerIndice() { try { return JSON.parse(fs.readFileSync(INDICE, "utf8")); } catch { return { obras: {}, puladas: {} }; } }
export function escreverIndice(ind) {
  fs.mkdirSync(path.dirname(INDICE), { recursive: true });
  const ord = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
  fs.writeFileSync(INDICE, JSON.stringify({ obras: ord(ind.obras), puladas: ord(ind.puladas) }, null, 1) + "\n");
  const app = Object.fromEntries(Object.entries(ord(ind.obras)).map(([id, o]) => [id, { w: o.w, h: o.h, v: o.v, cr: o.credito, src: o.pagina }]));
  fs.writeFileSync(JS, "/* Imagens próprias das obras (img/obras), com créditos e licenças.\n   Gerado por tools/galeria/scripts/imagens.mjs: não edite à mão. */\nconst OWN_IMG=" + JSON.stringify(app) + ";\n");
}

function credito(lic) {
  const partes = [];
  if (lic.autor && (lic.atribuicao || !/unknown|desconhecido/i.test(lic.autor))) partes.push(lic.autor);
  partes.push(lic.nome, "Wikimedia Commons");
  return partes.join(" · ");
}

/* ---------- principal ---------- */
async function principal() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
  const { WORKS, ARTISTS } = carregarAcervo();
  const ind = lerIndice();
  fs.mkdirSync(path.join(SAIDA, "og"), { recursive: true });
  const logoArq = path.join(APP, "img/logo-verde.png");
  const logo = fs.existsSync(logoArq) ? await sharp(logoArq).resize({ width: 200, height: 220, fit: "inside" }).png().toBuffer({ resolveWithObject: true }) : null;

  const so = args.so ? new Set(String(args.so).split(",")) : null;
  // refaz também as obras cujo arquivo escolhido (cf) ou recorte mudou desde a última rodada
  const mudou = w => { const o = ind.obras[w.id]; return !o || (w.cf && o.arquivo !== arquivoEscolhido(w)) || JSON.stringify(w.recorte || null) !== JSON.stringify(o.recorte || null) || (w.fotografo || null) !== (o.fotografo || null); };
  let fila = WORKS.filter(w => !w.rights && (!so || so.has(w.id)) && (args.forcar || so || mudou(w)));
  if (args.limite) fila = fila.slice(0, Number(args.limite));
  const rel = { novas: [], puladas: [], erros: [] };
  // obras que saíram do acervo ou ganharam direito autoral: some do índice e dos arquivos
  for (const id of Object.keys(ind.obras)) {
    const w = WORKS.find(x => x.id === id);
    if (!w || w.rights) { delete ind.obras[id]; for (const f of [`${id}-480.webp`, `${id}-1200.webp`, `og/${id}.jpg`]) fs.rmSync(path.join(SAIDA, f), { force: true }); }
  }
  console.log(`${fila.length} obra(s) para processar`);
  const fim = args.minutos ? Date.now() + Number(args.minutos) * 60000 : Infinity;
  let restantes = 0;
  for (const w of fila) {
    if (Date.now() > fim) { restantes++; continue; }
    try {
      const art = ARTISTS[w.a] ? ARTISTS[w.a].name : "";
      const { lista, notas } = await candidatos(w, art);
      let titulo = null, info = null, lic = null;
      const motivos = [...notas];
      for (const t of lista) {
        const i = await infoArquivo(t);
        if (!i || !i.url) { motivos.push(`sem dados: ${t}`); continue; }
        if (!/^image\/(jpeg|png|tiff|webp)/.test(i.mime || "image/jpeg")) { motivos.push(`formato ${i.mime}: ${t}`); continue; }
        const l = licenca(i.extmetadata);
        if (!l.ok) { motivos.push(`${l.motivo}: ${t}`); continue; }
        if (w.fotografo) Object.assign(l, { autor: w.fotografo, atribuicao: true });   // o crédito vai para quem fotografou
        titulo = t; info = i; lic = l; break;
      }
      if (!info) {
        const m = motivos.length ? motivos.join("; ").slice(0, 300) : "imagem não encontrada";
        ind.puladas[w.id] = m; rel.puladas.push(`${w.id}: ${m}`); continue;
      }
      const url = info.thumburl && info.width > 1920 ? info.thumburl : info.url;
      const buf = await pedir(url, "bin");
      if (!buf) throw new Error("download falhou");
      const img = await gerar(buf, w.id, logo, w.recorte);
      ind.obras[w.id] = { ...img, arquivo: titulo, pagina: info.descriptionurl, licenca: lic.nome, autor: lic.autor, url_licenca: lic.url_lic, credito: credito(lic), ...(w.recorte ? { recorte: w.recorte } : {}), ...(w.fotografo ? { fotografo: w.fotografo } : {}) };
      delete ind.puladas[w.id];
      rel.novas.push(w.id);
      console.log(`✓ ${w.id} (${lic.nome})`);
      await espera(250);
    } catch (e) {
      rel.erros.push(`${w.id}: ${e.message}`);
      console.log(`✗ ${w.id}: ${e.message}`);
    }
    if ((rel.novas.length + rel.erros.length) % 10 === 0) escreverIndice(ind);   // salva o progresso
  }
  escreverIndice(ind);
  const total = Object.keys(ind.obras).length, semDireito = WORKS.filter(w => !w.rights).length;
  const resumo = [
    `## Imagens da Galeria`,
    `- ${total} de ${semDireito} obras sem direito autoral com imagem própria`,
    `- novas nesta rodada: ${rel.novas.length}`,
    restantes ? `- ${restantes} ficaram para a próxima rodada (tempo esgotado)` : "",
    rel.puladas.length ? `- puladas (${rel.puladas.length}):\n${rel.puladas.map(x => `  - ${x}`).join("\n")}` : "",
    rel.erros.length ? `- erros (${rel.erros.length}), tentam de novo na próxima rodada:\n${rel.erros.map(x => `  - ${x}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
  console.log("\n" + resumo);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal().catch(e => { console.error(e); process.exit(1); });
