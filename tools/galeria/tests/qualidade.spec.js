/* Qualidade: acessibilidade (axe), estabilidade do layout, telas largas, dados do acervo e arquivos do modo offline. */
const { test, expect, visitante, pessoa, turma } = require("./apoio");
const AXE = require.resolve("axe-core/axe.min.js");

async function auditar(page) {
  // espera as animações de entrada terminarem: texto no meio de um fade não é o que a pessoa lê
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== "running"));
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
    return r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(" ")).join(" | ")}`);
  });
}

test.describe("acessibilidade", () => {
  test.use({ comImagens: true });

  test("boas-vindas", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("#welcome")).toBeVisible();
    expect(await auditar(page)).toEqual([]);
  });

  for (const tela of ["hoje", "salas", "turma", "artistas", "acervo", "favoritas", "ajustes"]) {
    test(`tela ${tela}`, async ({ page }) => {
      await visitante(page);
      await page.goto("./#" + tela);
      await page.waitForLoadState("networkidle");
      expect(await auditar(page)).toEqual([]);
    });
  }

  for (const doc of ["privacidade.html", "termos.html", "excluir-conta.html"]) {
    test(doc, async ({ page }) => {
      await page.goto(doc);
      expect(await auditar(page)).toEqual([]);
    });
  }

  test("escolha da foto de perfil", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.click("#profile-btn");
    await page.click('[data-pm="avatar"]');
    await expect(page.locator("#avsheet")).toBeVisible();
    await page.locator('#avsheet [data-av="o-grito"]').click();
    await page.waitForLoadState("networkidle");
    expect(await auditar(page)).toEqual([]);
  });

  test("criar turma: configurações com as épocas abertas", async ({ page }) => {
    await pessoa(page, "u1", "Pedro");
    await page.goto("./#turma");
    await page.locator('#turma-hoje [data-tt="criar"]').click();
    await page.locator("#tsheet").getByText("Épocas que eu escolher").click();
    await page.locator('[name="ep"][value="barroco"]').check();
    expect(await auditar(page)).toEqual([]);
  });

  test("turma: aba, conversa, ações e comentários em cima da obra", async ({ page }) => {
    await pessoa(page, "u1", "Pedro", { ...turma({ msgs: { a1: { autor: "u7", texto: "Que olhar", obra: "mona-lisa" }, a2: { autor: "u1", frase: "kkk", reac: { u7: "riso" } } } }), "users/u1": { turmas: ["t1"], maior: true } });
    await page.goto("./#turma");
    await expect(page.locator("#turma-hoje .vd")).toBeVisible();
    await page.locator('#turma-hoje [data-vd="prima"]').click();
    expect(await auditar(page), "aba Turma").toEqual([]);
    await page.locator('#turma-hoje [data-tp="conversa"]').click();
    await expect(page.locator(".cm")).toHaveCount(2);
    expect(await auditar(page), "conversa").toEqual([]);
    await page.locator('.cm[data-mid="a1"] [data-cv-mais]').click();
    await expect(page.locator("#tmsg")).toBeVisible();
    expect(await auditar(page), "ações da mensagem").toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator("#tmsg")).toBeHidden();
    await expect(page.locator("#conversa")).toBeVisible();                     // Esc fecha só a folha
    await page.keyboard.press("Escape");
    await expect(page.locator("#conversa")).toBeHidden();
    const id = await page.evaluate(() => WORKS.find(w => OWN_IMG[w.id] && !w.rights && !SENSITIVE.has(w.id)).id);
    await page.evaluate(id => GALERIA.open(id), id);
    await page.locator('#v-turma [data-tp="pins"]').click();
    const b = await page.locator("#pn-alvo").boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 3);
    await page.locator('[data-pn-frase="cores"]').click();
    await page.locator(".pn-pin").click();
    await expect(page.locator("#pn-bal")).toBeVisible();
    expect(await auditar(page), "comentários na obra").toEqual([]);
  });

  test("janela de entrar", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.click("#profile-btn");
    await page.click('[data-pm="auth"]');
    await expect(page.locator("#auth")).toBeVisible();
    expect(await auditar(page)).toEqual([]);
  });
});

test.describe("com imagens", () => {
  test.use({ comImagens: true });

  test("layout não pula enquanto carrega (CLS abaixo de 0,1)", async ({ page }) => {
    await visitante(page);
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("./");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
  });
});

for (const largura of [360, 768, 1280]) {
  test(`sem rolagem lateral em ${largura}px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await visitante(page);
    for (const h of ["#hoje", "#salas", "#turma", "#artistas", "#acervo", "#ajustes"]) {
      await page.goto("./" + h);
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sobra, h).toBeLessThanOrEqual(0);
    }
  });
}

test("acervo: ids únicos, campos obrigatórios e listas coerentes", async ({ page }) => {
  await visitante(page);
  await page.goto("./");
  const problemas = await page.evaluate(() => {
    const p = [], ids = new Set();
    const periodos = new Set(PERIODS.map(x => x.id));
    for (const o of WORKS) {
      if (ids.has(o.id)) p.push("id repetido: " + o.id);
      ids.add(o.id);
      for (const k of ["t", "a", "y", "p", "mus", "city"]) if (!o[k]) p.push(`${o.id} sem ${k}`);
      if (!ARTISTS[o.a]) p.push(`${o.id}: artista desconhecido ${o.a}`);
      if (!periodos.has(o.p)) p.push(`${o.id}: período desconhecido ${o.p}`);
      if (!o.wiki && !o.cq && !o.rights) p.push(`${o.id} sem fonte de imagem (wiki ou cq)`);
    }
    for (const id of SENSITIVE) if (!ids.has(id)) p.push("SENSITIVE aponta para obra que não existe: " + id);
    return p;
  });
  expect(problemas).toEqual([]);
});

test("todos os arquivos do modo offline existem", async ({ page, request }) => {
  const sw = await (await request.get("sw.js")).text();
  const lista = JSON.parse(sw.match(/const SHELL=(\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const faltando = [];
  for (const f of lista) { const r = await request.get(f); if (!r.ok()) faltando.push(f); }
  expect(faltando).toEqual([]);
});

test("manifesto do app instalável", async ({ request }) => {
  const m = await (await request.get("manifest.webmanifest")).json();
  expect(m).toMatchObject({ name: expect.any(String), short_name: expect.any(String), start_url: expect.any(String), display: "standalone" });
  expect(m.icons.map(i => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const i of m.icons) expect((await request.get(i.src)).ok(), i.src).toBe(true);
});

test.describe("cabeçalhos de segurança do Firebase Hosting", () => {
  // aplica a política de segurança (CSP) do firebase.json em cada resposta do servidor local
  const cfg = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../../../firebase.json"), "utf8"));
  const csp = cfg.hosting.headers[0].headers.find(h => h.key === "Content-Security-Policy").value
    .replace(/;\s*upgrade-insecure-requests/, "");   // o servidor local é http
  test.use({ comImagens: true, serviceWorkers: "allow" });

  test("a política de segurança não bloqueia nada do app", async ({ page, context }) => {
    await context.route("http://127.0.0.1:*/**", async r => {
      const res = await r.fetch();
      const h = { ...res.headers() };
      if ((h["content-type"] || "").includes("text/html")) h["content-security-policy"] = csp;
      r.fulfill({ response: res, headers: h });
    });
    await page.addInitScript(() => { window.__csp = []; addEventListener("securitypolicyviolation", e => __csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
    await page.goto("./");
    await page.click('#welcome [data-provider="google"]');
    await expect(page.locator("#welcome")).toBeHidden();
    await page.click('.tabbar a[href="#acervo"]');
    await expect(page.locator("#grid img.on").first()).toBeVisible();
    await page.goto("o/mona-lisa.html");
    await expect(page.locator("#viewer")).toBeVisible();
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    // e a política está mesmo ativa: um endereço fora da lista é bloqueado
    await page.evaluate(() => fetch("https://exemplo.invalid/x").catch(() => {}));
    await expect.poll(() => page.evaluate(() => window.__csp.join())).toContain("connect-src");
  });
});

/* Celular com "Site para computador" ligado no Chrome: a página vem com ~980px, mas a tela tem ~412px.
   O app nunca pode aparecer com o layout de computador num celular (js/celular.js). */
test.describe("celular com 'Site para computador' ligado", () => {
  test.use({ viewport: { width: 980, height: 2122 }, hasTouch: true, isMobile: false });

  test("volta ao layout de celular", async ({ page }) => {
    // a opção "screen" do Playwright não chega à página aqui: a tela física do celular é simulada à mão
    await page.addInitScript(() => {
      Object.defineProperty(screen, "width", { get: () => 412 });
      Object.defineProperty(screen, "height", { get: () => 892 });
    });
    await visitante(page);
    await page.goto("./");
    await page.waitForLoadState("networkidle");
    const html = page.locator("html");
    await expect(html).toHaveClass(/\bcelular\b/);
    const z = await page.evaluate(() => parseFloat(document.documentElement.style.zoom));
    expect(z).toBeCloseTo(980 / 412, 2);
    // obra e plaqueta empilhadas (uma coluna), como no celular
    const cols = await page.locator(".stage").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(cols).toBe(1);
    // nada passa da largura da tela
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});

test.describe("computador de verdade", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("não aplica o modo celular", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).not.toHaveClass(/\bcelular\b/);
  });
});

test.describe("aberto como app (Play Store)", () => {
  test("sem selecionar texto, sem menu do navegador e cada aba lembra a rolagem", async ({ page }) => {
    await visitante(page);
    await page.goto("./?origem=app");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveClass(/\bapp-instalado\b/);
    expect(await page.evaluate(() => getComputedStyle(document.body).userSelect)).toBe("none");
    // toque longo numa obra: o app cancela o menu do navegador
    const cancelado = await page.evaluate(() => { const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true }); document.querySelector(".placard").dispatchEvent(e); return e.defaultPrevented; });
    expect(cancelado).toBe(true);
    // rola o Hoje, vai para Acervo e volta: o Hoje continua onde estava
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.locator('.tabbar a[href="#acervo"]').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.locator('.tabbar a[href="#hoje"]').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
    // tocar de novo na aba atual volta ao topo
    await page.locator('.tabbar a[href="#hoje"]').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });

  test("no navegador comum, texto continua selecionável", async ({ page }) => {
    await visitante(page);
    await page.goto("./");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).not.toHaveClass(/\bapp-instalado\b/);
  });
});

test.describe("diagnóstico do app Android nos Ajustes", () => {
  test("aberto por um app: mostra o pacote e o modo", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("gb-app-pacote", "phastgroup.galeriadebolso"));
    await visitante(page);
    await page.goto("./#ajustes");
    await page.waitForLoadState("networkidle");
    // aqui a página abre como navegador comum (sem tela cheia), então o diagnóstico mostra a barra
    await expect(page.locator("#app-info")).toHaveText(/phastgroup\.galeriadebolso · com a barra do navegador/);
  });
  test("no navegador comum não aparece", async ({ page }) => {
    await visitante(page);
    await page.goto("./#ajustes");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#app-info")).toBeHidden();
  });
});
