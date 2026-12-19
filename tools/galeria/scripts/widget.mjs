/* Dados dos widgets do app Android: a obra do dia de cada data, para o widget mostrar sem abrir o app.
   Gera galeria/widget/dias.json (não vai para o repositório: a publicação gera de novo a cada deploy).
   A obra de cada dia vem do mesmo js/daily.js do app, então o widget e o app sempre concordam.

   Uso: node scripts/widget.mjs [--dias=200] [--saida=caminho]

   Formato: { v: 1, gerado: "AAAA-MM-DD", base: "https://…/", dias: { "AAAA-MM-DD": obra } }
   obra = { id, t (título), a (artista), y (data), f (curiosidade curta), i (imagem 480px ou null),
            s (1 = nudez: o widget desfoca), c (cor da sala) } */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const APP = path.join(RAIZ, "galeria");
const corta = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

export function carregar() {
  const ctx = vm.createContext({});
  const ler = f => fs.readFileSync(path.join(APP, "js", f), "utf8");
  vm.runInContext([ler("data.js"), ler("imagens.js"), ler("daily.js"),
    ";this.__d={WORKS,ARTISTS,PERIODS,SENSITIVE,OWN_IMG,workForDay,diaDaData};"].join("\n"), ctx);
  return ctx.__d;
}

const data = n => new Date(n * 864e5).toISOString().slice(0, 10);

/* Obra do dia n no formato do widget. */
export function obraDoWidget(A, n) {
  const w = A.workForDay(n), a = A.ARTISTS[w.a] || { name: "" }, p = A.PERIODS.find(x => x.id === w.p) || {};
  return {
    id: w.id, t: w.t, a: a.name, y: String(w.y), f: corta((w.facts || [])[0], 170),
    i: A.OWN_IMG[w.id] ? `img/obras/${w.id}-480.webp` : null,
    s: A.SENSITIVE.has(w.id) ? 1 : 0, c: p.wall || "#6E2438",
  };
}

export function gerar({ hoje = new Date(), dias = 200, base = "https://galeriadebolso.com.br/" } = {}) {
  const A = carregar(), n0 = Math.floor(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate()) / 864e5);
  const out = { v: 1, gerado: data(n0), base, dias: {} };
  for (let n = n0 - 2; n <= n0 + dias; n++) out.dias[data(n)] = obraDoWidget(A, n);   // 2 dias antes: fusos atrás do UTC
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = k => (process.argv.find(x => x.startsWith(`--${k}=`)) || "").split("=").slice(1).join("=");
  const saida = arg("saida") || path.join(APP, "widget", "dias.json");
  const json = gerar({ dias: Number(arg("dias")) || 200 });
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, JSON.stringify(json));
  console.log(`widget: ${Object.keys(json.dias).length} dias em ${path.relative(RAIZ, saida)} (${(fs.statSync(saida).size / 1024).toFixed(0)} KB)`);
}
