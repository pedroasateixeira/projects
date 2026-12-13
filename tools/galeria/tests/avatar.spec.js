/* Foto de perfil: escolher um dos Rostos da Galeria, guardar no aparelho e na conta. */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { test, expect, visitante } = require("./apoio");

const APP = path.resolve(__dirname, "../../../galeria");
const banco = (page, p) => page.evaluate(k => JSON.parse(localStorage.getItem("fake-db:" + k) || "null"), p);
const imgDe = loc => loc.locator("img");

test("lista de fotos: arquivos 256 × 256, obras do acervo e sem obra sensível", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  const dados = await page.evaluate(() => ({
    lista: AVATARS, grupos: AVATAR_GROUPS,
    obras: AVATARS.map(a => { const w = WORKS.find(x => x.id === a.obra); return w ? { id: w.id, rights: !!w.rights, sensivel: SENSITIVE.has(w.id) } : null; }),
  }));
  expect(dados.lista.length).toBeGreaterThanOrEqual(20);
  expect(new Set(dados.lista.map(a => a.id)).size).toBe(dados.lista.length);
  for (const [i, a] of dados.lista.entries()) {
    expect(a.id, "id aceito pelas regras do banco").toMatch(/^[a-z0-9-]{1,40}$/);
    expect(a.id).not.toBe("letra");
    expect(dados.grupos[a.g], `grupo de ${a.id}`).toBeTruthy();
    expect(dados.obras[i], `obra de ${a.id}`).toMatchObject({ rights: false, sensivel: false });
    const arq = path.join(APP, "img/avatares", a.id + ".webp");
    expect(fs.existsSync(arq), arq).toBe(true);
    const m = await sharp(arq).metadata();
    expect([m.width, m.height], a.id).toEqual([256, 256]);
  }
  // pedido do dono do app: O Grito e rostos que não são de pessoas
  expect(dados.lista.map(a => a.id)).toEqual(expect.arrayContaining(["mona-lisa", "platao", "aristoteles", "o-grito"]));
  expect(dados.lista.filter(a => a.g !== "retratos").length).toBeGreaterThanOrEqual(5);
});

test("visitante escolhe O Grito: aparece no topo e continua depois de recarregar", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await expect(page.locator("#pav svg")).toBeVisible();          // sem foto: ícone de pessoa
  await page.click("#profile-btn");
  await page.click('[data-pm="avatar"]');
  const sheet = page.locator("#avsheet");
  await expect(sheet).toBeVisible();
  await expect(page.locator("#av-name")).toHaveText("Sem foto");
  await expect(sheet.locator('[data-av="letra"]')).toBeHidden();       // "Ficar sem foto" só aparece com foto
  await expect(sheet.locator('.av-tile[aria-pressed="true"]')).toHaveCount(0);
  const total = await page.evaluate(() => AVATARS.length);
  await expect(sheet.locator(".av-tile")).toHaveCount(total);
  await expect(sheet.locator(".av-h")).toHaveText(["Retratos", "Bichos, astros e cores"]);

  await sheet.locator('[data-av="o-grito"]').click();
  await expect(sheet.locator('[data-av="o-grito"]')).toHaveAttribute("aria-pressed", "true");
  await expect(sheet.locator('.av-tile[aria-pressed="true"]')).toHaveCount(1);
  await expect(sheet.locator('[data-av="letra"]')).toBeVisible();
  await expect(page.locator("#av-name")).toHaveText("O Grito");
  await expect(page.locator("#av-from")).toContainText("Munch");
  await expect(imgDe(page.locator("#av-big"))).toHaveAttribute("src", /img\/avatares\/o-grito\.webp\?v=/);
  await expect(imgDe(page.locator("#pav"))).toHaveAttribute("src", /o-grito\.webp/);

  // Platão mostra de que obra vem
  await sheet.locator('[data-av="platao"]').click();
  await expect(page.locator("#av-from")).toContainText("Escola de Atenas");
  await sheet.locator('[data-av="o-grito"]').click();

  await sheet.getByRole("button", { name: "Pronto" }).click();
  await expect(sheet).toBeHidden();
  await expect(imgDe(page.locator("#pav"))).toBeVisible();
  // a imagem carrega de verdade
  expect(await imgDe(page.locator("#pav")).evaluate(i => i.complete && i.naturalWidth)).toBe(256);

  await page.reload();
  await expect(imgDe(page.locator("#pav"))).toHaveAttribute("src", /o-grito\.webp/);
  await page.click("#profile-btn");
  await expect(imgDe(page.locator("#pm-av"))).toHaveAttribute("src", /o-grito\.webp/);

  // voltar para sem foto; Esc fecha a camada
  await page.click('[data-pm="avatar"]');
  await expect(page.locator('#avsheet [data-av="o-grito"]')).toBeFocused();
  await page.locator('#avsheet [data-av="letra"]').click();
  await expect(page.locator("#av-name")).toHaveText("Sem foto");
  await expect(sheet.locator(".av-tile").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.locator("#pav svg")).toBeVisible();
});

test("com conta: a foto escolhida antes sobe para a conta, troca em Ajustes e sai do aparelho ao sair", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  await page.click("#profile-btn");
  await page.click('[data-pm="avatar"]');
  await page.locator('#avsheet [data-av="o-grito"]').click();
  await page.keyboard.press("Escape");

  await page.click("#profile-btn");
  await page.click('[data-pm="auth"]');
  await page.click('#auth [data-provider="google"]');
  await page.click("#optin-no");
  await expect.poll(async () => (await banco(page, "users/u1") || {}).avatar).toBe("o-grito");
  await expect(imgDe(page.locator("#pav"))).toHaveAttribute("src", /o-grito\.webp/);

  // Ajustes → Conta → Trocar foto de perfil
  await page.click("#profile-btn");
  await page.click('[data-pm="settings"]');
  await expect(imgDe(page.locator("#acc-av"))).toHaveAttribute("src", /o-grito\.webp/);
  await page.click("#acc-photo");
  await expect(page.locator("#avsheet")).toBeVisible();
  await page.locator('#avsheet [data-av="mona-lisa"]').click();
  await page.locator("#avsheet").getByRole("button", { name: "Fechar" }).click();
  await expect(page.locator("#acc-photo")).toBeFocused();          // o foco volta para quem abriu
  await expect(imgDe(page.locator("#acc-av"))).toHaveAttribute("src", /mona-lisa\.webp/);
  await expect.poll(async () => (await banco(page, "users/u1")).avatar).toBe("mona-lisa");

  // sem foto: a conta guarda "letra" e mostra a inicial
  await page.click("#acc-photo");
  await page.locator('#avsheet [data-av="letra"]').click();
  await expect(page.locator("#av-big")).toHaveText("P");
  await expect(page.locator("#av-from")).toContainText("inicial do seu nome");
  await page.keyboard.press("Escape");
  await expect(page.locator("#acc-av")).toHaveText("P");
  await expect.poll(async () => (await banco(page, "users/u1")).avatar).toBe("letra");

  await page.click("#acc-photo");
  await page.locator('#avsheet [data-av="mona-lisa"]').click();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await banco(page, "users/u1")).avatar).toBe("mona-lisa");

  // sair: o aparelho fica sem foto; a conta continua com ela
  await page.click("#acc-logout");
  await expect(page.locator(".toast")).toContainText("Você saiu");
  expect(await page.evaluate(() => localStorage.getItem("gb-avatar"))).toBe("null");
  await expect(page.locator("#welcome")).toBeVisible();
  await page.click("#wel-guest");
  await expect(page.locator("#pav svg")).toBeVisible();
  expect((await banco(page, "users/u1")).avatar).toBe("mona-lisa");
});

test("outro aparelho: a foto da conta chega ao entrar e vale mais que a do aparelho", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("semeado")) return;
    sessionStorage.setItem("semeado", "1");
    localStorage.setItem("gb-welcome", '"guest"');
    localStorage.setItem("gb-avatar", '"leao"');
    localStorage.setItem("fake-db:users/u1", JSON.stringify({ favs: [], avatar: "vertumno" }));
  });
  await page.goto("./");
  await expect(imgDe(page.locator("#pav"))).toHaveAttribute("src", /leao\.webp/);
  await page.click("#profile-btn");
  await page.click('[data-pm="auth"]');
  await page.click('#auth [data-provider="google"]');
  await expect(imgDe(page.locator("#pav"))).toHaveAttribute("src", /vertumno\.webp/);
  expect((await banco(page, "users/u1")).avatar).toBe("vertumno");
});

test("conta com foto que saiu da lista fica com a inicial", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("gb-welcome", '"user"');
    localStorage.setItem("gb-account", JSON.stringify({ name: "Pedro Teste", email: "p@x.com" }));
    localStorage.setItem("fake-user", JSON.stringify({ uid: "u1", displayName: "Pedro Teste", email: "p@x.com", emailVerified: true }));
    localStorage.setItem("fake-db:users/u1", JSON.stringify({ favs: [], avatar: "nao-existe-mais" }));
    localStorage.setItem("fake-db:leads/u1", JSON.stringify({ marketingAsked: true }));
  });
  await page.goto("./");
  await expect(page.locator("#pav")).toHaveText("P");
  await page.waitForTimeout(300);
  await expect(page.locator("#pav")).toHaveText("P");
});
