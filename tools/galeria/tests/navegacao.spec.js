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
  await page.click('.tabbar a[href="#turma"]');
  await expect.poll(() => tela(page)).toBe("turma");
  await expect(page).toHaveURL(/#turma$/);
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
  for (const [hash, view] of [["#turma", "turma"], ["#artistas", "acervo"], ["#acervo", "acervo"], ["#favoritas", "favoritas"], ["#ajustes", "ajustes"], ["#salas", "epocas"]]) {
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

test("Acervo: obras e artistas no mesmo lugar, com atalho para o artista na busca", async ({ page }) => {
  await visitante(page);
  await page.goto("./#acervo");
  await expect(page.locator("#acv-obras")).toBeVisible();
  await expect(page.locator("#artistas")).toBeHidden();
  await page.click('[data-acv="artistas"]');
  await expect(page.locator("#artistas")).toBeVisible();
  await expect(page.locator("#acv-obras")).toBeHidden();
  await expect(page.locator('[data-acv="artistas"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#col-title")).toContainText("artistas");
  await expect(page.locator("#artists .card, #artists button, #artists a").first()).toBeVisible();
  await page.click('[data-acv="obras"]');
  await expect(page.locator("#acv-obras")).toBeVisible();
  await expect(page.locator('[data-acv="obras"]')).toHaveAttribute("aria-pressed", "true");

  // procurar pelo nome mostra um atalho para a página do artista
  const nome = await page.evaluate(() => ARTISTS[WORKS[0].a].name);
  await page.fill("#q", nome);
  const atalho = page.locator("#acv-quem [data-artist]");
  await expect(atalho.first()).toBeVisible();
  await expect(atalho.first()).toContainText(nome);
  await atalho.first().click();
  await expect(page.locator("#viewer")).toBeVisible();
  await expect(page.locator("#viewer .artist-hero h2")).toHaveText(nome);

  // o endereço antigo #artistas abre o Acervo já na lista de artistas
  await page.goto("./#artistas");
  await expect.poll(() => tela(page)).toBe("acervo");
  await expect(page.locator("#artistas")).toBeVisible();
});

const tintaNaAba = page => page.evaluate(() => {
  const g = document.querySelector(".ink-m").getBoundingClientRect(), a = document.querySelector('.tabbar a[aria-current="true"]').getBoundingClientRect();
  return Math.abs(g.left - a.left) + Math.abs(g.width - a.width);
});
const animando = page => page.evaluate(() => document.querySelector(".tab-ink").getAnimations({ subtree: true }).length);

test("a tinta vinho fica embaixo da aba escolhida e escorre até a próxima", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await expect(page.locator(".tabbar")).toHaveClass(/tinta/);
  expect(await tintaNaAba(page)).toBeLessThan(2);
  await page.click('.tabbar a[href="#turma"]');
  expect(await animando(page)).toBeGreaterThan(0);
  await expect.poll(() => animando(page)).toBe(0);
  expect(await tintaNaAba(page)).toBeLessThan(2);
  // trocar de novo no meio do caminho parte de onde a tinta está, sem pular
  await page.click('.tabbar a[href="#favoritas"]');
  await page.click('.tabbar a[href="#hoje"]');
  await expect.poll(() => animando(page)).toBe(0);
  expect(await tintaNaAba(page)).toBeLessThan(2);
  // em Ajustes nenhuma aba fica marcada
  await page.click("#profile-btn");
  await page.click('[data-pm="settings"]');
  await expect.poll(() => tela(page)).toBe("ajustes");
  await expect(page.locator(".tabbar")).not.toHaveClass(/tinta/);
  await expect(page.locator('.tabbar a[aria-current="true"]')).toHaveCount(0);
});

test("voltar para Hoje: a tinta escorre inteira, não só a gotinha", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click('.tabbar a[href="#favoritas"]');
  await expect.poll(() => animando(page)).toBe(0);
  await page.click('.tabbar a[href="#hoje"]');
  await page.waitForTimeout(80);
  expect(await page.evaluate(() => document.querySelector(".ink-m").getAnimations().length)).toBe(1);
  await expect.poll(() => animando(page)).toBe(0);
  expect(await tintaNaAba(page)).toBeLessThan(2);
  await expect(page.locator('.tabbar a[href="#hoje"]')).toHaveAttribute("aria-current", "true");
});

test.describe("com movimento reduzido", () => {
  test.use({ reducedMotion: "reduce" });
  test("a tinta troca de aba sem escorrer", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.click('.tabbar a[href="#acervo"]');
    expect(await animando(page)).toBe(0);
    expect(await tintaNaAba(page)).toBeLessThan(2);
  });
});

test("no computador o menu fica no topo e acompanha a rolagem; no celular fica embaixo", async ({ page }) => {
  await visitante(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("./");
  const y = async () => (await page.locator(".tabbar").boundingBox()).y;
  expect(await y()).toBeLessThan(40);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(400);
  expect(await y()).toBeLessThan(40);                         // continua no topo ao rolar
  await page.click('.tabbar a[href="#acervo"]');
  expect(await tela(page)).toBe("acervo");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  expect(await y()).toBeGreaterThan(700);                     // no celular, embaixo
});

test("no computador a tela de boas-vindas é um painel, não a tela do celular esticada", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("./");
  await expect(page.locator("#welcome")).toBeVisible();
  const c = await page.locator(".wel-card").boundingBox();
  expect(c.width).toBeLessThanOrEqual(480);
  expect(c.height).toBeLessThan(740);                 // sobra pintura em volta do painel
  await expect(page.locator(".wel-card .abtn").first()).toBeVisible();
});
