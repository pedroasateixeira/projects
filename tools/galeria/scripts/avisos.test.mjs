/* Avisos: textos com todas as obras, regras de quando avisar e pesos aprendidos. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const js = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../galeria/js");
const ctx = vm.createContext({});
vm.runInContext(["data.js", "daily.js", "avisos.js"].map(f => fs.readFileSync(path.join(js, f), "utf8")).join("\n;") + ";this.A=AVISOS;this.W=WORKS;", ctx);
const { A, W } = ctx;
let semente = 1; const rand = () => (semente = (semente * 16807) % 2147483647) / 2147483647;

test("toda mensagem fica bem escrita com qualquer obra", () => {
  const tipos = [...new Set(A.MODELOS.map(m => m.tipo))];
  for (const w of W) for (const tipo of tipos) for (const s of [0, 2, 6, 29]) for (const m of A.MODELOS.filter(x => x.tipo === tipo)) {
    const c = { w, s, k: 9, h: 8, epoca: w.p, quem: "Marina", turma: "Família", tid: "t1", menor: false,
      ev: { "t-msg": "msg", "t-resp": "resp", "t-pin": "pin", "t-reacao": "reacao", "t-voto": "voto", "t-entrou": "entrou" }[m.id], txt: s % 2 ? "Repara no sorriso dela" : "", emoji: s % 2 ? "😂" : "" };
    const r = A.escolher(tipo, c, { pesos: Object.fromEntries(A.MODELOS.map(x => [x.id, x.id === m.id ? 1e6 : 0.0001])), rand });
    assert.ok(r, tipo);
    for (const txt of [r.title, r.body]) {
      assert.ok(txt && !/undefined|null|NaN|\$\{/.test(txt), `${r.id}: ${txt}`);
      assert.ok(txt.length <= 180, `${r.id} longo: ${txt}`);
    }
    assert.match(r.url, /^\.\/\?av=[a-z-]+#/);
  }
});

test("menores não recebem mensagens de pressão nem resgate", () => {
  for (let i = 0; i < 300; i++) {
    const r = A.escolher("principal", { n: 20000 + i, s: 6, h: 10, menor: true }, { rand });
    assert.notEqual(A.MODELOS.find(m => m.id === r.id).cat, "sequencia");
  }
  assert.equal(A.escolher("resgate", { n: 20000, s: 9, menor: true }), null);
  assert.equal(A.plano({ hoje: 10, hora: 21, horaEscolhida: 8, ultimaVisita: 9, s: 9, menor: true, exata: true, enviados: ["principal"] }), null);
});

test("não repete a mensagem anterior", () => {
  for (let i = 0; i < 200; i++) {
    const a = A.escolher("principal", { n: 20100, s: 1 }, { rand });
    const b = A.escolher("principal", { n: 20100, s: 1 }, { rand, ultimo: a.id });
    assert.notEqual(a.id, b.id);
  }
});

test("quando avisar", () => {
  const base = { hoje: 100, horaEscolhida: 8, ultimaVisita: 99, s: 5, exata: true, enviados: [] };
  assert.equal(A.plano({ ...base, hora: 8 }), "principal");
  assert.equal(A.plano({ ...base, hora: 9 }), null);
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: 100 }), "principal", "já abriu hoje: recebe a obra do dia mesmo assim");
  assert.equal(A.plano({ ...base, hora: 21, enviados: ["principal"] }), "resgate");
  assert.equal(A.plano({ ...base, hora: 21, enviados: ["principal"], s: 1 }), null, "sem sequência para salvar");
  assert.equal(A.plano({ ...base, hora: 21, enviados: ["principal"], resgate: false }), null, "resgate desligado");
  assert.equal(A.plano({ ...base, hora: 21, enviados: ["principal", "turma"] }), "resgate", "aviso da turma não conta no limite");
  assert.equal(A.plano({ ...base, hora: 21, horaEscolhida: 8, enviados: ["principal", "resgate"] }), null, "no máximo 2 do dia");
  assert.equal(A.plano({ ...base, hora: 21, enviados: ["principal"], ultimaVisita: 97 }), null, "a sequência já acabou");
  assert.equal(A.plano({ ...base, hora: 21, horaEscolhida: 21 }), "principal", "quem escolheu 21h recebe só o principal");
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: 96 }), "volta");
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: 92, hoje: 101 }), "volta", "uma semana fora: continua todo dia");
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: 93, hoje: 102 }), "volta");
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: 40 }), "volta", "os avisos não param sozinhos");
  assert.equal(A.plano({ ...base, hora: 8, ultimaVisita: null }), "principal", "registro antigo, sem visita");
  // no aparelho o navegador acorda quando quer: vale "depois da hora"
  assert.equal(A.plano({ ...base, exata: false, hora: 13 }), "principal");
  assert.equal(A.plano({ ...base, exata: false, hora: 22, enviados: ["principal"] }), "resgate");
});

test("turma: toda interação avisa, enquanto o aviso da turma estiver ligado", () => {
  assert.equal(A.podeTurma({ hoje: 5, ultimaVisita: 5, enviados: ["principal", "resgate", "turma"] }), true);
  assert.equal(A.podeTurma({ turma: false }), false);
});

test("pesos: mais aberta pesa mais; pouco testada continua no jogo", () => {
  const p = A.pesos({ boa: { enviados: 1000, abertos: 300 }, ruim: { enviados: 1000, abertos: 20 }, nova: { enviados: 3, abertos: 0 } });
  assert.ok(p.boa > 1 && p.ruim < 1 && p.boa > p.ruim);
  assert.ok(p.nova >= 1);
  let boa = 0;
  for (let i = 0; i < 2000; i++) {
    const r = A.escolher("principal", { n: 20200, s: 0, h: 15 }, { rand, pesos: { "p-gostar": 6 } });
    if (r.id === "p-gostar") boa++;
  }
  assert.ok(boa > 600, "a campeã sai bem mais vezes: " + boa);
  assert.equal(Object.keys(A.pesos({})).length, 0);
});
