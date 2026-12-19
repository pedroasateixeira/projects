/* Salas da Antiguidade e da Idade Média: régua do tempo, nome das salas, autoria anônima,
   quiz e obra do dia (as obras novas só entram no sorteio a partir da data "desde"). */
const { test, expect, visitante } = require("./apoio");

test("régua do tempo começa em 800 a.C., com as treze salas em ordem e sem sobreposição", async ({ page }) => {
  await visitante(page);
  await page.goto("./#salas");
  const bandas = page.locator("#ruler .band");
  await expect(bandas).toHaveCount(13);
  await expect(bandas.first()).toHaveText("Grécia e Roma");
  await expect(page.locator("#ruler .tick span").first()).toHaveText("800 a.C.");
  const r = await page.evaluate(() => {
    const b = id => { const el = document.querySelector(`#ruler .band[data-room="${id}"]`); return [el.offsetLeft, el.offsetLeft + el.offsetWidth]; };
    const dot = id => document.querySelector(`#ruler .dot[data-open="${id}"]`).offsetLeft;
    document.querySelector("#ruler-scroll").scrollLeft = 0;
    const rotulos = [...document.querySelectorAll("#ruler .tick span")], ruler = document.querySelector("#ruler").getBoundingClientRect();
    const prim = rotulos[0].getBoundingClientRect(), ult = rotulos[rotulos.length - 1].getBoundingClientRect();
    return { gr: b("grecia-roma"), bi: b("bizantino"), go: b("gotico"), dipilo: dot("anfora-dipilo"), taull: dot("pantocrator-taull"),
      bordas: [prim.left - ruler.left, ruler.right - ult.right], alturas: [prim.height, ult.height], ultimo: rotulos[rotulos.length - 1].textContent };
  });
  expect(r.gr[1]).toBeLessThanOrEqual(r.bi[0]);
  expect(r.bi[1]).toBeLessThanOrEqual(r.go[0]);
  expect(r.dipilo).toBeLessThan(r.bi[0]);                       // a obra mais antiga fica na faixa da Grécia e Roma
  expect(r.taull).toBeGreaterThan(r.bi[0]);
  expect(r.taull).toBeLessThan(r.go[0]);
  // os rótulos das pontas ("800 a.C." e "1900") cabem inteiros na régua, numa linha só
  expect(r.ultimo).toBe("1900");
  expect(r.bordas[0]).toBeGreaterThanOrEqual(0);
  expect(r.bordas[1]).toBeGreaterThanOrEqual(0);
  expect(Math.abs(r.alturas[0] - r.alturas[1])).toBeLessThan(2);
  await expect(page.locator("#rooms .room-card")).toHaveCount(13);
  await expect(page.locator("#rooms .room-card").first()).toContainText("13 obras");
});

test("sala da Grécia e Roma: obras por data, nome com artigo e autoria anônima nos textos", async ({ page }) => {
  await visitante(page);
  await page.goto("./#grecia-roma");
  await expect(page.locator("#room h3")).toHaveText("Grécia e Roma");
  const cards = page.locator("#room-grid .card");
  await expect(cards).toHaveCount(13);
  await expect(cards.first()).toHaveAttribute("data-open", "anfora-dipilo");
  await cards.first().click();
  await expect(page.locator("#viewer .ctx-name")).toHaveText("Sala da Grécia e Roma · 1 de 13");
  await expect(page.locator("#viewer .p-tags [data-artist]")).toHaveText("Mais do Mestre do Dípilo");
  await expect(page.locator("#viewer .ctx .btn[data-room]")).toHaveText("Entrar na sala da Grécia e Roma");
  // obra de autoria anônima: frases sem "de Artistas..."
  const t = await page.evaluate(() => [GBShare.text(WORKS.find(w => w.id === "mosaico-alexandre"), ARTISTS["anon-romano"]), deAutor(ARTISTS.taull), deAutor(ARTISTS.monet), salaDe(PERIODS.find(p => p.id === "gotico"))]);
  expect(t).toEqual(["Mosaico de Alexandre (c. 120–100 a.C.), de artistas romanos anônimos. Vi na Galeria de Bolso:", "do Mestre de Taüll", "de Claude Monet", "do Gótico"]);
});

test("quiz: “Quem pintou?” usa só artistas de nome conhecido, em vários dias", async ({ page }) => {
  await visitante(page);
  for (const dia of ["2026-12-20", "2027-01-03", "2027-02-11", "2027-03-19", "2027-05-02", "2027-07-23"]) {
    await page.clock.setFixedTime(new Date(dia + "T12:00:00"));
    await page.goto("./");
    const r = await page.evaluate(() => {
      const q = document.querySelectorAll("#quiz .q")[1];
      const anon = new Set(Object.values(ARTISTS).filter(a => a.anon).map(a => a.name));
      return { pergunta: q.querySelector("h3").textContent, opcoes: [...q.querySelectorAll(".opt")].map(o => o.textContent), anon: [...anon] };
    });
    expect(r.pergunta, dia).toMatch(/^Quem pintou/);
    expect(r.opcoes, dia).toHaveLength(4);
    expect(r.opcoes.filter(o => r.anon.includes(o)), dia).toEqual([]);
  }
});

test("obra do dia: dias passados não mudam, e as obras novas entram a partir de “desde”", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  const r = await page.evaluate(() => {
    const antes = shuffle(WORKS.filter(w => !w.rights && !w.desde), rng(1888));
    const d0 = diaDaData("2026-12-20");
    let mudaram = 0, novas = 0;
    for (let n = d0 - 500; n < d0; n++) if (workForDay(n) !== antes[((n % antes.length) + antes.length) % antes.length]) mudaram++;
    for (let n = d0; n < d0 + 365; n++) if (workForDay(n).desde) novas++;
    return { mudaram, novas, depois: poolDoDia(d0).length, antes: poolDoDia(d0 - 1).length, comData: WORKS.filter(w => w.desde && !w.rights).length };
  });
  expect(r.mudaram).toBe(0);
  expect(r.depois - r.antes).toBe(r.comData);
  expect(r.novas).toBeGreaterThan(0);
});
