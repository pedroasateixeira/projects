import test from "node:test";
import assert from "node:assert/strict";
import { arquivoDaUrl, licenca, carregarAcervo } from "./imagens.mjs";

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
