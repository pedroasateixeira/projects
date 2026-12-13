/* Sequência de dias, congelamento, marcos e avisos variados. */
const { test, expect, visitante } = require("./apoio");

/* Põe dias de visita no aparelho (dias contados a partir de hoje: 1 = ontem). */
const dias = (page, atras, extra = {}) => page.addInitScript(([atras, extra]) => {
  const d = new Date(), hoje = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  localStorage.setItem("gb-visits", JSON.stringify(atras.map(n => hoje - n)));
  for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, JSON.stringify(v));
}, [atras, extra]);

test("o congelamento salva a sequência quando a pessoa pula um dia", async ({ page }) => {
  await visitante(page);
  await dias(page, [2, 3, 4, 5], { "gb-gelo": 1 });           // pulou ontem
  await page.goto("./");
  await expect(page.locator("#streak span")).toHaveText("6 dias seguidos");
  await expect(page.locator("#toast")).toContainText("congelamento salvou sua sequência de 6 dias");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gb-gelo")))).toBe(0);
});

test("sem congelamento, a sequência recomeça", async ({ page }) => {
  await visitante(page);
  await dias(page, [2, 3, 4]);
  await page.goto("./");
  await expect(page.locator("#streak span")).toHaveText("1º dia da sua sequência");
});

test("7 dias seguidos: comemoração e um congelamento de prêmio", async ({ page }) => {
  await visitante(page);
  await dias(page, [1, 2, 3, 4, 5, 6]);
  await page.goto("./");
  const marco = page.locator("#marco");
  await expect(marco).toBeVisible();
  await expect(page.locator("#marco-t")).toHaveText("7 dias seguidos!");
  await expect(page.locator("#marco-p")).toContainText("congelamento");
  await expect(page.locator("#streak span")).toHaveText("7 dias seguidos · 🧊 1");
  await marco.getByRole("button", { name: "Continuar" }).click();
  await expect(marco).toBeHidden();
  // no mesmo dia não comemora de novo
  await page.reload();
  await page.waitForTimeout(1200);
  await expect(marco).toBeHidden();
});

test("abrir pelo aviso limpa o endereço", async ({ page }) => {
  await visitante(page);
  await page.goto("./?av=p-fato#hoje");
  await expect.poll(() => page.url()).not.toContain("av=");
  expect(new URL(page.url()).hash).toBe("#hoje");
});
