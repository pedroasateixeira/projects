import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { arquivoDaUrl, licenca, carregarAcervo, candidatos, areaRecorte, gerar, RAIZ } from "./imagens.mjs";

test("nome do arquivo do Commons a partir do endereço da imagem", () => {
  assert.equal(arquivoDaUrl("https://upload.wikimedia.org/wikipedia/commons/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci.jpg"), "File:Mona Lisa, by Leonardo da Vinci.jpg");
  assert.equal(arquivoDaUrl("https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa.jpg/1280px-Mona_Lisa.jpg"), "File:Mona Lisa.jpg");
  assert.equal(arquivoDaUrl("https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Obra.tif/lossy-page1-1280px-Obra.tif.jpg"), "File:Obra.tif");
  assert.equal(arquivoDaUrl("https://upload.wikimedia.org/wikipedia/en/a/a8/Nighthawks.jpg"), null);   // arquivo local da Wikipédia
  assert.equal(arquivoDaUrl(undefined), null);
});

test("licenças aceitas e recusadas", () => {
  const m = (lic, curta, extra = {}) => ({ License: { value: lic }, LicenseShortName: { value: curta }, ...extra });
  assert.equal(licenca(m("pd", "Public domain")).nome, "Domínio público");
  assert.equal(licenca(m("cc0", "CC0")).nome, "CC0");
  assert.equal(licenca(m("cc-by-sa-4.0", "CC BY-SA 4.0")).nome, "CC BY-SA 4.0");
  assert.equal(licenca(m("cc-by-4.0", "CC BY 4.0")).atribuicao, true);
  assert.equal(licenca(m("cc-by-nc-4.0", "CC BY-NC 4.0")).ok, false);
  assert.equal(licenca(m("", "Fair use")).ok, false);
  assert.equal(licenca(m("pd", "Public domain", { NonFree: { value: "true" } })).ok, false);
});

test("acervo carrega e obras protegidas ficam de fora", () => {
  const { WORKS } = carregarAcervo();
  assert.ok(WORKS.length > 100);
  assert.ok(WORKS.some(w => w.rights));
});

test("arquivo escolhido à mão (cf) é o único candidato, sem consultar a rede", async () => {
  assert.deepEqual(await candidatos({ cf: "Foo bar.jpg" }, ""), { lista: ["File:Foo bar.jpg"], notas: [] });
  assert.deepEqual(await candidatos({ cf: "File:Foo bar.jpg", wiki: "Foo" }, ""), { lista: ["File:Foo bar.jpg"], notas: [] });
});

test("recorte em frações vira área em pixels, sem passar da borda", () => {
  assert.deepEqual(areaRecorte([0.25, 0.1, 0.5, 0.8], 1000, 2000), { left: 250, top: 200, width: 500, height: 1600 });
  assert.deepEqual(areaRecorte([0.5, 0.5, 0.6, 0.6], 100, 100), { left: 50, top: 50, width: 50, height: 50 });
  assert.throws(() => areaRecorte([0, 0, 0, 1], 100, 100));
  assert.throws(() => areaRecorte([0, 0, 1.2, 1], 100, 100));
});

test("obras novas: cf, recorte, desde e fotografo bem formados", () => {
  const { WORKS } = carregarAcervo();
  for (const w of WORKS) {
    if (w.cf) assert.match(w.cf, /^(File:)?[^|#<>[\]{}]+\.(jpe?g|png|tiff?|webp)$/i, w.id);
    if (w.recorte) assert.doesNotThrow(() => areaRecorte(w.recorte, 1000, 1000), w.id);
    if (w.desde) assert.match(w.desde, /^\d{4}-\d{2}-\d{2}$/, w.id);
    if ("fotografo" in w) assert.ok(typeof w.fotografo === "string" && w.fotografo.trim(), w.id);
  }
});

test("gerar com recorte: WebP e prévia de link saem do pedaço escolhido", async () => {
  const id = "zz-teste-recorte", pasta = path.join(RAIZ, "galeria/img/obras");
  const arquivos = [`${id}-480.webp`, `${id}-1200.webp`, `og/${id}.jpg`].map(f => path.join(pasta, f));
  const foto = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#8a4b2a" } }).jpeg().toBuffer();
  try {
    const r = await gerar(foto, id, null, [0.1, 0.2, 0.5, 0.5]);
    assert.deepEqual(r.orig, { w: 200, h: 150 });
    assert.deepEqual([r.w, r.h], [200, 150]);                        // sem ampliar
    assert.equal((await sharp(arquivos[2]).metadata()).width, 1200);  // prévia de link pronta
  } finally { for (const f of arquivos) fs.rmSync(f, { force: true }); }
});
