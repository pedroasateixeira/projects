/* Funções do servidor da Galeria de Bolso (Firebase Cloud Functions, plano Blaze).
 *
 *   registrarAviso   o app liga, muda ou desliga o aviso diário deste aparelho
 *   visita           o app conta que foi aberto (dia, sequência, época preferida, opções)
 *   abriuAviso       alguém abriu o app tocando num aviso: conta para aprender qual mensagem funciona
 *   enviarAvisos     a cada hora: o aviso do dia (mensagens variadas), o resgate da sequência
 *                    às 21h, a volta para quem sumiu e a despedida (js/avisos.js decide)
 *   avisoTurma       alguém comentou na turma: avisa os outros membros (no máximo 2 avisos por dia)
 *   cadastroBrevo    leva para a lista de e-mail só quem aceitou receber novidades
 *                    e confirmou o e-mail; tira quem desistiu ou excluiu a conta
 *   limparConta      quando uma conta é excluída, apaga tudo o que era dela
 *   registrarErro    erros do app vão para o Cloud Logging / Error Reporting
 *
 * Configuração em .env (sem segredos) e no Secret Manager (BREVO_API_KEY).
 * Veja galeria/firebase/LEIA-ME.md. */
const { setGlobalOptions } = require("firebase-functions/v2");
const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentWritten, onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const functionsV1 = require("firebase-functions/v1");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { getAuth } = require("firebase-admin/auth");
const { getAppCheck } = require("firebase-admin/app-check");
const L = require("./lib");

initializeApp();
const db = () => getFirestore();

const REGIAO = process.env.REGIAO || "southamerica-east1";
const REGIAO_FIRESTORE = process.env.REGIAO_FIRESTORE || REGIAO;
const ORIGENS = (process.env.ORIGENS || "").split(",").map(s => s.trim()).filter(Boolean);
const EXIGIR_APPCHECK = process.env.EXIGIR_APPCHECK === "true";
const BREVO_ATIVO = process.env.BREVO_ATIVO === "true";
const BREVO_LISTA = Number(process.env.BREVO_LISTA || 0);
const BREVO_API_KEY = defineSecret("BREVO_API_KEY");

setGlobalOptions({ region: REGIAO, maxInstances: 5, memory: "256MiB" });

/* ---------- apoio às chamadas do app ---------- */
const corsOpts = { cors: ORIGENS.length ? ORIGENS : true, invoker: "public" };

/* App Check: com EXIGIR_APPCHECK=true, só o app de verdade consegue chamar. */
async function appCheckOk(req) {
  const t = req.get("X-Firebase-AppCheck");
  if (!t) return !EXIGIR_APPCHECK;
  try { await getAppCheck().verifyToken(t); return true; } catch { return false; }
}
function corpo(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  try { return JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body || req.rawBody || "")); } catch { return null; }
}
/* Limite simples por endereço (por instância): evita abuso barato. */
const janelas = new Map();
function excedeu(chave, max, ms = 60000) {
  const agora = Date.now(), j = janelas.get(chave) || { n: 0, ate: agora + ms };
  if (agora > j.ate) { j.n = 0; j.ate = agora + ms; }
  j.n++; janelas.set(chave, j);
  if (janelas.size > 5000) janelas.clear();
  return j.n > max;
}

/* ---------- aviso diário ---------- */
exports.registrarAviso = onRequest(corsOpts, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("use POST");
  if (excedeu("aviso:" + req.ip, 20)) return res.status(429).send("muitas tentativas");
  if (!(await appCheckOk(req))) return res.status(401).send("app não verificado");
  const v = L.validarRegistro(corpo(req));
  if (v.erro) return res.status(400).json({ erro: v.erro });
  const ref = db().collection("avisos").doc(L.idDoToken(v.token));
  if (!v.ativo) { await ref.delete(); return res.json({ ok: true, ativo: false }); }
  // quem está logado tem o aviso ligado à conta (para apagar junto se excluir a conta)
  let uid = null;
  const auth = req.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) { try { uid = (await getAuth().verifyIdToken(auth.slice(7))).uid; } catch { /* segue sem conta */ } }
  await ref.set({ token: v.token, hora: v.hora, fuso: v.fuso, uid, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
  await db().collection("avisos_meta").doc("fusos").set({ lista: FieldValue.arrayUnion(v.fuso) }, { merge: true });
  res.json({ ok: true, ativo: true });
});

/* O app foi aberto: guarda só o necessário para decidir os avisos deste aparelho. */
exports.visita = onRequest(corsOpts, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("use POST");
  if (excedeu("visita:" + req.ip, 30)) return res.status(429).send("muitas tentativas");
  if (!(await appCheckOk(req))) return res.status(401).send("app não verificado");
  const v = L.validarVisita(corpo(req));
  if (v.erro) return res.status(400).json({ erro: v.erro });
  const ref = db().collection("avisos").doc(L.idDoToken(v.token));
  try { await ref.update({ ...v.dados, atualizadoEm: FieldValue.serverTimestamp() }); }
  catch (e) { if (e.code === 5 || /NOT_FOUND/.test(e.message)) return res.status(404).json({ erro: "aviso não ligado" }); throw e; }
  res.json({ ok: true });
});

/* Abriu pelo aviso: soma uma abertura para o modelo de mensagem (sem nada da pessoa). */
exports.abriuAviso = onRequest(corsOpts, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("use POST");
  if (excedeu("abriu:" + req.ip, 10)) return res.status(429).send("muitas tentativas");
  if (!(await appCheckOk(req))) return res.status(401).send("app não verificado");
  const v = L.validarAbriu(corpo(req));
  if (v.erro) return res.status(400).json({ erro: v.erro });
  await db().collection("avisos_stats").doc(v.modelo).set({ abertos: FieldValue.increment(1) }, { merge: true });
  res.json({ ok: true });
});

/* Pesos aprendidos: a taxa de abertura de cada mensagem. */
async function pesosAtuais() {
  const snap = await db().collection("avisos_stats").get();
  const st = {}; snap.docs.forEach(d => { st[d.id] = d.data(); });
  return L.acervo().AVISOS.pesos(st);
}
/* Envia uma lista de [documento, aviso] e registra o que saiu; apaga aparelhos que não recebem mais. */
async function enviar(itens) {
  let ok = 0, mortos = 0;
  const conta = {};
  for (let i = 0; i < itens.length; i += 500) {
    const lote = itens.slice(i, i + 500);
    const r = await getMessaging().sendEach(lote.map(([d, a]) => ({
      token: d.get("token"), data: a.dados,
      webpush: { headers: { Urgency: a.tipo === "resgate" ? "high" : "normal", TTL: String((a.tipo === "resgate" ? 3 : 6) * 3600) } },
    })));
    const b = db().batch();
    r.responses.forEach((x, k) => {
      const [d, a] = lote[k];
      if (x.success) { ok++; conta[a.modelo] = (conta[a.modelo] || 0) + 1; b.update(d.ref, a.mudanca); }
      else if (x.error && L.TOKEN_MORTO.has(x.error.code)) { mortos++; b.delete(d.ref); }
    });
    for (const [m, n] of Object.entries(conta)) b.set(db().collection("avisos_stats").doc(m), { enviados: FieldValue.increment(n) }, { merge: true });
    await b.commit();
    for (const m of Object.keys(conta)) delete conta[m];
  }
  return { ok, mortos };
}

exports.enviarAvisos = onSchedule({ schedule: "0 * * * *", timeZone: "Etc/UTC", retryCount: 0, timeoutSeconds: 300 }, async () => {
  const agora = new Date();
  const meta = await db().collection("avisos_meta").doc("fusos").get();
  const fusos = (meta.exists && meta.data().lista || []).filter(L.fusoValido);
  const pesos = await pesosAtuais();
  const { HORA_RESGATE } = L.acervo().AVISOS;
  let enviados = 0, removidos = 0;
  for (const fuso of fusos) {
    const hora = L.local(agora, fuso).hora, hoje = L.diaNoFuso(agora, fuso);
    const col = db().collection("avisos").where("fuso", "==", fuso);
    const docs = new Map();
    (await col.where("hora", "==", hora).get()).docs.forEach(d => docs.set(d.id, d));
    // às 21h: quem abriu ontem e ainda não abriu hoje pode perder a sequência
    if (hora === HORA_RESGATE) (await col.where("resgate", "==", true).where("ultimaVisita", "==", hoje - 1).get()).docs.forEach(d => docs.set(d.id, d));
    const itens = [];
    for (const d of docs.values()) { const a = L.avisoAgora(d.data(), agora, pesos); if (a) itens.push([d, a]); }
    if (!itens.length) continue;
    const r = await enviar(itens);
    enviados += r.ok; removidos += r.mortos;
  }
  logger.info("avisos enviados", { enviados, removidos, fusos: fusos.length });
});

/* Alguém comentou na turma: avisa os outros membros que têm o aviso ligado. */
exports.avisoTurma = onDocumentCreated({ document: "turmas/{tid}/msgs/{mid}", region: REGIAO_FIRESTORE, retry: false }, async ev => {
  const msg = ev.data && ev.data.data(); if (!msg) return;
  const tid = ev.params.tid, agora = new Date();
  const [turma, membros] = await Promise.all([db().collection("turmas").doc(tid).get(), db().collection("turmas").doc(tid).collection("membros").get()]);
  if (!turma.exists) return;
  const autor = membros.docs.find(d => d.id === msg.autor);
  const outros = membros.docs.map(d => d.id).filter(uid => uid !== msg.autor);
  if (!outros.length) return;
  const pesos = await pesosAtuais(), itens = [];
  for (let i = 0; i < outros.length; i += 30) {
    const snap = await db().collection("avisos").where("uid", "in", outros.slice(i, i + 30)).get();
    for (const d of snap.docs) {
      const a = L.avisoTurma(d.data(), agora, { quem: autor ? autor.get("nome") : "", turma: turma.get("nome"), obra: msg.obra }, pesos);
      if (a) itens.push([d, a]);
    }
  }
  if (!itens.length) return;
  const r = await enviar(itens);
  logger.info("aviso da turma", { enviados: r.ok, removidos: r.mortos });
});

/* ---------- cadastro para a ferramenta de e-mail (Brevo) ---------- */
async function brevo(metodo, caminho, corpoJson) {
  const r = await fetch("https://api.brevo.com/v3" + caminho, {
    method: metodo,
    headers: { "api-key": BREVO_API_KEY.value(), "content-type": "application/json", accept: "application/json" },
    body: corpoJson ? JSON.stringify(corpoJson) : undefined,
  });
  if (r.ok || r.status === 404) return r.status;            // 404: contato já não existia
  throw new Error(`Brevo ${metodo} ${caminho}: ${r.status} ${(await r.text()).slice(0, 200)}`);
}
const apagarContato = email => brevo("DELETE", "/contacts/" + encodeURIComponent(email));

if (BREVO_ATIVO) {
  exports.cadastroBrevo = onDocumentWritten({ document: "leads/{uid}", region: REGIAO_FIRESTORE, secrets: [BREVO_API_KEY], retry: false }, async ev => {
    const antes = ev.data.before.exists ? ev.data.before.data() : null;
    const depois = ev.data.after.exists ? ev.data.after.data() : null;
    const uid = ev.params.uid;
    const sync = db().collection("leads_sync").doc(uid);
    let verificado = false;
    if (depois && depois.marketingOptIn) {
      try { verificado = (await getAuth().getUser(uid)).emailVerified; } catch { verificado = false; }
    }
    const a = L.acaoBrevo(antes, depois, verificado);
    const estado = (await sync.get()).data() || {};
    switch (a.acao) {
      case "apagar":
        await apagarContato(a.email); await sync.delete(); break;
      case "trocar":
        await apagarContato(a.anterior); await sync.delete();
        if (depois.marketingOptIn && verificado) { await brevo("POST", "/contacts", L.contatoBrevo(depois, BREVO_LISTA)); await sync.set({ email: a.email, em: FieldValue.serverTimestamp() }); }
        break;
      case "remover":
        await brevo("POST", `/contacts/lists/${BREVO_LISTA}/contacts/remove`, { emails: [a.email] }); await sync.delete(); break;
      case "incluir":
        if (estado.email === a.email) break;                    // já está na lista
        await brevo("POST", "/contacts", L.contatoBrevo(depois, BREVO_LISTA));
        await sync.set({ email: a.email, em: FieldValue.serverTimestamp() });
        break;
      default: break;                                           // "esperar" (e-mail não confirmado) ou "nada"
    }
    if (a.acao !== "nada") logger.info("cadastro", { acao: a.acao });   // sem e-mail no log
  });
}

/* ---------- conta excluída ---------- */
const limpezaOpts = BREVO_ATIVO ? { secrets: ["BREVO_API_KEY"] } : {};
exports.limparConta = functionsV1.runWith(limpezaOpts).region(REGIAO).auth.user().onDelete(async user => {
  const uid = user.uid, d = db();
  const avisos = await d.collection("avisos").where("uid", "==", uid).get();
  const lote = d.batch();
  for (const ref of [d.collection("users").doc(uid), d.collection("leads").doc(uid), d.collection("leads_sync").doc(uid)]) lote.delete(ref);
  avisos.docs.forEach(x => lote.delete(x.ref));
  await lote.commit();
  if (BREVO_ATIVO && user.email) { try { await apagarContato(user.email); } catch (e) { logger.error("Brevo: contato não apagado", { erro: e.message }); } }
  logger.info("conta limpa", { avisos: avisos.size });
});

/* ---------- erros do app ---------- */
exports.registrarErro = onRequest(corsOpts, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("use POST");
  if (excedeu("erro:" + req.ip, 10)) return res.status(429).end();
  const e = L.limparErro(corpo(req), req.get("user-agent"));
  if (!e) return res.status(400).end();
  // formato que o Error Reporting reconhece e agrupa
  console.error(JSON.stringify({
    severity: "ERROR",
    "@type": "type.googleapis.com/google.devtools.clouderrorreporting.v1beta1.ReportedErrorEvent",
    message: e.pilha && e.pilha.includes(e.mensagem) ? e.pilha : `${e.mensagem}\n${e.pilha}`.trim(),
    serviceContext: { service: "galeria-app", version: e.versao || "?" },
    context: { httpRequest: { url: e.tela, userAgent: e.navegador } },
  }));
  res.status(204).end();
});
