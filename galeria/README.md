# Galeria de Bolso

App instalável (PWA) com uma obra de arte por dia. Páginas estáticas, sem build, publicadas pelo GitHub Pages a partir da `main`.

## Estrutura

```
galeria/
├── index.html              estrutura da página (metadados, telas, folhas de conta)
├── privacidade.html        Política de Privacidade (LGPD) — rascunho para revisão jurídica
├── termos.html             Termos de Uso — rascunho para revisão jurídica
├── css/
│   ├── fonts.css           fontes do manual servidas pelo próprio app (fonts/)
│   ├── style.css           todo o visual do app
│   └── doc.css             páginas de texto (privacidade e termos)
├── fonts/                  Cormorant Garamond e Manrope (woff2) + licenças SIL OFL
├── js/
│   ├── boot.js             roda antes de a página aparecer: tela inicial e boas-vindas (sem saltos)
│   ├── data.js             acervo: PERIODS, ARTISTS, WORKS e SENSITIVE (obras com nudez artística)
│   ├── daily.js            obra do dia + texto do aviso (usado também pelo sw.js)
│   ├── storage.js          leitura e gravação no aparelho
│   ├── share.js            compartilhar uma obra
│   ├── story.js            imagem do story (1080×1920) com a obra, explicação e marca
│   ├── firebase-config.js  configuração pública do Firebase e formas de entrar ativas (GB_AUTH)
│   ├── pwa.js              service worker, aviso de versão nova e origem da visita (?origem=)
│   ├── nav.js              histórico: o botão voltar fecha o que está aberto e depois volta a Hoje
│   ├── notify.js           lembrete diário
│   ├── cloud.js            conta (Google, Apple, e-mail), favoritas na nuvem, cadastro (lead), exclusão
│   ├── app.js              a galeria: telas, visualizador, quiz, favoritas, imagens, filtro de nudez
│   ├── settings.js         Ajustes: lembrete, conteúdo, backup e conta
│   ├── views.js            navegação por telas (cada aba é uma tela inteira)
│   ├── auth.js             telas de conta: entrar, criar conta, novidades por e-mail, excluir conta
│   └── profile.js          boas-vindas e menu do perfil
├── firebase/
│   ├── firestore.rules     regras do banco (cada pessoa só acessa os próprios dados, com validação)
│   └── LEIA-ME.md          o que configurar no Firebase, passo a passo
├── firebase.json           hospedagem no Firebase com cabeçalhos de segurança (fase de produção)
├── img/                    logotipos, imagem de compartilhamento (og.png)
├── sw.js                   modo offline, cache de imagens com limite e aviso diário
└── manifest.webmanifest    nome, cores, ícones e atalhos do app
```

A ordem dos `<script>` no `index.html` importa: cada arquivo usa os que vêm antes.
Ao criar um arquivo novo, inclua-o na lista `SHELL` do `sw.js` e troque o número da versão (`galeria-v10`).

## Visual

Manual da marca v1.0: bege (Bege Exposição) como cor principal; verde no texto e na marca; vinho nos botões
principais. Cormorant Garamond nos títulos e Manrope na interface e nos textos. Logotipo com 120 px de largura
(mínimo do manual). Barra inferior flutuante com rótulos de 12 px. Contraste WCAG AA em todas as telas (axe).

## Funções

- **Telas por aba** e **botão voltar** de app: fecha obra, story, menu ou login; depois volta para Hoje; só então sai.
- **Conta:** Apple, Google ou e-mail e senha (com confirmação de e-mail e "esqueci minha senha"). Opcional.
- **Cadastro para marketing (lead):** `leads/{uid}` com nome, e-mail, forma de entrar, origem e o consentimento de
  marketing (aceite, data e versão do texto). O convite aparece uma vez depois do login, desmarcado por padrão,
  e pode ser mudado em Ajustes. Use só quem tem `marketingOptIn = true`.
- **Excluir conta** (LGPD e exigência das lojas): Ajustes → Conta. Apaga cadastro, favoritas na nuvem e o login.
- **Sair da conta:** limpa as favoritas do aparelho; elas continuam na conta.
- **Ocultar nudez artística:** Ajustes. 30 obras marcadas pela curadoria aparecem desfocadas até a pessoa tocar.
- **Sem internet:** aviso claro, estudos de cor no lugar das imagens, e as imagens voltam sozinhas.
- **Publicar no story**, **compartilhar**, **lembrete diário**, **backup das favoritas**, **busca de artistas**.

## Firebase

Passo a passo em `firebase/LEIA-ME.md`: publicar as regras novas, ligar o login com e-mail,
configurar a Apple, restringir a chave e ver os leads.

## Curadoria

Relatório da revisão de conteúdo em `design/revisao/curadoria.md` (na raiz do repositório). As correções de
alta confiança já estão em `js/data.js`. Ficaram de fora, por decisão: a troca do id `ancião-dos-dias`
(quebraria favoritas e links já compartilhados) e a liberação da imagem de "As Duas Fridas" (domínio público
no Brasil desde 2025, mas protegida no México até 2054; o app é distribuído fora do Brasil).
