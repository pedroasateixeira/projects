// Testes de ponta a ponta da Galeria de Bolso (Playwright).
// Servem o repositório inteiro num servidor local e abrem /galeria/ num celular simulado.
// Rede externa simulada: Wikipédia, Wikimedia e Firebase respondem com dados falsos (tests/apoio.js).
const { defineConfig } = require("@playwright/test");
const PORT = 8790;
module.exports = defineConfig({
  testDir: "tests",
  timeout: 45000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}/galeria/`,
    viewport: { width: 390, height: 844 },
    trace: "off",
    serviceWorkers: "block",
  },
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory ../..`,
    url: `http://127.0.0.1:${PORT}/galeria/`,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    stderr: "ignore",
  },
});
