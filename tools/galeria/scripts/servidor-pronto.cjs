/* O servidor (Cloud Functions) já pode ser ligado?
 *
 * Usado pelo workflow de publicação, no main, com a conta de serviço do GitHub
 * (GOOGLE_APPLICATION_CREDENTIALS). Responde, em GITHUB_OUTPUT:
 *   blaze=true|false|?      o projeto tem faturamento ativo (plano Blaze)
 *   banco=<região>          onde fica o Firestore (ex.: southamerica-east1, nam5)
 *   gatilhos=<região>       região dos gatilhos do Firestore nas funções
 * Só lê. A única mudança possível é ativar a API de faturamento do Google Cloud
 * (grátis), que a consulta do plano exige.
 *
 * Precisa das dependências das funções instaladas (tools/galeria/functions: npm ci). */
const fs = require("fs");
const path = require("path");
const { createRequire } = require("module");
const req = createRequire(path.join(__dirname, "../functions/package.json"));
const { GoogleAuth } = req("google-auth-library");

const PROJETO = process.env.PROJETO || "galeria-de-bolso";
const espera = ms => new Promise(r => setTimeout(r, ms));

/* Bancos multirregionais: os gatilhos ficam na região principal deles. */
function regiaoGatilhos(banco) {
  if (!banco) return "";
  if (banco === "nam5") return "us-central1";
  if (banco === "eur3") return "europe-west1";
  return banco;
}

async function principal() {
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  const c = await auth.getClient();
  const pedir = async url => {
    try { return { ok: true, data: (await c.request({ url })).data }; }
    catch (e) { return { ok: false, status: e.response && e.response.status, msg: (e.response && e.response.data && e.response.data.error && e.response.data.error.message) || e.message }; }
  };

  let blaze = "?";
  const urlCobranca = `https://cloudbilling.googleapis.com/v1/projects/${PROJETO}/billingInfo`;
  let r = await pedir(urlCobranca);
  if (!r.ok && /has not been used|is disabled|SERVICE_DISABLED/i.test(r.msg || "")) {
    console.log("Ativando a API de faturamento (só leitura do plano)...");
    try {
      await c.request({ url: `https://serviceusage.googleapis.com/v1/projects/${PROJETO}/services/cloudbilling.googleapis.com:enable`, method: "POST" });
      await espera(20000);
      r = await pedir(urlCobranca);
    } catch (e) { console.log("Não foi possível ativar a API de faturamento:", e.message); }
  }
  if (r.ok) blaze = r.data.billingEnabled ? "true" : "false";
  else console.log(`Plano não confirmado (${r.status || ""} ${r.msg || ""}).`);

  const b = await pedir(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)`);
  const banco = b.ok ? b.data.locationId || "" : "";
  if (!b.ok) console.log(`Região do banco não confirmada (${b.status || ""} ${b.msg || ""}).`);

  const saida = { blaze, banco, gatilhos: regiaoGatilhos(banco) };
  console.log(JSON.stringify(saida));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(saida).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
}

module.exports = { regiaoGatilhos };
if (require.main === module) principal().catch(e => { console.log("Verificação do servidor falhou:", e.message); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, "blaze=?\nbanco=\ngatilhos=\n"); });
