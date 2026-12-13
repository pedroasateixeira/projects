/* Recursos que dependem do servidor (Cloud Functions), com o servidor simulado:
   aviso diário pelo Firebase Cloud Messaging, App Check e registro de erros. */
const { test, expect, visitante } = require("./apoio");

const API = "https://southamerica-east1-galeria-de-bolso.cloudfunctions.net";

// o Chromium completo (não o "headless shell") é o que aceita notificações
test.use({ serviceWorkers: "allow", channel: "chromium" });

/* Liga o servidor na configuração e grava o que o app pede a ele. */
async function servidor(context) {
  const pedidos = [];
  await context.route("**/js/firebase-config.js", async r => {
    const res = await r.fetch();
    const corpo = (await res.text()).replace("ativo:false", "ativo:true").replace('vapidKey:""', 'vapidKey:"VAPID-TESTE"').replace('appCheckKey:""', 'appCheckKey:"SITE-TESTE"');
    r.fulfill({ response: res, body: corpo });
  });
  await context.route(API + "/**", async r => {
    const req = r.request();
    pedidos.push({ nome: new URL(req.url()).pathname.slice(1), corpo: req.postData(), cabecalhos: req.headers() });
    r.fulfill({ status: req.url().endsWith("registrarErro") ? 204 : 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true}' });
  });
  return pedidos;
}

test("aviso diário pelo servidor: liga, muda o horário e desliga", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  const pedidos = await servidor(context);
  await visitante(page);
  await page.goto("./#ajustes");
  await page.evaluate(() => navigator.serviceWorker.ready);

  await page.click("label.switch:has(#rem-on)");
  await expect(page.locator("#rem-note")).toContainText("mesmo com o app fechado");
  const liga = pedidos.find(p => p.nome === "registrarAviso");
  const c = JSON.parse(liga.corpo);
  expect(c).toMatchObject({ token: "token-falso-do-aparelho-0123456789", ativo: true, hora: 8, fuso: expect.any(String) });
  expect(liga.cabecalhos["x-firebase-appcheck"]).toBe("appcheck-falso");
  expect(await page.evaluate(() => [__fake.vapid, __fake.tokenReg, __fake.appCheckKey])).toEqual(["VAPID-TESTE", true, "SITE-TESTE"]);

  await page.selectOption("#rem-hour", "19");
  await expect.poll(() => pedidos.filter(p => p.nome === "registrarAviso").length).toBe(2);
  expect(JSON.parse(pedidos.at(-1).corpo).hora).toBe(19);

  await page.click("label.switch:has(#rem-on)");
  await expect.poll(() => pedidos.filter(p => p.nome === "registrarAviso").length).toBe(3);
  expect(JSON.parse(pedidos.at(-1).corpo)).toEqual({ token: "token-falso-do-aparelho-0123456789", ativo: false });
  expect(await page.evaluate(() => __fake.tokenApagado)).toBe(true);
});

test("o service worker mostra o aviso que chega pelo servidor", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await visitante(page);
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const sw = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
  const avisos = await sw.evaluate(async () => {
    const dados = { data: { title: "Obra do dia: Mona Lisa", body: "Leonardo da Vinci, c. 1503.", url: "./#obra-mona-lisa", tag: "gb-daily" }, from: "111146078160" };
    await new Promise(ok => {
      const e = new PushEvent("push", { data: JSON.stringify(dados) });
      const esperas = []; e.waitUntil = p => esperas.push(p);
      self.dispatchEvent(e); Promise.allSettled(esperas).then(ok);
    });
    return (await self.registration.getNotifications()).map(n => [n.title, n.body, n.data.url]);
  });
  expect(avisos).toContainEqual(["Obra do dia: Mona Lisa", "Leonardo da Vinci, c. 1503.", "./#obra-mona-lisa"]);
});

test("erros do app vão para o registro, sem dados pessoais e com limite", async ({ page, context, erros }) => {
  const pedidos = await servidor(context);
  await visitante(page);
  await page.goto("./");
  await page.waitForLoadState("load");
  await page.evaluate(() => { for (let i = 0; i < 8; i++) setTimeout(() => { throw new Error("falha de teste " + i); }); });
  await expect.poll(() => pedidos.filter(p => p.nome === "registrarErro").length).toBe(5);
  await page.waitForTimeout(300);
  const enviados = pedidos.filter(p => p.nome === "registrarErro");
  expect(enviados.length).toBe(5);                          // no máximo 5 por visita
  const e = JSON.parse(enviados[0].corpo);
  expect(e.m).toContain("falha de teste");
  expect(Object.keys(e).sort()).toEqual(["m", "s", "u", "v"]);
  erros.length = 0;                                         // os erros acima foram de propósito
});

test("avisos variados: ajustes do resgate e da turma, visita e abertura pelo aviso", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  const pedidos = await servidor(context);
  await visitante(page);
  await page.goto("./#ajustes");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect(page.locator("#rem-extras")).toBeHidden();
  await page.click("label.switch:has(#rem-on)");
  await expect(page.locator("#rem-extras")).toBeVisible();
  await expect(page.locator("#rem-resgate")).toBeChecked();
  await expect(page.locator("#rem-turma")).toBeChecked();

  // desligar o resgate avisa o servidor (só o necessário, sem nome nem e-mail)
  await page.click("label.switch:has(#rem-resgate)");
  await expect(page.locator("#rem-resgate")).not.toBeChecked();
  await expect.poll(() => pedidos.filter(p => p.nome === "visita").map(p => JSON.parse(p.corpo).resgate)).toContain(false);
  const v = JSON.parse(pedidos.filter(p => p.nome === "visita").at(-1).corpo);
  expect(Object.keys(v).sort()).toEqual(["dia", "epoca", "menor", "resgate", "s", "token", "turma"]);
  expect(v).toMatchObject({ s: 1, menor: false, turma: true });

  await page.reload();
  await expect(page.locator("#rem-resgate")).not.toBeChecked();
  await expect(page.locator("#rem-extras")).toBeVisible();

  // abriu tocando num aviso: o servidor conta para aprender
  await page.goto("./?av=r-fogo#hoje");
  await expect.poll(() => pedidos.filter(p => p.nome === "abriuAviso").map(p => JSON.parse(p.corpo))).toContainEqual({ modelo: "r-fogo" });
  expect(page.url()).not.toContain("av=");
});

test("sem servidor, o service worker escolhe um aviso variado e não repete no dia", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await visitante(page);
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const sw = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
  const rodar = () => sw.evaluate(async () => {
    const d = new Date(), hoje = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    const c = await caches.open("gb-state"), url = n => new URL("state/" + n + ".json", self.registration.scope).href;
    const pôr = (n, o) => c.put(url(n), new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } }));
    if (!(await c.match(url("enviados")))) {
      await pôr("settings", { on: true, hour: 0 });
      await pôr("visita", { dia: hoje - 1, s: 1, epoca: null, menor: false });
    }
    await new Promise(ok => {
      const e = new Event("periodicsync"); e.tag = "gb-daily";
      const esperas = []; e.waitUntil = p => esperas.push(p);
      self.dispatchEvent(e); Promise.allSettled(esperas).then(ok);
    });
    return (await self.registration.getNotifications()).map(n => n.data.url);
  });
  const primeiro = await rodar();
  expect(primeiro).toHaveLength(1);
  expect(primeiro[0]).toMatch(/^\.\/\?av=p-[a-z]+/);
  expect(await rodar(), "não manda outro aviso principal no mesmo dia").toEqual(primeiro);
});
