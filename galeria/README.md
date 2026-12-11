# Galeria de Bolso

App instalável (PWA) com uma obra de arte por dia. Páginas estáticas, sem build, publicadas pelo GitHub Pages a partir da `main`.

## Estrutura

```
galeria/
├── index.html              só a estrutura da página
├── css/style.css           todo o visual
├── js/
│   ├── data.js             acervo: PERIODS, ARTISTS, WORKS (para incluir uma obra, edite aqui)
│   ├── daily.js            obra do dia + texto do aviso (usado também pelo sw.js)
│   ├── storage.js          leitura e gravação no aparelho (favoritas, visitas...)
│   ├── firebase-config.js  configuração pública do projeto Firebase
│   ├── cloud.js            login Google e sincronização das favoritas
│   ├── share.js            compartilhar uma obra
│   ├── story.js            imagem do story (1080×1920) com a obra, explicação e marca
│   ├── pwa.js              registra o service worker
│   ├── notify.js           lembrete diário
│   ├── views.js            navegação por telas (cada aba é uma tela inteira, não uma página longa)
│   ├── profile.js          tela de entrada (login) e menu do perfil no topo
│   ├── app.js              a galeria em si: telas, visualizador, quiz, favoritas
│   └── settings.js         seção Ajustes: lembrete e backup das favoritas
├── img/logo.png            logotipo oficial (branco, fundo transparente), extraído do manual da marca
├── sw.js                   modo offline e aviso diário em segundo plano
├── manifest.webmanifest    nome, cores e ícones do app
└── icon-*.png, apple-touch-icon.png
```

A ordem dos `<script>` no `index.html` importa: cada arquivo usa os que vêm antes.
Ao criar um arquivo novo em `js/` ou `css/`, inclua-o também na lista `SHELL` do `sw.js` (e troque `galeria-v9` por `galeria-v5`) para ele funcionar offline.

## Visual

Paleta e tipografia do Manual da marca v1.0: o bege (Bege Exposição) é a cor principal do app; o verde aparece no texto e na marca. Cormorant Garamond nos títulos e Manrope na interface. A navegação é a barra inferior flutuante (`.tabbar`), com Hoje, Épocas, Artistas, Acervo e Favoritas. Cada aba mostra uma tela inteira (`js/views.js`), sem rolar a página inteira para encontrar outra seção. Ajustes e Conta ficam no menu do perfil.

## Funções

- **Publicar no story:** botão na plaqueta da obra. Monta uma imagem 1080 × 1920: a obra em tela cheia, com um cartão de vidro (explicação e uma curiosidade, "Você sabia?") e o logotipo oficial. Mostra a prévia e abre o compartilhar do celular com a imagem pronta; sem suporte, salva o arquivo. Mantém ~270 px livres no topo e na base por causa da interface do Instagram. Se a imagem da obra não carregar, usa o estudo de cores.
- **Artistas:** busca por nome, nacionalidade ou período, e retrato do artista pela Wikipédia (carregado ao aparecer na tela). Sem retrato, aparece a inicial.
- **Favoritas:** botão "Guardar" na plaqueta de cada obra. Ficam no aparelho.
- **Compartilhar:** abre a folha de compartilhar do celular; o link abre direto na obra.
- **Lembrete diário:** seção Ajustes. Funciona sem servidor, mas só com o app instalado no Chrome do Android, e o Chrome decide o minuto exato. Quem já abriu o app naquele dia não recebe o aviso. Não funciona no iPhone sem servidor.
- **Backup das favoritas:** salva e importa um arquivo `.json`.

## Tela de entrada e menu do perfil

- Na primeira visita aparece a tela de entrada: **Entrar com Google** ou **Continuar sem entrar**. Não aparece para quem já escolheu, já tem conta ou abriu um link de obra compartilhado. Ao sair da conta, ela volta.
- O ícone de perfil no topo abre o menu: Obras favoritas, Configurações e Entrar/Sair.
- A tela de entrada é uma conveniência, não uma trava: o conteúdo da galeria é público e está no próprio site.

## Conta e sincronização (Firebase)

Login com Google e favoritas sincronizadas entre aparelhos. É opcional: sem login o app funciona igual, só neste aparelho.

- `js/firebase-config.js`: configuração do projeto `galeria-de-bolso`. É pública por natureza; quem protege os dados são as regras do Firestore.
- `js/cloud.js`: login e sincronização. O Firebase só é baixado quando a pessoa entra (ou já estava logada).
- Na nuvem fica só `users/{uid}` com `favs` (ids das obras) e `updatedAt`.
- No primeiro login, as favoritas do aparelho e as da conta são somadas.

Regras do Firestore (Firebase Console → Firestore → Regras):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Também é preciso, no Firebase: Authentication com o provedor Google ativo e `pedroasateixeira.github.io` em Domínios autorizados.

Próximo passo possível: aviso diário garantido (push) com o Firebase Cloud Messaging.
