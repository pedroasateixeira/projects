/* Apoio comum aos testes: rede falsa e coleta de erros da página. */
const { test: base, expect } = require("@playwright/test");
const FB = require("./firebase-falso.js");

const IMG = require("fs").readFileSync(__dirname + "/obra.jpg");
const RESUMO = JSON.stringify({ thumbnail: { source: "https://upload.wikimedia.org/x/thumb/a/b/c.jpg/320px-c.jpg" }, originalimage: { source: "https://upload.wikimedia.org/x/c.jpg", width: 900 } });

const test = base.extend({
  // opções por teste
  comImagens: [false, { option: true }],
  comApple: [false, { option: true }],
  erros: async ({}, use) => { await use([]); },
  page: async ({ page, context, comImagens, comApple, erros }, use) => {
    page.on("pageerror", e => erros.push(e.message));
    await context.route(/wikipedia\.org|commons\.wikimedia\.org/, r => r.fulfill({ status: comImagens ? 200 : 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: comImagens ? RESUMO : "{}" }));
    await context.route("https://upload.wikimedia.org/**", r => r.fulfill({ status: 200, contentType: "image/jpeg", headers: { "access-control-allow-origin": "*" }, body: IMG }));
    await context.route("https://www.gstatic.com/firebasejs/**", r => { const n = r.request().url().split("/").pop(); r.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: FB[n] || "" }); });
    if (comApple) await context.route("**/js/firebase-config.js", async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace("apple:false", "apple:true") }); });
    await use(page);
    // um pedido ainda a caminho quando o teste acaba (ex.: route.fetch) não vira erro solto no fechamento
    await context.unrouteAll({ behavior: "ignoreErrors" });
    expect(erros, "erros de JavaScript na página").toEqual([]);
  },
});

/* Pula a tela de boas-vindas (visitante que já escolheu). */
const visitante = page => page.addInitScript(() => localStorage.setItem("gb-welcome", '"guest"'));
const tela = page => page.evaluate(() => document.documentElement.dataset.view);

/* Turmas: põe documentos no banco falso (uma vez por teste) e entra como uma pessoa.
   Páginas do mesmo teste dividem o banco; cada uma continua sendo quem entrou nela. */
const pessoa = (page, uid, nome, docs = {}) => page.addInitScript(([uid, nome, docs]) => {
  localStorage.setItem("gb-welcome", '"guest"');
  if (!localStorage.getItem("semeado")) { localStorage.setItem("semeado", "1"); for (const [p, d] of Object.entries(docs)) localStorage.setItem("fake-db:" + p, JSON.stringify(d)); }
  if (!uid) return;
  localStorage.setItem("fake-db:leads/" + uid, '{"marketingAsked":true}');
  localStorage.setItem("gb-account", JSON.stringify({ name: nome, email: uid + "@x.com" }));
  localStorage.setItem("fake-user", JSON.stringify({ uid, displayName: nome, email: uid + "@x.com", emailVerified: true }));
}, [uid, nome, docs]);
/* Documentos de uma turma pronta: turma, convite, membros e mensagens. */
function turma({ tid = "t1", nome = "Família", dono = "u1", membros = { u1: "Pedro", u7: "Marina" }, cod = "CodigoDeConvite00001", msgs = {} } = {}) {
  const antes = Date.now() - 3600e3, d = {};
  d[`turmas/${tid}`] = { nome, dono, convite: cod, criada: antes };
  d[`convites/${cod}`] = { turma: tid, nome, dono, criado: antes };
  for (const [u, n] of Object.entries(membros)) d[`turmas/${tid}/membros/${u}`] = { nome: n, avatar: null, convite: cod, desde: antes };
  let i = 0;
  for (const [id, m] of Object.entries(msgs)) d[`turmas/${tid}/msgs/${id}`] = { obra: null, resp: null, reac: {}, criada: antes + 60e3 * ++i, ...m };
  return d;
}
const banco = (page, p) => page.evaluate(k => JSON.parse(localStorage.getItem("fake-db:" + k) || "null"), p);
const colecao = (page, p) => page.evaluate(pre => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("fake-db:" + pre + "/") && k.slice(9 + pre.length).indexOf("/") < 0) o[k.slice(9 + pre.length)] = JSON.parse(localStorage.getItem(k)); } return o; }, p);

module.exports = { test, expect, visitante, tela, pessoa, turma, banco, colecao };
