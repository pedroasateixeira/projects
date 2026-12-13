const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../lib");

test("hora e dia locais por fuso", () => {
  const t = new Date("2026-12-11T10:30:00Z");
  assert.equal(L.local(t, "America/Sao_Paulo").hora, 7);
  assert.equal(L.local(t, "Asia/Tokyo").hora, 19);
  assert.equal(L.local(new Date("2026-12-11T00:10:00Z"), "Etc/UTC").hora, 0);
  // às 23h em São Paulo já é dia seguinte em UTC, mas o aviso usa o dia local
  const noite = new Date("2026-12-12T02:00:00Z");
  assert.equal(L.diaNoFuso(noite, "America/Sao_Paulo"), Math.floor(Date.UTC(2026, 11, 11) / 864e5));
  assert.equal(L.diaNoFuso(noite, "Etc/UTC"), Math.floor(Date.UTC(2026, 11, 12) / 864e5));
});

test("aviso do dia é a mesma obra do app", () => {
  const { workForDay, dayNum } = L.acervo();
  const n = dayNum(new Date(2026, 11, 11));
  const a = L.avisoDoDia(n);
  assert.equal(a.obra, workForDay(n).id);
  assert.match(a.title, /^Obra do dia: /);
  assert.equal(a.url, "./#obra-" + a.obra);
  for (const v of Object.values(a)) assert.equal(typeof v, "string", "o FCM só aceita textos");
});

test("validação do pedido de aviso", () => {
  const token = "x".repeat(150);
  assert.deepEqual(L.validarRegistro({ token, hora: 8, fuso: "America/Sao_Paulo" }), { ok: true, ativo: true, token, hora: 8, fuso: "America/Sao_Paulo" });
  assert.deepEqual(L.validarRegistro({ token, ativo: false }), { ok: true, ativo: false, token });
  assert.ok(L.validarRegistro({ token, hora: 24, fuso: "America/Sao_Paulo" }).erro);
  assert.ok(L.validarRegistro({ token, hora: 8, fuso: "Lua/Base" }).erro);
  assert.ok(L.validarRegistro({ token: "curto", hora: 8, fuso: "America/Sao_Paulo" }).erro);
  assert.ok(L.validarRegistro(null).erro);
  assert.equal(L.idDoToken(token).length, 40);
});

test("cadastro: só entra na lista quem aceitou e confirmou o e-mail", () => {
  const lead = { email: "a@x.com", name: "Ana Souza", marketingOptIn: true, source: "app", provider: "email" };
  assert.equal(L.acaoBrevo(null, { ...lead, marketingOptIn: false }, true).acao, "nada");
  assert.equal(L.acaoBrevo(null, lead, false).acao, "esperar");
  assert.equal(L.acaoBrevo(null, lead, true).acao, "incluir");
  assert.equal(L.acaoBrevo(lead, { ...lead, marketingOptIn: false }, true).acao, "remover");
  assert.equal(L.acaoBrevo(lead, null, false).acao, "apagar");
  assert.deepEqual(L.acaoBrevo(lead, { ...lead, email: "b@x.com" }, true), { acao: "trocar", email: "b@x.com", anterior: "a@x.com" });
  const c = L.contatoBrevo(lead, "7");
  assert.deepEqual(c.listIds, [7]);
  assert.equal(c.attributes.FIRSTNAME, "Ana");
  assert.equal(c.updateEnabled, true);
});

test("erros do app: limita tamanho e tira dados do endereço", () => {
  const e = L.limparErro({ m: "x".repeat(900), s: "pilha", u: "https://site/galeria/?email=a@x.com#hoje", v: "1.0.0" }, "UA");
  assert.equal(e.mensagem.length, 500);
  assert.equal(e.tela, "https://site/galeria/");
  assert.equal(L.limparErro({ m: "" }), null);
});

/* ---------- avisos variados ---------- */
const SP = "America/Sao_Paulo";
const em = (iso) => new Date(iso);              // horários em UTC; São Paulo = UTC-3
const diaSP = t => L.diaNoFuso(t, SP);

test("visita: aceita só o necessário", () => {
  const token = "x".repeat(150), agora = em("2026-12-11T12:00:00Z"), dia = Math.floor(agora / 864e5);
  const v = L.validarVisita({ token, dia, s: 5, epoca: "barroco", menor: false, resgate: true, turma: false, nome: "não guarda" }, agora);
  assert.deepEqual(v.dados, { ultimaVisita: dia, s: 5, epoca: "barroco", menor: false, resgate: true, turma: false });
  assert.ok(L.validarVisita({ token, dia: dia + 5 }, agora).erro, "dia longe de hoje");
  assert.ok(L.validarVisita({ token, dia, epoca: "lua" }, agora).erro);
  assert.ok(L.validarVisita({ token, dia, s: -1 }, agora).erro);
  assert.ok(L.validarVisita({ token, dia, menor: "sim" }, agora).erro);
  assert.ok(L.validarVisita({ token: "curto", dia }, agora).erro);
  assert.equal(L.validarAbriu({ modelo: "p-fato" }).modelo, "p-fato");
  assert.ok(L.validarAbriu({ modelo: "x-inventado" }).erro);
});

test("aviso da hora escolhida: varia, só textos, e não repete no dia", () => {
  const t = em("2026-12-11T11:00:00Z");           // 8h em São Paulo
  const d = { fuso: SP, hora: 8, ultimaVisita: diaSP(t) - 1, s: 4 };
  const a = L.avisoAgora(d, t, {}, () => 0);
  assert.equal(a.tipo, "principal");
  for (const v of Object.values(a.dados)) assert.equal(typeof v, "string");
  assert.match(a.dados.url, /^\.\/\?av=p-/);
  assert.deepEqual(a.mudanca.enviados, { dia: diaSP(t), tipos: ["principal"] });
  assert.equal(L.avisoAgora({ ...d, ...a.mudanca }, t), null, "já avisou nesta hora");
  assert.equal(L.avisoAgora({ ...d, ultimaVisita: diaSP(t) }, t), null, "já abriu hoje");
  assert.equal(L.avisoAgora({ ...d, hora: 9 }, t), null, "não é a hora dela");
  // o modelo anterior não se repete
  const b = L.avisoAgora({ ...d, ultimo: a.modelo }, t, {}, () => 0);
  assert.notEqual(b.modelo, a.modelo);
});

test("resgate às 21h só para quem tem sequência e não abriu hoje", () => {
  const t = em("2026-12-12T00:00:00Z");           // 21h do dia 11 em São Paulo
  const d = { fuso: SP, hora: 8, ultimaVisita: diaSP(t) - 1, s: 6, resgate: true, enviados: { dia: diaSP(t), tipos: ["principal"] } };
  const a = L.avisoAgora(d, t);
  assert.equal(a.tipo, "resgate");
  assert.match(a.dados.title + a.dados.body, /6|fogo|sequência|esperando/);
  assert.deepEqual(a.mudanca.enviados.tipos, ["principal", "resgate"]);
  assert.equal(L.avisoAgora({ ...d, menor: true }, t), null, "menor de idade não recebe pressão");
  assert.equal(L.avisoAgora({ ...d, resgate: false }, t), null, "desligou o resgate");
  assert.equal(L.avisoAgora({ ...d, s: 1 }, t), null, "sem sequência para salvar");
});

test("quem sumiu: volta, dia sim dia não, e despedida", () => {
  const t = em("2026-12-11T11:00:00Z"), hoje = diaSP(t);
  assert.equal(L.avisoAgora({ fuso: SP, hora: 8, ultimaVisita: hoje - 4 }, t).tipo, "volta");
  const impar = hoje % 2 ? t : em("2026-12-12T11:00:00Z"), hi = diaSP(impar);
  assert.equal(L.avisoAgora({ fuso: SP, hora: 8, ultimaVisita: hi - 8 }, impar), null);
  const a = L.avisoAgora({ fuso: SP, hora: 8, ultimaVisita: hoje - 20 }, t);
  assert.equal(a.tipo, "despedida");
  assert.equal(a.mudanca.despedida, hoje);
  assert.equal(L.avisoAgora({ fuso: SP, hora: 8, ultimaVisita: hoje - 20, despedida: hoje - 3 }, t), null, "depois da despedida, silêncio");
});

test("aviso da turma respeita o limite do dia", () => {
  const t = em("2026-12-11T15:00:00Z"), hoje = diaSP(t);
  const d = { fuso: SP, hora: 8, ultimaVisita: hoje - 1 };
  const a = L.avisoTurma(d, t, { quem: "Ana", turma: "Arte 3B", obra: L.acervo().WORKS[0].id });
  assert.equal(a.tipo, "turma");
  assert.match(a.dados.title + a.dados.body, /Ana/);
  assert.match(a.dados.url, /^\.\/\?av=t-.*#turma$/);
  assert.equal(L.avisoTurma({ ...d, ...a.mudanca }, t, { quem: "Ana", turma: "x" }), null, "um da turma por dia");
  assert.equal(L.avisoTurma({ ...d, enviados: { dia: hoje, tipos: ["principal", "resgate"] } }, t, { quem: "Ana" }), null);
  assert.equal(L.avisoTurma({ ...d, ultimaVisita: hoje }, t, { quem: "Ana" }), null, "já está no app hoje");
  assert.equal(L.avisoTurma({ ...d, turma: false }, t, { quem: "Ana" }), null, "desligou");
});
