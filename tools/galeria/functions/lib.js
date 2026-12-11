/* Regras do servidor sem dependência do Firebase (testáveis com node --test). */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

/* ---------- acervo: mesmo data.js e daily.js do app ---------- */
let ACERVO = null;
function acervo() {
  if (ACERVO) return ACERVO;
  // no deploy os arquivos são copiados para ./acervo; em desenvolvimento vêm direto do app
  const dirs = [path.join(__dirname, "acervo"), path.join(__dirname, "../../../galeria/js")];
  const dir = dirs.find(d => fs.existsSync(path.join(d, "data.js")));
  if (!dir) throw new Error("acervo não encontrado (rode npm run copiar-acervo)");
  const ler = f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), "utf8") : "";
  const ctx = vm.createContext({});
  vm.runInContext([ler("data.js"), ler("imagens.js") || "const OWN_IMG={};", ler("daily.js"),
    ";this.__a={WORKS,ARTISTS,OWN_IMG,dayNum,workForDay};"].join("\n"), ctx);
  return (ACERVO = ctx.__a);
}

/* ---------- datas e fusos ---------- */
function fusoValido(tz) {
  if (typeof tz !== "string" || tz.length > 60) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}
/* Data e hora locais num fuso. */
function local(agora, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" })
    .formatToParts(agora).filter(x => x.type !== "literal").map(x => [x.type, Number(x.value)]));
  return { ano: p.year, mes: p.month, dia: p.day, hora: p.hour % 24 };
}
/* Número do dia no fuso (mesma conta do app: dias desde 1970 pela data local). */
function diaNoFuso(agora, tz) {
  const l = local(agora, tz);
  return Math.floor(Date.UTC(l.ano, l.mes - 1, l.dia) / 864e5);
}

/* ---------- aviso diário ---------- */
/* Conteúdo do aviso do dia n (igual ao aviso que o app mostra sozinho). Só textos: o FCM exige strings. */
function avisoDoDia(n) {
  const { workForDay, ARTISTS, OWN_IMG } = acervo();
  const w = workForDay(n), a = ARTISTS[w.a] || { name: "" };
  const d = {
    title: "Obra do dia: " + w.t,
    body: `${a.name}, ${w.y}. Toque para conhecer a história desta obra.`,
    url: "./#obra-" + w.id,
    tag: "gb-daily",
    obra: w.id,
  };
  if (OWN_IMG && OWN_IMG[w.id]) d.image = `img/obras/og/${w.id}.jpg`;
  return d;
}

/* Valida o pedido do app para ligar, mudar ou desligar o aviso. */
function validarRegistro(b) {
  if (!b || typeof b !== "object") return { erro: "corpo inválido" };
  const token = b.token;
  if (typeof token !== "string" || token.length < 20 || token.length > 4096 || /\s/.test(token)) return { erro: "token inválido" };
  if (b.ativo === false) return { ok: true, ativo: false, token };
  const hora = Number(b.hora);
  if (!Number.isInteger(hora) || hora < 0 || hora > 23) return { erro: "hora inválida" };
  if (!fusoValido(b.fuso)) return { erro: "fuso inválido" };
  return { ok: true, ativo: true, token, hora, fuso: b.fuso };
}
const idDoToken = token => crypto.createHash("sha256").update(token).digest("hex").slice(0, 40);

/* Erros de envio que significam "este aparelho não recebe mais": o token é apagado. */
const TOKEN_MORTO = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);

/* ---------- cadastro (leads) para a ferramenta de e-mail ---------- */
/* Decide o que fazer no Brevo quando o cadastro muda. */
function acaoBrevo(antes, depois, verificado) {
  const email = (depois && depois.email) || (antes && antes.email) || "";
  if (!email) return { acao: "nada" };
  if (!depois) return { acao: "apagar", email };                          // conta excluída: apaga o contato
  if (antes && antes.email && antes.email !== depois.email) return { acao: "trocar", email: depois.email, anterior: antes.email };
  if (!depois.marketingOptIn) return antes && antes.marketingOptIn ? { acao: "remover", email } : { acao: "nada" };
  if (!verificado) return { acao: "esperar", email };                     // só e-mails confirmados entram na lista
  return { acao: "incluir", email };
}
function contatoBrevo(lead, lista) {
  const nome = String(lead.name || "").trim();
  return {
    email: lead.email,
    attributes: { FIRSTNAME: nome.split(/\s+/)[0] || "", NOME: nome, ORIGEM: lead.source || "", ENTRADA: lead.provider || "" },
    listIds: [Number(lista)],
    updateEnabled: true,
  };
}

/* ---------- erros do app ---------- */
function limparErro(b, ua) {
  if (!b || typeof b !== "object") return null;
  const s = (x, n) => String(x ?? "").slice(0, n);
  const msg = s(b.m, 500).trim();
  if (!msg) return null;
  // nada de dados pessoais: só a parte do endereço que diz a tela
  const tela = s(b.u, 200).replace(/[?].*$/, "");
  return { mensagem: msg, pilha: s(b.s, 4000), tela, versao: s(b.v, 20), navegador: s(ua, 200) };
}

module.exports = { acervo, fusoValido, local, diaNoFuso, avisoDoDia, validarRegistro, idDoToken, TOKEN_MORTO, acaoBrevo, contatoBrevo, limparErro };
