# Galeria de Bolso

App instalável (PWA) com uma obra de arte por dia. Páginas estáticas, sem build, publicadas pelo GitHub Pages a partir da `main`.

## Estrutura

```
galeria/
├── index.html              estrutura da página (metadados, telas, folhas de conta)
├── privacidade.html        Política de Privacidade (LGPD) — rascunho para revisão jurídica
├── termos.html             Termos de Uso — rascunho para revisão jurídica
├── o/<id>.html             página de cada obra para compartilhar (prévia no WhatsApp/redes); gerada
├── sitemap.xml, robots.txt gerados junto com as páginas das obras
├── css/
│   ├── fonts.css           fontes do manual servidas pelo próprio app (fonts/)
│   ├── style.css           todo o visual do app
│   └── doc.css             páginas de texto (privacidade e termos)
├── fonts/                  Cormorant Garamond e Manrope (woff2) + licenças SIL OFL
├── js/
│   ├── boot.js             roda antes de a página aparecer: tela inicial e boas-vindas (sem saltos)
│   ├── erros.js            envia erros inesperados ao servidor (sem dados pessoais), se ligado
│   ├── data.js             acervo: PERIODS, ARTISTS, WORKS e SENSITIVE (obras com nudez artística)
│   ├── imagens.js          imagens próprias das obras com créditos e licenças (gerado)
│   ├── avatares.js         lista das fotos de perfil prontas, os Rostos da Galeria (gerado)
│   ├── abrir.js            páginas o/<id>.html: levam direto à obra no app
│   ├── daily.js            obra do dia + texto do aviso (usado também pelo sw.js)
│   ├── storage.js          leitura e gravação no aparelho
│   ├── share.js            compartilhar uma obra
│   ├── story.js            imagem do story (1080×1920) com a obra, explicação e marca
│   ├── firebase-config.js  configuração pública do Firebase, formas de entrar (GB_AUTH) e servidor (GB_SERVER)
│   ├── pwa.js              service worker, aviso de versão nova e origem da visita (?origem=)
│   ├── nav.js              histórico: o botão voltar fecha o que está aberto e depois volta a Hoje
│   ├── avisos.js           avisos variados: mensagens, quando mandar, resgate da sequência, limites
│   │                       (o mesmo motor roda na página, no sw.js e no servidor)
│   ├── notify.js           lembrete diário (pelo servidor, ou pelo próprio aparelho)
│   ├── cloud.js            conta (Google, Apple, e-mail), favoritas e foto na nuvem, cadastro (lead), exclusão
│   ├── avatar.js           foto de perfil: escolha entre os Rostos da Galeria e desenho do círculo do perfil
│   ├── turmas.js           turmas: grupos, convites, mensagens, veredito, idade declarada (só dados)
│   ├── app.js              a galeria: telas, visualizador, quiz, favoritas, imagens, filtro de nudez
│   ├── settings.js         Ajustes: lembrete, conteúdo, backup e conta
│   ├── views.js            navegação por telas (cada aba é uma tela inteira)
│   ├── marcos.js           sequência: comemora 7, 14, 30... dias, avisa o congelamento usado
│   ├── auth.js             telas de conta: entrar, criar conta, novidades por e-mail, excluir conta
│   ├── profile.js          boas-vindas e menu do perfil
│   └── conversa.js         telas das turmas: Hoje, conversa, comentários em cima da obra, convite
├── firebase/
│   ├── firestore.rules     regras do banco (cada pessoa só acessa os próprios dados, com validação)
│   └── LEIA-ME.md          o que configurar no Firebase, passo a passo
├── img/                    logotipos, imagem de compartilhamento (og.png)
│   ├── obras/              imagens próprias das obras (WebP 480 e 1200, prévias og/), geradas
│   └── avatares/           fotos de perfil prontas (WebP 256 × 256), recortadas das obras, geradas
├── sw.js                   modo offline, cache de imagens com limite e aviso diário
└── manifest.webmanifest    nome, cores, ícones e atalhos do app
```

A ordem dos `<script>` no `index.html` importa: cada arquivo usa os que vêm antes.
Ao criar um arquivo novo, inclua-o na lista `SHELL` do `sw.js` e troque o número da versão (`galeria-v20`).

Fora desta pasta:

```
firebase.json, .firebaserc      hospedagem (cabeçalhos de segurança, rotas /api), regras e funções
tools/galeria/
├── tests/                      testes de ponta a ponta (Playwright) com Firebase e Wikipédia simulados
├── regras/                     testes das regras do banco no emulador do Firestore (precisa de Java 21)
├── scripts/imagens.mjs         imagens próprias a partir do Wikimedia Commons (só licenças livres)
├── scripts/avatares.mjs        fotos de perfil: recorta as obras listadas em dados/avatares.json
├── scripts/paginas.mjs         páginas o/<id>.html, sitemap e endereço do site (site.json)
├── functions/                  funções do servidor: avisos variados, aviso da turma, cadastros no Brevo, limpeza, erros
├── dados/imagens.json          créditos e licenças de cada imagem (gerado)
└── dados/avatares.json         fotos de perfil: obra, nome, grupo e recorte de cada uma (editar à mão)
.github/workflows/
├── galeria-publicar.yml        testes + publicação no Firebase Hosting (prévia em cada PR)
├── galeria-testes.yml          testes (chamado pelo de cima, ou à mão)
└── galeria-imagens.yml         busca e converte imagens novas e recorta as fotos de perfil
```

Rodar os testes: `cd tools/galeria && npm ci && npm test` (e `npm run test:unidade`).
Regras do banco: `cd tools/galeria/regras && npm ci && npm test`.
Depois de mudar o acervo: `npm run paginas` (o workflow de imagens faz isso sozinho).

## Visual

Manual da marca v1.0: bege (Bege Exposição) como cor principal; verde no texto e na marca; vinho nos botões
principais. Cormorant Garamond nos títulos e Manrope na interface e nos textos. Logotipo no topo com 44 px de altura,
a mesma do botão de perfil: o topo é uma barra fina e a obra do dia aparece logo. Na tela de entrada, o logo claro fica grande
sobre uma pintura famosa (13 obras, sem nudez nem violência), que muda a cada vez que a tela aparece; um degradê
escuro garante o contraste dos textos e botões. Barra inferior flutuante com rótulos de 12 px. Contraste WCAG AA em todas as telas (axe).

## Funções

- **Telas por aba** e **botão voltar** de app: fecha obra, story, menu ou login; depois volta para Hoje; só então sai.
  Barra inferior: Hoje, Épocas, **Turma**, Acervo e Favoritas. Os artistas ficam dentro do Acervo (botão
  Obras | Artistas; procurar um nome também mostra um atalho para o artista; o link antigo `#artistas` continua valendo).
  Ao trocar de aba, a marca vinho escorre como tinta da aba atual para a nova (filtro SVG "goo" e Web Animations,
  menos de 0,6 s, com aceleração e freio suaves); com "reduzir movimento" ela só muda de lugar.
- **Conta:** Apple, Google ou e-mail e senha (com confirmação de e-mail e "esqueci minha senha"). Opcional.
- **Cadastro para marketing (lead):** `leads/{uid}` com nome, e-mail, forma de entrar, origem e o consentimento de
  marketing (aceite, data e versão do texto). O convite aparece uma vez depois do login, desmarcado por padrão,
  e pode ser mudado em Ajustes. Use só quem tem `marketingOptIn = true`.
- **Excluir conta** (LGPD e exigência das lojas): Ajustes → Conta. Apaga cadastro, favoritas na nuvem e o login.
- **Sair da conta:** limpa as favoritas e a foto do aparelho; elas continuam na conta.
- **Foto de perfil:** menu do perfil → Foto de perfil (ou Ajustes → Conta). 23 Rostos da Galeria recortados das
  obras: retratos (Mona Lisa, Platão, Aristóteles...) e bichos, astros e cores (O Grito, o leão, a lua...).
  Sem escolha, fica a inicial do nome. Com conta, vale em todos os aparelhos (`users/{uid}.avatar`).
  Para mudar a lista, edite `tools/galeria/dados/avatares.json`: o workflow de imagens recorta sozinho e usa
  o original do Commons quando o rosto é pequeno na imagem de 1200 px. Foto própria ainda não: depende do
  servidor (Parte C), de moderação e da regra de idade.
- **Turmas:** grupos fechados de amigos (até 30 pessoas; até 20 turmas por conta) que comentam a obra do dia
  juntos. Na aba **Turma** (e em cada obra): a obra do dia, os botões **Abrir a conversa** e **Comentar na obra**,
  o **veredito da turma** (Obra-prima, Não entendi, Meu sobrinho faria) e as últimas mensagens. Um ponto dourado
  na aba avisa que chegou mensagem nova desde a última visita. **Comentar em cima da obra** põe pinos na pintura
  (só em obras com imagem própria, sem direito autoral e sem véu). Entra quem abre o link de convite
  (`#turma=<código>`): sem conta, o link abre direto o login e, ao entrar, a pessoa já cai dentro da turma
  (com o primeiro nome da conta). Ao criar, quem cria escolhe **sobre o que a turma conversa** (a obra do dia, ou
  épocas do acervo, para um professor dar aula sobre um período: todo dia uma obra dessas épocas, a mesma para todos)
  e **como a turma escreve** (frases prontas e texto livre, ou só frases prontas, valendo também nas regras do banco).
  Quem criou pode mudar isso depois em Configurações da turma, trocar o link, tirar pessoas, apagar mensagens e a turma.
  Texto livre só para quem declara 18 anos ou mais (guardamos só `users/{uid}.maior`); os demais usam
  15 frases prontas. Links são recusados (no app e nas regras do banco). Toda mensagem pode ser denunciada
  (`denuncias`, que só se lê pelo console do Firebase) e qualquer pessoa pode ser bloqueada (só no aparelho).
  Excluir a conta apaga as turmas que a pessoa criou e as mensagens, votos e participação nas outras.
- **Ocultar nudez artística:** Ajustes. 30 obras marcadas pela curadoria aparecem desfocadas até a pessoa tocar.
- **Sem internet:** aviso claro, estudos de cor no lugar das imagens, e as imagens voltam sozinhas.
- **Publicar no story**, **compartilhar**, **lembrete diário**, **backup das favoritas**, **busca de artistas**.

## Firebase

Passo a passo em `firebase/LEIA-ME.md`: regras, login com e-mail, chave restrita, publicação
automática no Firebase Hosting, plano Blaze com alerta de custo, funções do servidor, aviso diário,
Brevo, App Check, erros, denúncias das turmas e login com a Apple.

## Curadoria

Relatório da revisão de conteúdo em `design/revisao/curadoria.md` (na raiz do repositório). As correções de
alta confiança já estão em `js/data.js`. Ficaram de fora, por decisão: a troca do id `ancião-dos-dias`
(quebraria favoritas e links já compartilhados) e a liberação da imagem de "As Duas Fridas" (domínio público
no Brasil desde 2025, mas protegida no México até 2054; o app é distribuído fora do Brasil).
