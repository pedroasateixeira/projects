/* Conta: entrar com e-mail, Apple e Google, consentimento de marketing (LGPD) e exclusão da conta. */
const { test, expect, visitante } = require("./apoio");

const lead = (page, uid) => page.evaluate(u => JSON.parse(localStorage.getItem("fake-db:leads/" + u) || "null"), uid);

test("entrar com e-mail: validação, senha errada, sucesso, consentimento e exclusão", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#profile-btn");
  await page.click('[data-pm="auth"]');
  await expect(page.locator("#auth")).toBeVisible();
  await page.click('#auth [data-provider="email"]');

  const email = page.locator('#auth-form [name=email]'), senha = page.locator('#auth-form [name=password]');
  await email.fill("ana@x");
  await senha.fill("abc");
  await page.click("#auth-submit");
  await expect(page.locator("#auth-err")).not.toBeEmpty();

  await email.fill("ana@x.com");
  await senha.fill("errada12");
  await page.click("#auth-submit");
  // a mensagem não revela se o e-mail tem conta
  await expect(page.locator("#auth-err")).toContainText(/e-mail ou senha/i);

  await senha.fill("senha1234");
  await page.click("#auth-submit");
  await expect(page.locator("#auth")).toBeHidden();
  await expect(page.locator("#pav")).toHaveText("A");

  // pergunta de novidades aparece uma vez; marketing começa desligado
  await expect(page.locator("#optin")).toBeVisible();
  expect((await lead(page, "u2")).marketingOptIn).toBe(false);
  await page.click("#optin-yes");
  await expect(page.locator("#optin")).toBeHidden();
  await expect.poll(async () => (await lead(page, "u2")).marketingOptIn).toBe(true);
  const l = await lead(page, "u2");
  expect(l).toMatchObject({ email: "ana@x.com", provider: "email", marketingAsked: true, termsVersion: expect.any(String) });

  // Ajustes mostra a conta
  await page.click("#profile-btn");
  await page.click('[data-pm="settings"]');
  await expect(page.locator("#acc-mkt")).toBeChecked();
  await expect(page.locator("#acc-mail")).toContainText("ana@x.com");
  await expect(page.locator("#acc-verify")).toBeVisible();

  // excluir: pede a senha porque o login não é recente
  await page.evaluate(() => { const u = JSON.parse(localStorage.getItem("fake-user")); u.t = Date.now() - 600000; localStorage.setItem("fake-user", JSON.stringify(u)); });
  await page.click("#acc-delete");
  await expect(page.locator("#del")).toBeVisible();
  await expect(page.locator("#del-pw")).toBeVisible();
  await page.fill("#del-pw", "senha1234");
  await page.click("#del-yes");
  await expect(page.locator("#del")).toBeHidden();
  expect(await page.evaluate(() => __fake.deleted)).toBe("u2");
  expect(await page.evaluate(() => __fake.dels)).toEqual(expect.arrayContaining(["users/u2", "leads/u2"]));
  expect(await lead(page, "u2")).toBeNull();
});

test("criar conta com e-mail envia verificação", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#profile-btn");
  await page.click('[data-pm="auth"]');
  await page.click('#auth [data-provider="email"]');
  await page.click('#auth-form [data-mode="up"]');
  await page.fill("#f-name", "Bia");
  await page.fill('#auth-form [name=email]', "bia@x.com");
  await page.fill('#auth-form [name=password]', "segura123");
  await page.click("#auth-submit");
  await expect(page.locator("#auth")).toBeHidden();
  expect(await page.evaluate(() => [__fake.created, __fake.verify])).toEqual(["bia@x.com", 1]);
  await page.click("#optin-no");
  await expect.poll(async () => (await lead(page, "u3")) && (await lead(page, "u3")).marketingAsked).toBe(true);
  expect((await lead(page, "u3")).marketingOptIn).toBe(false);
});

test("esqueci a senha", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#profile-btn");
  await page.click('[data-pm="auth"]');
  await page.click('#auth [data-provider="email"]');
  await page.fill('#auth-form [name=email]', "ana@x.com");
  await page.click("#auth-forgot");
  // a mensagem não diz se o e-mail tem conta (proteção contra descobrir cadastros)
  await expect(page.locator("#auth-err")).toContainText("Se houver uma conta com este e-mail", { timeout: 15000 });
  expect(await page.evaluate(() => __fake.reset)).toBe("ana@x.com");
});

test.describe("com a Apple ligada", () => {
  test.use({ comApple: true, comImagens: true });

  test("entrar com a Apple pelas boas-vindas e recusar novidades", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("#welcome [data-provider]")).toHaveText(["Continuar com a Apple", "Continuar com o Google", "Continuar com e-mail"]);
    await page.click('#welcome [data-provider="apple"]');
    await expect(page.locator("#welcome")).toBeHidden();
    await expect.poll(async () => (await lead(page, "u1") || {}).provider).toBe("apple");
    await expect(page.locator("#optin")).toBeVisible();
    await page.click("#optin-no");
    await expect.poll(async () => (await lead(page, "u1")).marketingAsked).toBe(true);
    const l = await lead(page, "u1");
    expect([l.marketingOptIn, l.marketingOptInAt ?? null]).toEqual([false, null]);
  });
});

test("sair da conta mantém as favoritas na nuvem e limpa o aparelho", async ({ page }) => {
  await page.goto("./");
  await page.click('#welcome [data-provider="google"]');
  await expect(page.locator("#welcome")).toBeHidden();
  await page.click("#optin-no");
  await page.click("#hoje [data-fav]");
  await expect(page.locator("#hoje [data-fav] .fav-t")).toHaveText("Obra guardada");
  await page.click("#profile-btn");
  await expect(page.locator("#pm-auth-t")).toHaveText("Sair da conta");
  await page.click('[data-pm="auth"]');
  await expect(page.locator(".toast")).toContainText("Você saiu");
  await expect(page.locator("#hoje [data-fav] .fav-t")).toHaveText("Guardar obra");
});
