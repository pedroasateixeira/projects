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
  // frases prontas, reações e vereditos das turmas: o trecho de turmas.js que só tem as listas
  const t = ler("turmas.js"), i = t.indexOf("const FRASES="), j = t.indexOf("const MAX_TURMAS");
  const listas = i >= 0 && j > i ? t.slice(i, j) : "const FRASES=[],REACOES=[],VEREDITOS=[];";
  vm.runInContext([ler("data.js"), ler("imagens.js") || "const OWN_IMG={};", ler("daily.js"), ler("avisos.js"), listas,
    ";this.__a={WORKS,ARTISTS,PERIODS,SENSITIVE,OWN_IMG,dayNum,workForDay,AVISOS:typeof AVISOS!=='undefined'?AVISOS:null,FRASES,REACOES,VEREDITOS};"].join("\n"), ctx);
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

/* ---------- avisos variados (js/avisos.js, o mesmo motor do app) ---------- */
/* O app conta que foi aberto: dia (número do dia local), sequência, época preferida, idade declarada
   e as opções de aviso. Nada além disso fica guardado. */
function validarVisita(b, agora = new Date()) {
  if (!b || typeof b !== "object") return { erro: "corpo inválido" };
  const token = b.token;
  if (typeof token !== "string" || token.length < 20 || token.length > 4096 || /\s/.test(token)) return { erro: "token inválido" };
  const hoje = Math.floor(agora.getTime() / 864e5);
  if (!Number.isInteger(b.dia) || Math.abs(b.dia - hoje) > 1) return { erro: "dia inválido" };
  const s = b.s == null ? 0 : b.s;
  if (!Number.isInteger(s) || s < 0 || s > 10000) return { erro: "sequência inválida" };
  const epoca = b.epoca == null ? null : b.epoca;
  if (epoca !== null && !acervo().PERIODS.some(p => p.id === epoca)) return { erro: "época inválida" };
  const bool = (x, d) => x == null ? d : x;
  const menor = bool(b.menor, false), resgate = bool(b.resgate, true), turma = bool(b.turma, true);
  if (![menor, resgate, turma].every(x => typeof x === "boolean")) return { erro: "opção inválida" };
  return { ok: true, token, dados: { ultimaVisita: b.dia, s, epoca, menor, resgate, turma } };
}
/* Só conta abertura de modelos que existem. */
function validarAbriu(b) {
  const m = b && b.modelo;
  if (typeof m !== "string" || !acervo().AVISOS.MODELOS.some(x => x.id === m)) return { erro: "modelo inválido" };
  return { ok: true, modelo: m };
}
/* O FCM só aceita textos. */
function paraFcm(m, extra = {}) {
  const { OWN_IMG, SENSITIVE } = acervo();
  const d = { title: m.title, body: m.body, url: m.url, tag: m.tag, obra: m.obra, modelo: m.id, ...extra };
  // a obra do dia vai como imagem grande; obras com nudez não aparecem na tela de bloqueio
  if (m.tipo !== "turma" && OWN_IMG && OWN_IMG[m.obra] && !(SENSITIVE && SENSITIVE.has(m.obra))) d.image = `img/obras/og/${m.obra}.jpg`;
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]));
}
const enviadosHoje = (d, hoje) => d.enviados && d.enviados.dia === hoje ? (d.enviados.tipos || []) : [];
/* Decide o aviso desta hora para um aparelho (d = documento avisos/{id}).
   Devolve null ou {tipo, dados (para o FCM), mudanca (para o documento)}. */
function avisoAgora(d, agora, pesos = {}, rand = Math.random) {
  const { AVISOS } = acervo();
  const hoje = diaNoFuso(agora, d.fuso), hora = local(agora, d.fuso).hora;
  const ultimaVisita = Number.isInteger(d.ultimaVisita) ? d.ultimaVisita : null, env = enviadosHoje(d, hoje);
  const tipo = AVISOS.plano({ hoje, hora, horaEscolhida: d.hora, ultimaVisita, enviados: env,
    s: d.s, menor: d.menor === true, resgate: d.resgate, exata: true });
  if (!tipo) return null;
  const m = AVISOS.escolher(tipo, { n: hoje, s: d.s || 0, k: ultimaVisita == null ? 1 : hoje - ultimaVisita, h: hora,
    epoca: d.epoca || null, menor: d.menor === true }, { pesos, ultimo: d.ultimo || null, rand });
  if (!m) return null;
  const mudanca = { enviados: { dia: hoje, tipos: [...env, tipo] }, ultimo: m.id };
  return { tipo, modelo: m.id, dados: paraFcm(m), mudanca };
}
/* Texto curto de uma mensagem da turma (texto livre ou frase pronta), para mostrar no aviso. */
function textoMsg(msg) {
  if (!msg) return "";
  const { FRASES } = acervo();
  const f = msg.frase && (FRASES || []).find(x => x.id === msg.frase);
  const t = String(msg.texto || (f && f.t) || "").replace(/\s+/g, " ").trim();
  return t.length > 100 ? t.slice(0, 99).replace(/\s+\S*$/, "") + "…" : t;
}
const emojiReacao = id => ((acervo().REACOES || []).find(r => r.id === id) || {}).e || "";
const emojiVeredito = id => ((acervo().VEREDITOS || []).find(v => v.id === id) || {}).e || "";
/* Uma interação na turma: aviso para um aparelho de outro membro (d = documento avisos/{id}).
   ev: msg | resp | pin | reacao | voto | entrou. Não conta no limite do dia. */
function avisoTurma(d, agora, { quem, turma, tid, obra, ev = "msg", txt = "", emoji = "" }, pesos = {}, rand = Math.random) {
  const { AVISOS, WORKS } = acervo();
  if (!d.fuso || !fusoValido(d.fuso)) return null;
  if (!AVISOS.podeTurma({ turma: d.turma })) return null;
  const hoje = diaNoFuso(agora, d.fuso), w = WORKS.find(x => x.id === obra);
  const m = AVISOS.escolher("turma", { n: hoje, w, ev, txt: String(txt || "").slice(0, 100), emoji: String(emoji || "").slice(0, 8),
    tid: /^[A-Za-z0-9_-]{1,64}$/.test(tid || "") ? tid : "",
    quem: String(quem || "Alguém").slice(0, 40), turma: String(turma || "").slice(0, 40), menor: d.menor === true }, { pesos, rand });
  if (!m) return null;
  return { tipo: "turma", modelo: m.id, dados: paraFcm(m), mudanca: { ultimaTurma: agora } };
}

/* Quem mudou de reação ou de voto entre duas versões de um mapa {uid: valor}: [[uid, valor novo]]. */
function novosValores(antes, depois) {
  const a = antes || {}, d = depois || {};
  return Object.entries(d).filter(([uid, v]) => typeof v === "string" && v && a[uid] !== v);
}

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

module.exports = { novosValores, textoMsg, emojiReacao, emojiVeredito, validarVisita, validarAbriu, paraFcm, avisoAgora, avisoTurma, acervo, fusoValido, local, diaNoFuso, avisoDoDia, validarRegistro, idDoToken, TOKEN_MORTO, acaoBrevo, contatoBrevo, limparErro };
