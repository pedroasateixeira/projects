# Projetos

Repositório com os projetos do Pedro. Quase tudo aqui é da **Galeria de Bolso**.

## Galeria de Bolso — uma obra de arte por dia

Site e app: https://galeriadebolso.com.br · App Android na Google Play (teste fechado).

| Pasta | O que tem |
|---|---|
| `galeria/` | O app em si (site PWA, sem build): telas, acervo de obras (`js/data.js`), imagens, páginas legais |
| `android/` | App da Play Store (TWA, gerado com Bubblewrap); a chave fica criptografada |
| `loja/` | Textos e imagens da ficha na Google Play |
| `tools/galeria/` | Testes automáticos (Playwright, regras do banco) e scripts que geram imagens e páginas |
| `design/` | Estudos: jornada do usuário, plano de produção, auditoria do acervo |
| `firebase.json` | Configuração do Firebase (hospedagem, segurança, banco) |
| `.github/workflows/` | Automação: testes, publicação no Firebase, imagens e app Android |

Como funciona: cada mudança entra por pull request, passa pelos testes e, ao entrar no `main`,
é publicada sozinha no Firebase. Senhas e chaves ficam nos Segredos do GitHub, nunca no código.

## Outros projetos

- `orbe/` — ORBE, atlas-globo de dados do mundo.
- `ecumena/` — Ecúmena, atlas da história com mapa e linha do tempo.

Publicados pelo GitHub Pages.
