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
    expect(erros, "erros de JavaScript na página").toEqual([]);
  },
});

/* Pula a tela de boas-vindas (visitante que já escolheu). */
const visitante = page => page.addInitScript(() => localStorage.setItem("gb-welcome", '"guest"'));
const tela = page => page.evaluate(() => document.documentElement.dataset.view);

module.exports = { test, expect, visitante, tela };
