/* Antes do deploy: copia o acervo do app (data.js, daily.js, imagens.js, avisos.js e as listas de turmas.js) para as funções,
   para que o aviso diário mostre exatamente a mesma obra que o app. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const aqui = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(aqui, "../../../galeria/js"), destino = path.join(aqui, "acervo");
fs.mkdirSync(destino, { recursive: true });
for (const f of ["data.js", "daily.js", "imagens.js", "avisos.js", "turmas.js"]) fs.copyFileSync(path.join(app, f), path.join(destino, f));
console.log("acervo copiado para as funções");
