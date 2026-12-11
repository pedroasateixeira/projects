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
