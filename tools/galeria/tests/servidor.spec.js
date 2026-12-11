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
