/* Turmas: criar, convidar, conversar (frases e texto livre), veredito, comentários em cima da obra,
   moderação (reagir, denunciar, bloquear, apagar), sair, apagar e excluir a conta. */
const { test, expect, visitante, tela, pessoa, turma, banco, colecao } = require("./apoio");

const hoje = page => page.evaluate(() => GALERIA.todayWork.id);
// obra com imagem própria, sem direito autoral e sem véu: dá para comentar em cima
const obraLivre = page => page.evaluate(() => WORKS.find(w => OWN_IMG[w.id] && !w.rights && !SENSITIVE.has(w.id)).id);
const abrirObra = (page, id) => page.evaluate(id => GALERIA.open(id), id);

test("visitante vê o convite para entrar e criar uma turma", async ({ page }) => {
  await visitante(page);
  await page.goto("./#turma");
  const box = page.locator("#turma-hoje");
  await expect(box).toContainText("Crie uma turma");
  await box.locator('[data-tt="entrar"]').click();
  await expect(page.locator("#auth")).toBeVisible();
});

test("criar a turma, mandar o convite e a amiga entrar pelo link", async ({ page, context }) => {
  await pessoa(page, "u1", "Pedro Teste");
  await page.goto("./#turma");
  const box = page.locator("#turma-hoje");
  await expect(box).toContainText("Você ainda não está em nenhuma turma");
  await box.locator('[data-tt="criar"]').click();
  await expect(page.locator("#tsheet")).toBeVisible();
  await expect(page.locator('#ts-criar [name="eu"]')).toHaveValue("Pedro");          // primeiro nome da conta
  await page.click('#ts-criar button[type="submit"]');
  await expect(page.locator("#ts-err")).toContainText("Dê um nome");
  await page.fill('#ts-criar [name="nome"]', "  Família  ");
  await page.click('#ts-criar button[type="submit"]');
  await expect(page.locator("#tsheet-t")).toHaveText("Convidar para Família");

  const link = await page.inputValue("#ts-link");
  expect(link).toMatch(/\/galeria\/#turma=[A-Za-z0-9]{20}$/);
  const cod = link.split("=").pop();
  const conv = await banco(page, "convites/" + cod);
  expect(conv).toMatchObject({ nome: "Família", dono: "u1" });
  const tid = conv.turma;
  expect(await banco(page, "turmas/" + tid)).toMatchObject({ nome: "Família", dono: "u1", convite: cod });
  expect(await banco(page, `turmas/${tid}/membros/u1`)).toMatchObject({ nome: "Pedro", convite: cod });
  expect((await banco(page, "users/u1")).turmas).toEqual([tid]);

  // copiar o link
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.click('[data-ts="copiar"]');
  await expect(page.locator(".toast")).toContainText("Link copiado");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await page.click("#tsheet [data-close]");
  await expect(box.locator(".vd-op")).toHaveCount(3);
  await expect(box).toContainText("0 de 1 votou");

  // a amiga abre o link
  const amiga = await context.newPage();
  await pessoa(amiga, "u7", "Marina Souza");
  await amiga.goto(link);
  // já com conta: entra direto, com o primeiro nome, e cai na aba Turma
  await expect(amiga.locator(".toast")).toContainText("Bem-vindo à turma Família");
  await expect(amiga.locator("#tjoin")).toBeHidden();
  expect(await amiga.evaluate(() => location.hash)).toBe("#turma");               // o código sai do endereço
  await expect(amiga.locator("#turma-title")).toHaveText("Família");
  await expect(amiga.locator("#turma-hoje .vd")).toBeVisible();
  expect(await banco(amiga, `turmas/${tid}/membros/u7`)).toMatchObject({ nome: "Marina", convite: cod });
  expect((await banco(amiga, "users/u7")).turmas).toEqual([tid]);

  // o dono vê a turma crescer na hora
  await expect(box).toContainText("0 de 2 votaram");
});

test("convite que não vale e convite aberto antes de entrar na conta", async ({ page }) => {
  await pessoa(page, null, null, { ...turma(), "users/u1": { turmas: ["t1"] } });
  await page.goto("./#turma=CodigoQueNaoExiste01");
  const sheet = page.locator("#tjoin");
  await expect(page.locator("#auth")).toBeVisible();                           // sem conta: vai direto para o login
  await expect(page.locator("#auth")).toContainText("Você recebeu um convite");
  await page.evaluate(() => localStorage.setItem("fake-db:leads/u1", '{"marketingAsked":true}'));
  await page.click('#auth [data-provider="google"]');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("Este convite não vale mais");
  await sheet.locator("[data-close]").last().click();
  await expect(sheet).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem("gb-convite"))).toBeNull();

  // o link certo, aberto com o app já na tela: u1 já é o dono, então só avisa
  await page.evaluate(() => { location.hash = "#turma=CodigoDeConvite00001"; });
  await expect(page.locator(".toast")).toContainText("Você já está na turma Família");
  await expect(sheet).toBeHidden();
});

test("frases prontas para todos; texto livre só para quem declarou 18 anos ou mais, e sem links", async ({ page, context }) => {
  const docs = { ...turma(), "users/u1": { turmas: ["t1"] }, "users/u7": { turmas: ["t1"] } };
  const amiga = await context.newPage();
  await pessoa(amiga, "u7", "Marina", docs);
  await amiga.goto("./#turma");
  await amiga.locator('#turma-hoje [data-tp="conversa"]').click();
  await expect(amiga.locator("#conversa")).toBeVisible();
  await expect(amiga.locator("#cv-row")).toBeVisible();                        // a caixa de texto aparece mesmo sem idade declarada
  await expect(amiga.locator("#cv-note")).toContainText("Na primeira mensagem, confirmamos");
  await amiga.click("#cv-fr");
  await expect(amiga.locator("#cv-frases .cv-fr")).toHaveCount(15);
  await amiga.locator('[data-frase="que-cara"]').click();
  await expect(amiga.locator(".cm")).toHaveCount(1);
  await expect(amiga.locator(".cm-t")).toHaveText("Que cara é essa? 😂");
  const [m1] = Object.values(await colecao(amiga, "turmas/t1/msgs"));
  expect(m1).toMatchObject({ autor: "u7", frase: "que-cara", obra: await hoje(amiga) });
  expect(m1.texto).toBeUndefined();

  // escreve sem ter declarado: a idade é perguntada; com menos de 18, a mensagem não sai
  await amiga.fill("#cv-in", "oi gente");
  await amiga.press("#cv-in", "Enter");
  await expect(amiga.locator("#tidade")).toBeVisible();
  await amiga.click('#ti-form button[type="submit"]');
  await expect(amiga.locator("#ti-err")).toContainText("Escolha o mês e o ano");
  const ano = new Date().getFullYear();
  await amiga.selectOption("#ti-mes", "1");
  await amiga.selectOption("#ti-ano", String(ano - 15));
  await amiga.click('#ti-form button[type="submit"]');
  await expect(amiga.locator("#tidade")).toBeHidden();
  await expect(amiga.locator("#cv-note")).toContainText("só para quem tem 18 anos ou mais");
  await expect(amiga.locator("#cv-row")).toBeHidden();
  await expect(amiga.locator("#cv-frases")).toBeVisible();
  await expect(amiga.locator(".cm")).toHaveCount(1);
  expect((await banco(amiga, "users/u7")).maior).toBe(false);
  // quem errou a idade pode corrigir
  await amiga.locator('#cv-note [data-cv="idade"]').click();
  await expect(amiga.locator("#tidade")).toBeVisible();
  await amiga.locator("#tidade [data-close]").click();
  await expect(amiga.locator("#tidade")).toBeHidden();

  // o dono escreve, confirma 18+ e a mensagem sai sozinha
  await pessoa(page, "u1", "Pedro");
  await page.goto("./#turma");
  await page.locator('#turma-hoje [data-tp="conversa"]').click();
  await expect(page.locator(".cm")).toHaveCount(1);
  await expect(page.locator(".cm-n")).toHaveText("Marina");
  await page.fill("#cv-in", "  Repara no sorriso dela  ");
  await page.press("#cv-in", "Enter");
  await expect(page.locator("#tidade")).toBeVisible();
  await page.selectOption("#ti-mes", "12");
  await page.selectOption("#ti-ano", "1990");
  await page.click('#ti-form button[type="submit"]');
  await expect(page.locator(".cm.mine .cm-t")).toHaveText("Repara no sorriso dela");
  await expect(page.locator("#cv-in")).toHaveValue("");
  await expect(page.locator("#cv-row")).toBeVisible();
  await expect(page.locator("#cv-frases")).toBeHidden();
  expect((await banco(page, "users/u1")).maior).toBe(true);

  await page.fill("#cv-in", "olha www.exemplo.com");
  await page.press("#cv-in", "Enter");
  await expect(page.locator(".toast")).toContainText("Links não são permitidos");
  await expect(page.locator(".cm")).toHaveCount(2);

  await page.click("#cv-fr");                                                // frases também para quem escreve
  await expect(page.locator("#cv-frases")).toBeVisible();
  await page.locator('[data-frase="concordo"]').click();
  await expect(page.locator(".cm.mine")).toHaveCount(2);
  await expect(page.locator("#cv-frases")).toBeHidden();

  // a amiga recebe na hora
  await expect(amiga.locator(".cm")).toHaveCount(3);
  await expect(amiga.locator(".cm").nth(1).locator(".cm-n")).toHaveText("Pedro");
});

test("veredito: votar, trocar e tirar o voto; a turma vê o placar", async ({ page, context }) => {
  const docs = { ...turma(), "users/u1": { turmas: ["t1"] }, "users/u7": { turmas: ["t1"] } };
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#turma");
  const id = await hoje(page), vd = page.locator("#turma-hoje .vd");
  await expect(vd).toContainText("0 de 2 votaram");
  await vd.locator('[data-vd="prima"]').click();
  await expect(vd.locator('[data-vd="prima"]')).toHaveAttribute("aria-pressed", "true");
  await expect(vd).toContainText("1 de 2 votaram");
  expect((await banco(page, `turmas/t1/vereditos/${id}`)).votos).toEqual({ u1: "prima" });

  const amiga = await context.newPage();
  await pessoa(amiga, "u7", "Marina");
  await amiga.goto("./#turma");
  const vd2 = amiga.locator("#turma-hoje .vd");
  await expect(vd2.locator('[data-vd="prima"] .vd-c')).toContainText("1");
  await vd2.locator('[data-vd="sobrinho"]').click();
  await expect(vd).toContainText("2 de 2 votaram");                           // o dono vê o voto dela

  await vd.locator('[data-vd="naoentendi"]').click();
  await expect(vd.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(vd.locator('[data-vd="naoentendi"]')).toHaveAttribute("aria-pressed", "true");
  await vd.locator('[data-vd="naoentendi"]').click();                         // tocar de novo tira o voto
  await expect(vd.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(vd).toContainText("1 de 2 votaram");
  expect((await banco(page, `turmas/t1/vereditos/${id}`)).votos).toEqual({ u7: "sobrinho" });
});

test("comentar em cima da obra, pelo toque e pelo teclado", async ({ page }) => {
  const docs = { ...turma(), "users/u1": { turmas: ["t1"] } };
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#turma");
  const id = await obraLivre(page);
  await abrirObra(page, id);
  const painel = page.locator("#v-turma");
  await expect(painel).toBeVisible();
  await expect(painel).toContainText("Ninguém comentou ainda");
  await painel.locator('[data-tp="pins"]').click();

  const pins = page.locator("#pins");
  await expect(pins).toBeVisible();
  await expect(page.locator("#pn-img")).toHaveAttribute("src", new RegExp(`img/obras/${id}-1200\\.webp\\?v=`));
  await expect(page.locator("#pn-foot")).toContainText("Toque em qualquer ponto da pintura para comentar ali. Só a sua turma vê.");
  const art = page.locator("#pn-alvo"), b = await art.boundingBox();
  // a área de toque tem a proporção da pintura (os pinos caem no ponto certo)
  const prop = await page.evaluate(id => OWN_IMG[id].w / OWN_IMG[id].h, id);
  expect(b.width / b.height).toBeCloseTo(prop, 1);
  await expect.poll(() => page.locator("#pn-img").evaluate(i => i.complete && i.naturalWidth)).toBeTruthy();
  const img = await page.locator("#pn-img").evaluate(i => ({ w: i.naturalWidth, h: i.naturalHeight }));
  expect(img.w / img.h).toBeCloseTo(prop, 1);
  await page.mouse.click(b.x + b.width * .25, b.y + b.height * .4);
  await expect(page.locator(".pn-pin.novo")).toHaveCount(1);
  await expect(page.locator("#pn-foot")).toContainText("Comentar neste ponto");
  await page.locator('[data-pn-frase="nariz"]').click();
  await expect(page.locator(".toast")).toContainText("Comentário deixado na obra");
  await expect(page.locator(".pn-pin:not(.novo)")).toHaveCount(1);
  await expect(page.locator("#pn-n")).toHaveText("1");
  const [m] = Object.values(await colecao(page, "turmas/t1/msgs"));
  expect(m).toMatchObject({ autor: "u1", obra: id, frase: "nariz" });
  expect(m.x).toBeCloseTo(.25, 1);
  expect(m.y).toBeCloseTo(.4, 1);

  // tocar no pino mostra o balão
  await page.locator(".pn-pin").click();
  await expect(page.locator("#pn-bal")).toBeVisible();
  await expect(page.locator("#pn-bal")).toContainText("Repara no nariz");

  // só a obra
  await page.click('[data-pn="obra"]');
  await expect(page.locator('[data-pn="obra"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#pn-pins")).toBeHidden();
  await page.click('[data-pn="coment"]');
  await expect(page.locator(".pn-pin")).toHaveCount(1);

  // teclado: Enter marca o centro, as setas movem o ponto
  await art.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".pn-pin.novo")).toHaveCount(1);
  await art.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.locator('[data-pn-frase="detalhe"]').click();
  await expect(page.locator(".pn-pin")).toHaveCount(2);
  const m2 = Object.values(await colecao(page, "turmas/t1/msgs")).find(x => x.frase === "detalhe");
  expect(m2.x).toBeCloseTo(.54, 2);
  expect(m2.y).toBeCloseTo(.54, 2);

  // Esc fecha os comentários e a obra continua aberta, com a contagem
  await page.keyboard.press("Escape");
  await expect(pins).toBeHidden();
  await expect(page.locator("#viewer")).toBeVisible();
  await expect(painel.locator('[data-tp="pins"]')).toContainText("(2)");
  await expect(painel.locator(".tm-list li")).toHaveCount(2);
});

test("reagir, responder, denunciar, bloquear e apagar", async ({ page }) => {
  const docs = {
    ...turma({ msgs: { a1: { autor: "u7", frase: "que-cara" }, a2: { autor: "u7", texto: "Sério, que olhar" }, a3: { autor: "u1", frase: "kkk" } } }),
    "users/u1": { turmas: ["t1"], maior: true },
  };
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#turma");
  await page.evaluate(() => GBConversa.conversa("t1"));
  await expect(page.locator(".cm")).toHaveCount(3);
  const a1 = page.locator('.cm[data-mid="a1"]');

  // reagir pelo menu da mensagem e depois tirar pelo próprio chip
  await a1.locator("[data-cv-mais]").click();
  const menu = page.locator("#tmsg");
  await expect(menu).toBeVisible();
  await expect(page.locator("#tmsg-t")).toHaveText("Mensagem de Marina");
  await menu.locator('[data-tm-reac="riso"]').click();
  await expect(menu).toBeHidden();
  await expect(a1.locator(".cm-rc")).toHaveText("😂 1");
  expect((await banco(page, "turmas/t1/msgs/a1")).reac).toEqual({ u1: "riso" });
  await a1.locator(".cm-rc").click();
  await expect(a1.locator(".cm-rc")).toHaveCount(0);

  // responder
  await a1.locator("[data-cv-mais]").click();
  await menu.locator('[data-tm="responder"]').click();
  await expect(page.locator("#cv-ctx")).toContainText("Respondendo a Marina");
  await page.fill("#cv-in", "Parece que viu um fantasma");
  await page.press("#cv-in", "Enter");
  await expect(page.locator(".cm")).toHaveCount(4);
  await expect(page.locator(".cm").last().locator(".cm-q")).toContainText("Marina: Que cara é essa?");
  const nova = Object.values(await colecao(page, "turmas/t1/msgs")).find(x => x.texto === "Parece que viu um fantasma");
  expect(nova.resp).toBe("a1");

  // denunciar: vai para a moderação, a mensagem continua
  await page.locator('.cm[data-mid="a2"] [data-cv-mais]').click();
  await menu.locator('[data-tm="denunciar"]').click();
  await expect(menu).toContainText("Por que você quer denunciar");
  await menu.locator('[data-tm-mot="assedio"]').click();
  await expect(page.locator(".toast")).toContainText("Denúncia enviada");
  const [den] = Object.values(await colecao(page, "denuncias"));
  expect(den).toMatchObject({ turma: "t1", msg: "a2", autor: "u7", texto: "Sério, que olhar", motivo: "assedio", por: "u1" });

  // bloquear esconde a pessoa só neste aparelho; desbloquear pela lista de membros
  await page.locator('.cm[data-mid="a2"] [data-cv-mais]').click();
  await menu.locator('[data-tm="bloquear"]').click();
  await expect(page.locator(".toast")).toContainText("Você não vai mais ver as mensagens de Marina");
  await expect(page.locator('.cm[data-mid="a1"], .cm[data-mid="a2"]')).toHaveCount(0);
  await expect(page.locator(".cm")).toHaveCount(2);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("gb-bloqueados")))).toEqual({ u7: 1 });
  expect(await banco(page, "turmas/t1/msgs/a2")).not.toBeNull();
  await page.evaluate(() => GBTurmas.bloquear("u7", false));
  await expect(page.locator(".cm")).toHaveCount(4);

  // apagar a própria mensagem
  await page.locator('.cm[data-mid="a3"] [data-cv-mais]').click();
  await expect(page.locator("#tmsg-t")).toHaveText("Sua mensagem");
  await expect(menu.locator('[data-tm="denunciar"]')).toHaveCount(0);
  await menu.locator('[data-tm="apagar"]').click();
  await expect(page.locator('.cm[data-mid="a3"]')).toHaveCount(0);
  expect(await banco(page, "turmas/t1/msgs/a3")).toBeNull();
});

test("dono tira alguém e apaga a turma; quem é tirado perde o acesso na hora", async ({ page, context }) => {
  const docs = {
    ...turma({ membros: { u1: "Pedro", u7: "Marina", u8: "Rafa" }, msgs: { a1: { autor: "u7", frase: "kkk" } } }),
    "users/u1": { turmas: ["t1"] }, "users/u7": { turmas: ["t1"] }, "users/u8": { turmas: ["t1"] },
    "turmas/t1/vereditos/x": { votos: { u7: "prima" } },
  };
  page.on("dialog", d => d.accept());
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#turma");
  const amiga = await context.newPage();
  await pessoa(amiga, "u7", "Marina");
  await amiga.goto("./#turma");
  await expect(amiga.locator("#turma-hoje .vd")).toBeVisible();

  await page.click("#profile-btn");
  await page.click('[data-pm="turmas"]');
  const sheet = page.locator("#tsheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".ts-lista li")).toHaveCount(1);
  await expect(sheet).toContainText("3 pessoas");
  await sheet.locator('[data-ts-ger="t1"]').click();
  await expect(sheet.locator(".ts-membros li")).toHaveCount(3);
  await expect(sheet.locator(".ts-membros li").first()).toContainText("Pedro (você)");
  const caixa = await sheet.locator(".ts-membros .pav").first().boundingBox();     // foto redonda, não oval
  expect(Math.abs(caixa.width - caixa.height)).toBeLessThan(1);
  await sheet.locator('[data-ts-tirar="u7"]').click();
  await expect(sheet.locator(".ts-membros li")).toHaveCount(2);
  expect(await banco(page, "turmas/t1/membros/u7")).toBeNull();

  // Marina vê a turma sumir
  await expect(amiga.locator("#turma-hoje")).toContainText("Você ainda não está em nenhuma turma");
  await expect.poll(async () => (await banco(amiga, "users/u7")).turmas).toEqual([]);

  // trocar o link: o antigo deixa de valer
  await sheet.locator('[data-ts="novo-link"]').click();
  await expect(page.locator(".toast")).toContainText("Link novo criado");
  expect(await banco(page, "convites/CodigoDeConvite00001")).toBeNull();
  const cod = (await banco(page, "turmas/t1")).convite;
  expect(cod).not.toBe("CodigoDeConvite00001");
  expect(await banco(page, "convites/" + cod)).toMatchObject({ turma: "t1" });

  // apagar a turma leva mensagens, votos, membros e convite
  await sheet.locator('[data-ts="lista"]').click();
  await sheet.locator('[data-ts-ger="t1"]').click();
  await sheet.locator('[data-ts="apagar"]').click();
  await expect(page.locator(".toast")).toContainText("Turma apagada");
  expect(await colecao(page, "turmas")).toEqual({});
  expect(await colecao(page, "turmas/t1/msgs")).toEqual({});
  expect(await colecao(page, "turmas/t1/vereditos")).toEqual({});
  expect(await colecao(page, "turmas/t1/membros")).toEqual({});
  expect(await colecao(page, "convites")).toEqual({});
  await expect(sheet.locator("#tsheet-t")).toHaveText("Criar uma turma");
});

test("turma cheia: quem passa de 30 pessoas não entra", async ({ page }) => {
  const membros = { u1: "Pedro" };
  for (let i = 0; i < 29; i++) membros["x" + i] = "Pessoa " + i;
  await pessoa(page, "u9", "Bia", turma({ membros }));
  await page.goto("./#turma=CodigoDeConvite00001");
  await expect(page.locator("#tjoin")).toContainText("Esta turma já está cheia");
  expect(await banco(page, "turmas/t1/membros/u9")).toBeNull();
  expect(await banco(page, "users/u9")).toBeNull();
});

test("sair da turma", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await pessoa(page, "u7", "Marina", { ...turma(), "users/u7": { turmas: ["t1"] } });
  await page.goto("./#turma");
  await page.evaluate(() => GBConversa.conversa("t1"));
  await page.click('[data-cv="turmas"]');
  const sheet = page.locator("#tsheet");
  await expect(sheet.locator('[data-ts="apagar"]')).toHaveCount(0);           // só o dono apaga
  await expect(sheet.locator("[data-ts-tirar]")).toHaveCount(0);
  await sheet.locator('[data-ts="sair"]').click();
  await expect(page.locator(".toast")).toContainText("Você saiu da turma");
  await expect(page.locator("#conversa")).toBeHidden();
  expect(await banco(page, "turmas/t1/membros/u7")).toBeNull();
  expect((await banco(page, "users/u7")).turmas).toEqual([]);
});

test("excluir a conta apaga as turmas que a pessoa criou e a participação nas outras", async ({ page }) => {
  const docs = {
    ...turma({ tid: "minha", cod: "CodigoDaMinhaTurma01", msgs: { m1: { autor: "u7", frase: "kkk" } } }),
    ...turma({ tid: "dela", dono: "u7", nome: "Amigas", cod: "CodigoDaTurmaDela001", msgs: { d1: { autor: "u1", frase: "kkk" }, d2: { autor: "u7", frase: "eu-hoje" } } }),
    "turmas/dela/vereditos/x": { votos: { u1: "prima", u7: "sobrinho" } },
    "users/u1": { turmas: ["minha", "dela"] },
  };
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#turma");
  await expect(page.locator("#turma-hoje .tp-sw select option")).toHaveCount(2);
  await page.click("#profile-btn");
  await page.click('[data-pm="settings"]');
  await page.click("#acc-delete");
  await page.click("#del-yes");
  await expect(page.locator(".toast")).toContainText("Sua conta foi excluída");
  expect(await banco(page, "turmas/minha")).toBeNull();
  expect(await colecao(page, "turmas/minha/msgs")).toEqual({});
  expect(await banco(page, "convites/CodigoDaMinhaTurma01")).toBeNull();
  expect(Object.keys(await colecao(page, "turmas/dela/msgs"))).toEqual(["d2"]);
  expect(await banco(page, "turmas/dela/vereditos/x")).toEqual({ votos: { u7: "sobrinho" } });
  expect(Object.keys(await colecao(page, "turmas/dela/membros"))).toEqual(["u7"]);
  expect(await banco(page, "turmas/dela")).not.toBeNull();
  await expect(page.locator("#turma-hoje")).toContainText("Para criar, você entra na sua conta");
});

test("aviso de mensagem nova na aba Turma", async ({ page, context }) => {
  const docs = { ...turma({ msgs: { a1: { autor: "u7", frase: "kkk" } } }), "users/u1": { turmas: ["t1"] }, "users/u7": { turmas: ["t1"] } };
  await pessoa(page, "u1", "Pedro", docs);
  await page.goto("./#hoje");
  const aba = page.locator('.tabbar a[href="#turma"]'), ponto = aba.locator(".tab-dot");
  await expect(ponto).toBeVisible();                                        // mensagem que a pessoa ainda não viu
  await expect(aba).toHaveAccessibleName(/mensagens novas/);
  await aba.click();
  await expect(ponto).toBeHidden();
  await page.click('.tabbar a[href="#hoje"]');
  await expect(ponto).toBeHidden();

  // a própria mensagem não acende o aviso
  await page.evaluate(() => GBTurmas.enviar("t1", { frase: "kkk" }));
  await expect.poll(async () => Object.keys(await colecao(page, "turmas/t1/msgs")).length).toBe(2);
  await page.waitForTimeout(200);
  await expect(ponto).toBeHidden();

  // a amiga manda uma mensagem: o aviso volta, e continua depois de recarregar
  const amiga = await context.newPage();
  await pessoa(amiga, "u7", "Marina", docs);
  await amiga.goto("./#hoje");
  await expect.poll(() => amiga.evaluate(() => GBTurmas.state().turmas.length)).toBe(1);
  await amiga.evaluate(() => GBTurmas.enviar("t1", { frase: "que-cara" }));
  await expect(ponto).toBeVisible();
  await page.reload();
  await expect(ponto).toBeVisible();
  await aba.click();
  await expect(ponto).toBeHidden();
  await page.reload();
  await expect(page.locator("#turma-hoje .vd")).toBeVisible();
  await page.click('.tabbar a[href="#hoje"]');
  await page.waitForTimeout(200);
  await expect(ponto).toBeHidden();
});

test("link de convite sem conta: entra na conta e já cai dentro da turma", async ({ page }) => {
  await pessoa(page, null, null, turma({ dono: "u7", membros: { u7: "Marina" }, nome: "História da Arte 2B" }));
  await page.goto("./#turma=CodigoDeConvite00001");
  const auth = page.locator("#auth");
  await expect(auth).toBeVisible();
  await expect(auth).toContainText("já cai dentro da turma");
  await expect(page.locator("#welcome")).toBeHidden();
  await page.evaluate(() => localStorage.setItem("fake-db:leads/u1", '{"marketingAsked":true}'));
  await page.click('#auth [data-provider="google"]');
  await expect(page.locator(".toast")).toContainText("Bem-vindo à turma História da Arte 2B");
  await expect.poll(() => tela(page)).toBe("turma");
  await expect(page.locator("#turma-title")).toHaveText("História da Arte 2B");
  await expect(page.locator("#turma-hoje .vd")).toContainText("0 de 2 votaram");
  expect(await banco(page, "turmas/t1/membros/u1")).toMatchObject({ nome: "Pedro", convite: "CodigoDeConvite00001" });
  expect(await page.evaluate(() => sessionStorage.getItem("gb-convite"))).toBeNull();
  // o login normal volta a ter o texto de sempre
  await page.evaluate(() => GBAuth.open());
  await expect(auth).not.toContainText("convite");
});

test("visitante toca em Criar turma, entra na conta e segue para a criação", async ({ page }) => {
  await visitante(page);
  await page.goto("./#turma");
  await page.locator('#turma-hoje [data-tt="entrar"]').click();
  await expect(page.locator("#auth")).toContainText("criar a turma");
  await page.evaluate(() => localStorage.setItem("fake-db:leads/u1", '{"marketingAsked":true}'));
  await page.click('#auth [data-provider="google"]');
  await expect(page.locator("#tsheet")).toBeVisible();
  await expect(page.locator("#tsheet-t")).toHaveText("Criar uma turma");
});

test("turma para aula: épocas escolhidas, só frases prontas e configurações que mudam na hora", async ({ page, context }) => {
  page.on("dialog", d => d.accept());
  await pessoa(page, "u1", "Pedro Teste", { "users/u1": { maior: true }, "users/u7": { maior: true } });
  await page.goto("./#turma");
  await page.locator('#turma-hoje [data-tt="criar"]').click();
  const sheet = page.locator("#tsheet");
  await expect(sheet.locator("#ts-eps")).toBeHidden();
  await page.fill('#ts-criar [name="nome"]', "Arte 2B");
  await sheet.getByText("Épocas que eu escolher").click();
  await expect(sheet.locator("#ts-eps")).toBeVisible();
  await page.click('#ts-criar button[type="submit"]');
  await expect(page.locator("#ts-err")).toContainText("Escolha pelo menos uma época");
  await sheet.locator('[name="ep"][value="renascimento"]').check();
  await sheet.locator('[name="ep"][value="barroco"]').check();
  await sheet.getByText("Só frases prontas").click();
  await page.click('#ts-criar button[type="submit"]');
  await expect(page.locator("#tsheet-t")).toHaveText("Convidar para Arte 2B");
  await expect(sheet.locator(".ts-resumo")).toContainText("Épocas: Renascimento e Barroco · só frases prontas");
  const link = await page.inputValue("#ts-link"), cod = link.split("=").pop();
  const tid = (await banco(page, "convites/" + cod)).turma;
  expect(await banco(page, "turmas/" + tid)).toMatchObject({ nome: "Arte 2B", tema: "epocas", epocas: ["renascimento", "barroco"], livre: false });
  await page.click("#tsheet [data-close]");

  // a obra da turma é das épocas escolhidas, e a mesma para todo mundo
  const obra = await page.evaluate(() => { const t = GBTurmas.atual(), w = GBTurmas.obraDoDia(t); return { id: w.id, p: w.p }; });
  expect(["renascimento", "barroco"]).toContain(obra.p);
  await expect(page.locator("#turma-pitch")).toHaveText("Épocas: Renascimento e Barroco · só frases prontas");
  await expect(page.locator("#turma-hoje .tp-obra .label")).toContainText(obra.p === "barroco" ? "Barroco" : "Renascimento");
  expect(await page.evaluate(() => GALERIA.W[GBTurmas.obraDoDia(GBTurmas.atual()).id].t)).toBe(await page.locator("#turma-hoje .tp-obra b").textContent());

  // só frases prontas: nem quem tem 18 anos escreve texto livre
  await page.locator('#turma-hoje [data-tp="conversa"]').click();
  await expect(page.locator("#cv-row")).toBeHidden();
  await expect(page.locator("#cv-note")).toContainText("só frases prontas");
  await expect(page.locator('#cv-note [data-cv="config"]')).toHaveText("Liberar mensagens livres");   // quem criou acha o atalho
  await page.locator('[data-frase="kkk"]').click();
  await expect(page.locator(".cm")).toHaveCount(1);
  const [m] = Object.values(await colecao(page, `turmas/${tid}/msgs`));
  expect(m).toMatchObject({ frase: "kkk", obra: obra.id });
  expect(await page.evaluate(id => GBTurmas.enviar(id, { texto: "oi" }), tid)).toEqual({ ok: false, code: "livre" });
  await page.click('#conversa [data-cv="fechar"]');
  await expect(page.locator("#conversa")).toBeHidden();

  // a aluna entra pelo link
  const aluna = await context.newPage();
  await pessoa(aluna, "u7", "Marina");
  await aluna.goto(link);
  await expect(aluna.locator("#turma-pitch")).toHaveText("Épocas: Renascimento e Barroco · só frases prontas");
  expect(await aluna.evaluate(() => GBTurmas.obraDoDia(GBTurmas.atual()).id)).toBe(obra.id);

  // o professor muda as configurações e a aluna vê na hora
  await page.goto("./#turma");
  await page.locator('#turma-hoje [data-tp="gerenciar"]').click();
  await sheet.locator('[data-ts="config"]').click();
  await expect(page.locator("#tsheet-t")).toHaveText("Configurações da turma");
  await expect(sheet.locator('[name="ep"][value="barroco"]')).toBeChecked();
  await sheet.locator('[name="ep"][value="barroco"]').uncheck();
  await sheet.getByText("Frases prontas e texto livre").click();
  await page.fill('#ts-config [name="nome"]', "Arte 2B · Renascimento");
  await page.click('#ts-config button[type="submit"]');
  await expect(page.locator(".toast")).toContainText("Configurações salvas");
  expect(await banco(page, "turmas/" + tid)).toMatchObject({ nome: "Arte 2B · Renascimento", epocas: ["renascimento"], livre: true });
  expect(await banco(page, "convites/" + cod)).toMatchObject({ nome: "Arte 2B · Renascimento" });
  await expect(aluna.locator("#turma-pitch")).toHaveText("Épocas: Renascimento");
  await expect(aluna.locator("#turma-title")).toHaveText("Arte 2B · Renascimento");
});
