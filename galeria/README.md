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
│   ├── share.js            compartilhar uma obra
│   ├── pwa.js              registra o service worker
│   ├── notify.js           lembrete diário
│   ├── app.js              a galeria em si: telas, visualizador, quiz, favoritas
│   └── settings.js         seção Ajustes: lembrete e backup das favoritas
├── sw.js                   modo offline e aviso diário em segundo plano
├── manifest.webmanifest    nome, cores e ícones do app
└── icon-*.png, apple-touch-icon.png
```

A ordem dos `<script>` no `index.html` importa: cada arquivo usa os que vêm antes.
Ao criar um arquivo novo em `js/` ou `css/`, inclua-o também na lista `SHELL` do `sw.js` (e troque `galeria-v2` por `galeria-v3`) para ele funcionar offline.

## Funções

- **Favoritas:** botão "Guardar" na plaqueta de cada obra. Ficam no aparelho.
- **Compartilhar:** abre a folha de compartilhar do celular; o link abre direto na obra.
- **Lembrete diário:** seção Ajustes. Funciona sem servidor, mas só com o app instalado no Chrome do Android, e o Chrome decide o minuto exato. Quem já abriu o app naquele dia não recebe o aviso. Não funciona no iPhone sem servidor.
- **Backup das favoritas:** salva e importa um arquivo `.json`.

## Login e banco de dados (ainda não feito)

GitHub Pages só serve arquivos; não guarda senhas nem contas. Um login de verdade precisa de um serviço online. Opções com plano gratuito: Supabase ou Firebase.

O que um serviço assim permitiria:
1. Entrar com e-mail ou conta Google.
2. Favoritas sincronizadas entre aparelhos (hoje ficam só no aparelho).
3. Aviso diário garantido, inclusive no iPhone e com o app fechado (notificação push).

Como o código está preparado: tudo o que o app guarda passa por `js/storage.js`. Ligar a nuvem é trocar esse arquivo e acrescentar uma tela de entrada, sem mexer no resto.
