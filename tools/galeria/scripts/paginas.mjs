#!/usr/bin/env node
/* Páginas de compartilhamento da Galeria de Bolso.
 *
 * Gera galeria/o/<id>.html para cada obra: quem recebe o link no WhatsApp ou numa rede
 * social vê a prévia da própria obra (título, artista, imagem), e quem toca no link
 * cai direto na obra dentro do app. Também gera sitemap.xml e robots.txt e acerta o
 * endereço do site nos pontos fixos do app (index.html e story).
 *
 * O endereço do site fica em tools/galeria/site.json (ou na variável SITE_URL).
 * Trocar de domínio = mudar esse arquivo e rodar de novo: npm run paginas
 * Uso: node scripts/paginas.mjs [--base=https://exemplo.com/] [--checar] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { carregarAcervo, RAIZ } from "./imagens.mjs";

const APP = path.join(RAIZ, "galeria");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const site = JSON.parse(fs.readFileSync(path.join(RAIZ, "tools/galeria/site.json"), "utf8"));
const BASE = String(args.base || process.env.SITE_URL || site.url).replace(/\/?$/, "/");

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const corta = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,;:.]$/, "") + "…"; };

function pagina(w, a, temImg, deAutor) {
  const titulo = `${w.t}, ${deAutor(a)}`;
  const desc = corta(w.about || `${w.t} (${w.y}), ${a.name}. ${w.mus}, ${w.city}.`, 180);
  const img = temImg ? `${BASE}img/obras/og/${w.id}.jpg` : `${BASE}img/og.png`;
  const destino = `../#obra-${w.id}`;
  return `<!doctype html><html lang="pt-BR" data-obra="${w.id}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)} · Galeria de Bolso</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${BASE}o/${w.id}.html">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Galeria de Bolso">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${BASE}o/${w.id}.html">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${w.t}, ${a.name}, ${w.y}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#E9E0CF">
<script src="../js/abrir.js"></script>
<meta http-equiv="refresh" content="0; url=${destino}">
<link rel="icon" type="image/png" href="../icon-192.png">
<link rel="stylesheet" href="../css/fonts.css">
<link rel="stylesheet" href="../css/style.css">
<link rel="stylesheet" href="../css/doc.css">
</head><body class="doc">
<header class="doc-top"><div class="wrap"><a href="../" class="brand" aria-label="Abrir a Galeria de Bolso"><img src="../img/logo-verde.png" alt="Galeria de Bolso" width="120" height="106"></a></div></header>
<main class="wrap doc-body">
<h1>${esc(w.t)}</h1>
<p class="lead">${esc(a.name)}, ${esc(w.y)}. ${esc(w.mus)}, ${esc(w.city)}.</p>
<p>${esc(w.about || "")}</p>
<p><a class="btn gold" href="${destino}">Ver a obra na Galeria de Bolso</a></p>
</main>
</body></html>
`;
}

function principal() {
  const { WORKS, ARTISTS, deAutor } = carregarAcervo();
  const dir = path.join(APP, "o");
  const arquivos = new Map();
  for (const w of WORKS) {
    const temImg = fs.existsSync(path.join(APP, `img/obras/og/${w.id}.jpg`));
    arquivos.set(path.join(dir, `${w.id}.html`), pagina(w, ARTISTS[w.a] || { name: "" }, temImg, deAutor));
  }
  arquivos.set(path.join(APP, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${BASE}</loc><changefreq>daily</changefreq></url>
<url><loc>${BASE}privacidade.html</loc></url>
<url><loc>${BASE}termos.html</loc></url>
<url><loc>${BASE}excluir-conta.html</loc></url>
</urlset>
`);
  arquivos.set(path.join(APP, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);

  // endereço do site nos pontos fixos do app
  const host = BASE.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const trocar = (arq, regras) => { let s = arquivos.get(arq) ?? fs.readFileSync(arq, "utf8"); for (const [re, novo] of regras) s = s.replace(re, novo); arquivos.set(arq, s); };
  trocar(path.join(APP, "index.html"), [
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${BASE}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${BASE}$2`],
    [/(<meta property="og:image" content=")[^"]*(")/, `$1${BASE}img/og.png$2`],
  ]);
  trocar(path.join(APP, "js/story.js"), [[/(const SITE=")[^"]*(")/, `$1${host}$2`]]);

  // páginas de obras que saíram do acervo
  const sobras = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".html") && !arquivos.has(path.join(dir, f))) : [];
  const mudou = [...arquivos].filter(([f, s]) => !fs.existsSync(f) || fs.readFileSync(f, "utf8") !== s);
  if (args.checar) {
    if (mudou.length || sobras.length) {
      console.error("Páginas desatualizadas. Rode: npm run paginas (em tools/galeria)\n" + [...mudou.map(([f]) => path.relative(RAIZ, f)), ...sobras.map(f => "sobrando: o/" + f)].slice(0, 20).join("\n"));
      process.exit(1);
    }
    console.log(`Páginas em dia (${WORKS.length} obras, ${BASE}).`);
    return;
  }
  fs.mkdirSync(dir, { recursive: true });
  for (const [f, s] of mudou) fs.writeFileSync(f, s);
  for (const f of sobras) fs.rmSync(path.join(dir, f));
  console.log(`${mudou.length} arquivo(s) atualizado(s), ${sobras.length} removido(s). Endereço: ${BASE}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal();
