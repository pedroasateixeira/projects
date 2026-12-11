/* Imagens próprias (img/obras), créditos e páginas de compartilhamento (o/<id>.html). */
const { test, expect, visitante } = require("./apoio");
const fs = require("fs");
const IMG = fs.readFileSync(__dirname + "/obra.jpg");

test.describe("imagens próprias", () => {
  test("usa a imagem do próprio app, mostra o crédito e não consulta a Wikipédia para essa obra", async ({ page, context }) => {
    await visitante(page);
    const pedidosWiki = [];
    page.on("request", r => { if (/wikipedia\.org|commons\.wikimedia/.test(r.url())) pedidosWiki.push(r.url()); });
    await context.route("**/js/imagens.js", r => r.fulfill({ contentType: "text/javascript", body: 'const OWN_IMG={"mona-lisa":{w:700,h:960,v:"abc12345",cr:"Leonardo da Vinci · Domínio público · Wikimedia Commons",src:"https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg"}};' }));
    await context.route("**/img/obras/**", r => r.fulfill({ contentType: "image/jpeg", body: IMG }));
    await page.goto("./#obra-mona-lisa");
    const img = page.locator("#viewer .frame img");
    await expect(img).toHaveClass(/on/);
    await expect(img).toHaveAttribute("src", "img/obras/mona-lisa-1200.webp?v=abc12345");
    await expect(page.locator("#viewer .p-credit")).toContainText("Domínio público");
    await expect(page.locator("#viewer .p-credit a")).toHaveAttribute("href", /commons\.wikimedia\.org/);
    expect(pedidosWiki.filter(u => /Mona_Lisa|mona/i.test(decodeURIComponent(u)))).toEqual([]);
  });

  test("índice de imagens do app é válido", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    const problemas = await page.evaluate(() => Object.entries(OWN_IMG).flatMap(([id, o]) => {
      const w = W[id] || WORKS.find(x => x.id === id), p = [];
      if (!w) p.push(`${id}: obra não existe`);
      else if (w.rights) p.push(`${id}: obra protegida não pode ter imagem`);
      if (!o.cr || !o.src || !o.v) p.push(`${id}: sem crédito, fonte ou versão`);
      return p;
    }).filter(Boolean));
    expect(problemas).toEqual([]);
  });
});

test.describe("páginas de compartilhamento", () => {
  test("toda obra tem página, com prévia própria", async ({ page, request }) => {
    await visitante(page);
    await page.goto("./");
    const todos = await page.evaluate(() => WORKS.map(w => w.id));
    expect(todos.length).toBeGreaterThan(100);
    const faltando = [];
    for (const id of todos) {
      const r = await request.get(`o/${id}.html`);
      if (!r.ok()) { faltando.push(id); continue; }
      const html = await r.text();
      if (!html.includes(`og:url" content="`) || !html.includes(`/o/${id}.html"`)) faltando.push(id + " (sem og:url)");
    }
    expect(faltando).toEqual([]);
  });

  test("o link compartilhado abre a obra no app e o voltar não prende na página", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.goto("o/mona-lisa.html");
    await expect(page).toHaveURL(/\/galeria\/#obra-mona-lisa$/);
    await expect(page.locator("#viewer")).toBeVisible();
    await expect(page.locator("#viewer")).toContainText("Mona Lisa");
    await page.goBack();
    await expect(page.locator("#viewer")).toBeHidden();
    await page.goBack();
    await expect(page).not.toHaveURL(/\/o\/mona-lisa\.html/);
  });

  test("compartilhar usa o link da página da obra", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    const link = await page.evaluate(() => GBShare.link("mona-lisa"));
    expect(link).toMatch(/\/galeria\/o\/mona-lisa\.html$/);
  });
});
