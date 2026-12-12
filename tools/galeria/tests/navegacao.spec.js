/* Navegação: abas, botão voltar do celular, visualizador de obras, menu e links diretos. */
const { test, expect, visitante, tela } = require("./apoio");

test("primeira visita mostra as boas-vindas e o visitante entra sem conta", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#welcome")).toBeVisible();
  await expect(page.locator("#welcome [data-provider]")).toHaveText(["Continuar com o Google", "Continuar com e-mail"]);
  await page.click("#wel-guest");
  await expect(page.locator("#welcome")).toBeHidden();
  expect(await tela(page)).toBe("hoje");
  // não mostra de novo na próxima visita
  await page.reload();
  await expect(page.locator("#hoje")).toBeVisible();
  await expect(page.locator("#welcome")).toBeHidden();
});

test("tela de entrada: pintura famosa ao fundo, com crédito, que muda a cada vez", async ({ page }) => {
  const vista = async () => {
    await page.goto("./");
    const bg = page.locator("#wel-bg");
    await expect(bg).toHaveClass(/on/);               // a imagem carregou e apareceu
    const id = await bg.getAttribute("data-obra");
    const w = await page.evaluate(id => { const w = WORKS.find(x => x.id === id); return { t: w.t, a: ARTISTS[w.a].name, own: !!OWN_IMG[id], sens: SENSITIVE.has(id) }; }, id);
    expect(w.own, "imagem própria").toBe(true);
    expect(w.sens, "sem nudez nem violência").toBe(false);
    expect(await bg.getAttribute("src")).toContain("img/obras/" + id + "-1200.webp");
    await expect(page.locator("#wel-credit")).toHaveText(`${w.t} · ${w.a}`);
    return id;
  };
  const vistas = [await vista(), await vista(), await vista()];
  expect(new Set(vistas).size, "uma pintura diferente a cada entrada").toBe(3);
  // logo claro sobre a pintura; botões continuam funcionando
  await expect(page.locator("#welcome .wel-logo")).toHaveAttribute("src", "img/logo.png");
  await page.click("#wel-guest");
  await expect(page.locator("#welcome")).toBeHidden();
});

test("título e prévia de compartilhamento", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await expect(page).toHaveTitle("Galeria de Bolso · Uma obra de arte por dia");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /img\/og\.png$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
});

test("abas e botão voltar", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click('.tabbar a[href="#artistas"]');
  await expect.poll(() => tela(page)).toBe("artistas");
  await page.click('.tabbar a[href="#acervo"]');
  await expect.poll(() => tela(page)).toBe("acervo");
  await expect(page).toHaveURL(/#acervo$/);

  // visualizador: abrir, passar para a próxima, voltar fecha, voltar de novo vai para Hoje
  await page.click("#grid .card");
  await expect(page.locator("#viewer")).toBeVisible();
  const primeira = await page.evaluate(() => location.hash);
  expect(primeira).toMatch(/^#obra-/);
  await page.click('[data-v="next"]');
  await expect.poll(() => page.evaluate(() => location.hash)).not.toBe(primeira);
  await page.goBack();
  await expect(page.locator("#viewer")).toBeHidden();
  expect(await tela(page)).toBe("acervo");
  await page.goBack();
  await expect.poll(() => tela(page)).toBe("hoje");
});

test("fechar o visualizador pelo X não deixa lixo no histórico", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  const antes = await page.evaluate(() => history.length);
  await page.click("#strip [data-open]");
  await expect(page.locator("#viewer")).toBeVisible();
  await page.click('[data-v="close"]');
  await expect(page.locator("#viewer")).toBeHidden();
  await expect.poll(() => page.evaluate(() => location.hash)).not.toMatch(/obra-/);
  // o X volta no histórico: a página continua no mesmo ponto
  await expect.poll(() => page.evaluate(() => history.length)).toBeLessThanOrEqual(antes + 1);
});

test("menu do perfil fecha com o botão voltar", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#profile-btn");
  await expect(page.locator("#pmenu")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#pmenu")).toBeHidden();
  expect(await tela(page)).toBe("hoje");
});

test("link direto para uma obra abre a obra e o voltar leva para Hoje", async ({ page }) => {
  await visitante(page);
  await page.goto("./#obra-mona-lisa");
  await expect(page.locator("#viewer")).toBeVisible();
  await expect(page.locator("#viewer")).toContainText("Mona Lisa");
  await page.goBack();
  await expect(page.locator("#viewer")).toBeHidden();
  await expect.poll(() => tela(page)).toBe("hoje");
  await expect(page.locator("#hoje")).toBeVisible();
});

test("links de tema e de sala dentro da obra mudam de tela", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#strip [data-open]");
  await page.locator("#viewer [data-theme-go]").first().click();
  await expect.poll(() => tela(page)).toBe("acervo");
  await expect(page.locator("#viewer")).toBeHidden();
  await expect(page.locator("#count")).toContainText(/\d+ obras?/);
  await page.goBack();
  await expect.poll(() => tela(page)).toBe("hoje");

  await page.click("#strip [data-open]");
  await page.locator("#viewer [data-room]").first().click();
  await expect.poll(() => tela(page)).toBe("epocas");
  await page.goBack();
  await expect.poll(() => tela(page)).toBe("hoje");
});

test("abrir direto numa aba pelo endereço", async ({ page }) => {
  await visitante(page);
  for (const [hash, view] of [["#artistas", "artistas"], ["#acervo", "acervo"], ["#favoritas", "favoritas"], ["#ajustes", "ajustes"], ["#salas", "epocas"]]) {
    await page.goto("./" + hash);
    await expect.poll(() => tela(page)).toBe(view);
  }
});

test("link direto para uma aba: voltar e a aba Hoje levam para Hoje", async ({ page }) => {
  await visitante(page);
  await page.goto("./#favoritas");
  await page.click("#favoritas .empty a");
  await expect.poll(() => tela(page)).toBe("acervo");
  await page.click('.tabbar a[href="#hoje"]');
  await expect.poll(() => tela(page)).toBe("hoje");
  await expect(page.locator("#hoje")).toBeVisible();

  await page.goto("./#artistas");
  await page.goBack();
  await expect.poll(() => tela(page)).toBe("hoje");
});
