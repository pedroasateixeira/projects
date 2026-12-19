/* Dados dos widgets: a obra de cada data é a mesma do app, e o arquivo é pequeno e completo. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { gerar, carregar } from "./widget.mjs";

test("widget: mesma obra do app em cada data, com imagem e cor", () => {
  const A = carregar(), j = gerar({ hoje: new Date("2026-12-19T12:00:00Z"), dias: 30 });
  assert.equal(j.v, 1);
  assert.equal(j.gerado, "2026-12-19");
  const datas = Object.keys(j.dias);
  assert.equal(datas[0], "2026-12-17");
  assert.equal(datas.at(-1), "2027-01-18");
  for (const d of datas) {
    const o = j.dias[d], w = A.workForDay(A.diaDaData(d));
    assert.equal(o.id, w.id, d);
    assert.ok(o.t && o.a && o.y, d);
    assert.ok(o.f.length <= 170, d);
    assert.match(o.c, /^#[0-9a-f]{6}$/i);
    assert.equal(o.s, A.SENSITIVE.has(o.id) ? 1 : 0);
    if (o.i) assert.match(o.i, /^img\/obras\/[a-z0-9-]+-480\.webp$/);
  }
  assert.ok(JSON.stringify(gerar({ dias: 200 })).length < 120e3, "o widget baixa isto uma vez por dia");
});
