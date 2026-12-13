/* Conteúdo: favoritas, filtro de nudez artística, story e funcionamento sem internet. */
const { test, expect, visitante, tela } = require("./apoio");

test("favoritas: vazia com atalho, guardar obra e convite para entrar", async ({ page }) => {
  await visitante(page);
  await page.goto("./#favoritas");
  await expect(page.locator("#favoritas .empty")).toContainText("Nenhuma obra guardada");
  await page.click("#favoritas .empty a");
  await expect.poll(() => tela(page)).toBe("acervo");

  await page.click('.tabbar a[href="#hoje"]');
  await page.click("#hoje [data-fav]");
  await expect(page.locator("#hoje [data-fav] .fav-t")).toHaveText("Obra guardada");
  await expect(page.locator(".toast")).toContainText("Obra guardada nas favoritas");
  await page.click('.tabbar a[href="#favoritas"]');
  await expect(page.locator("#grid-favs .card, #favoritas .card").first()).toBeVisible();
  await expect(page.locator("#fav-cta")).toBeVisible();
});

test("ocultar nudez artística: grade e obra aberta ficam veladas até tocar", async ({ page }) => {
  await visitante(page);
  await page.goto("./#ajustes");
  await page.click("label.switch:has(#veil-on)");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("gb-veil"))).toBe("true");
  await page.click('.tabbar a[href="#acervo"]');
  await page.fill("#q", "venus");
  await expect(page.locator("#grid .frame.veil").first()).toBeVisible();
  const [veladas, total] = await page.evaluate(() => [document.querySelectorAll("#grid .frame.veil").length, document.querySelectorAll("#grid .frame").length]);
  expect(veladas).toBeGreaterThan(0);
  expect(veladas).toBeLessThanOrEqual(total);
  await page.click("#grid .card");
  await expect(page.locator("#viewer .frame.veil")).toBeVisible();
  await page.click("#viewer [data-unveil]");
  await expect(page.locator("#viewer .frame.veil")).toHaveCount(0);
});

test.describe("com imagens", () => {
  test.use({ comImagens: true });

  test("story abre e fecha com o botão voltar sem sair de Hoje", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.click("#hoje [data-story]");
    await expect(page.locator("#story")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#story")).toBeHidden();
    expect(await tela(page)).toBe("hoje");
  });

  test("sem internet: avisa e se recupera sozinho quando a rede volta", async ({ page, context }) => {
    await visitante(page);
    await page.addInitScript(() => localStorage.removeItem("gb-img-v2"));
    await page.goto("./");
    await expect(page.locator("#hoje img.on").first()).toBeVisible();

    let semRede = true;
    await context.unroute(/wikipedia\.org|commons\.wikimedia\.org/);
    await context.route(/wikipedia\.org|commons\.wikimedia\.org/, r => semRede
      ? r.abort("internetdisconnected")
      : r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ thumbnail: { source: "https://upload.wikimedia.org/x/thumb/a/b/c.jpg/320px-c.jpg" }, originalimage: { source: "https://upload.wikimedia.org/x/c.jpg", width: 900 } }) }));
    await context.setOffline(true);
    await page.click('.tabbar a[href="#acervo"]');       // obras novas pedem imagens sem rede
    await page.click('.tabbar a[href="#hoje"]');
    await expect(page.locator(".notice")).toContainText("sem internet");

    semRede = false;
    await context.setOffline(false);
    await expect(page.locator(".notice")).toHaveCount(0, { timeout: 10000 });
    await page.click('.tabbar a[href="#acervo"]');
    await expect(page.locator("#grid img.on").first()).toBeVisible();
  });

  test.describe("modo offline", () => {
    test.use({ serviceWorkers: "allow" });
    test("sem internet o app abre pelo cache, com a obra do dia", async ({ page, context }) => {
      await visitante(page);
      await page.goto("./");
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload();
      await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
      await expect(page.locator("#hoje img.on").first()).toBeVisible();
      await context.setOffline(true);
      await page.reload();
      await expect(page.locator("#hoje h2, #hoje h1").first()).toBeVisible();
      await expect(page.locator("#hoje img.on").first()).toBeVisible();
    });
  });
});

test("crédito da imagem leva o link da licença (CC BY-SA e CC0 exigem)", async ({ page }) => {
  await visitante(page);
  await page.goto("./#obra-batalha-avai");
  const c = page.locator("#viewer .p-credit");
  await expect(c).toContainText("Halley Pacheco de Oliveira");
  await expect(c).toContainText("imagem redimensionada");
  await expect(c.locator('a[rel~="license"]')).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/3.0/deed.pt");
  await page.goto("./#obra-mona-lisa");
  await page.reload();
  await expect(page.locator("#viewer .p-credit")).toContainText("Domínio público");
});

test("botão de baixar a imagem da obra", async ({ page }) => {
  await visitante(page);
  await page.goto("./#obra-mona-lisa");
  const [arquivo] = await Promise.all([page.waitForEvent("download"), page.click('#viewer [data-download="mona-lisa"]')]);
  expect(arquivo.suggestedFilename()).toBe("galeria-de-bolso-mona-lisa.webp");
  const caminho = await arquivo.path();
  const cab = require("fs").readFileSync(caminho).subarray(0, 12).toString("latin1");
  expect(cab.startsWith("RIFF") && cab.endsWith("WEBP")).toBe(true);       // é uma imagem WebP de verdade
  await expect(page.locator("#toast")).toContainText("Imagem salva. Crédito: Leonardo da Vinci");
  // obra protegida por direito autoral: não tem imagem, não tem botão
  await page.goto("./#obra-guernica");
  await page.reload();
  await expect(page.locator("#viewer .p-actions")).toBeVisible();
  await expect(page.locator("#viewer [data-download]")).toHaveCount(0);
});
