import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { caixa } from "./avatares.mjs";
import { RAIZ, carregarAcervo, lerIndice } from "./imagens.mjs";

test("recorte quadrado fica dentro da imagem", () => {
  assert.deepEqual(caixa([0.5, 0.5, 0.5], 1000, 800), { left: 250, top: 150, width: 500, height: 500 });
  // perto da borda: encosta na borda em vez de sair
  assert.deepEqual(caixa([0.95, 0.02, 0.2], 1000, 800), { left: 800, top: 0, width: 200, height: 200 });
  // lado maior que a altura: limitado à altura
  assert.deepEqual(caixa([0.5, 0.5, 0.98], 1200, 600), { left: 300, top: 0, width: 600, height: 600 });
});

test("lista de fotos de perfil: ids únicos, obras com imagem própria e recortes válidos", () => {
  const spec = JSON.parse(fs.readFileSync(path.join(RAIZ, "tools/galeria/dados/avatares.json"), "utf8"));
  const { WORKS } = carregarAcervo();
  const imgs = lerIndice().obras;
  const ids = spec.avatares.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of spec.avatares) {
    assert.match(a.id, /^[a-z0-9-]{1,40}$/, a.id);
    assert.ok(spec.grupos[a.grupo], `${a.id}: grupo`);
    const w = WORKS.find(x => x.id === a.obra);
    assert.ok(w && !w.rights, `${a.id}: obra ${a.obra} no acervo e sem direito autoral`);
    assert.ok(imgs[a.obra], `${a.id}: obra com imagem própria`);
    const [cx, cy, s] = a.recorte;
    for (const v of [cx, cy, s]) assert.ok(v > 0 && v <= 1, `${a.id}: recorte entre 0 e 1`);
  }
});
