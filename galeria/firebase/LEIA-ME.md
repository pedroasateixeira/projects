# Firebase da Galeria de Bolso: o que configurar

Passos feitos nos painéis do Firebase (console.firebase.google.com), do Google Cloud
(console.cloud.google.com) e do GitHub, projeto **galeria-de-bolso**.
Dá para fazer tudo pelo celular, no navegador (no GitHub, use o site, não o app).

O código já está pronto para cada passo. Enquanto um passo não é feito, o app segue
funcionando como hoje: o recurso daquele passo só fica desligado.

---

## Parte A: o básico (grátis, plano Spark)

### A1. Publicar as regras do banco de dados

1. Firestore Database → aba **Regras**.
2. Apague o texto e cole o conteúdo de `galeria/firebase/firestore.rules`.
3. Toque em **Publicar**.

Depois do passo B2, as regras são publicadas sozinhas a cada mudança no `main`.

### A2. Ligar o login com e-mail

1. Authentication → **Método de login** → **Adicionar novo provedor** → **E-mail/senha**.
2. Ative só a primeira chave (E-mail/senha). Deixe "Link do e-mail" desligado. Salvar.
3. Authentication → **Configurações** → **Proteção contra enumeração de e-mails**: deixe **ativada**.
4. Authentication → **Modelos** → idioma **Português (Brasil)**; "Nome do remetente": **Galeria de Bolso**.

### A3. Proteger a chave do app contra uso por outros sites

1. console.cloud.google.com → projeto galeria-de-bolso → **APIs e serviços → Credenciais**.
2. Abra a chave "Browser key (auto created by Firebase)".
3. Restrições de aplicativo: **Sites** → adicione
   `pedroasateixeira.github.io/*`, `galeria-de-bolso.web.app/*` e `galeria-de-bolso.firebaseapp.com/*`
   (e o domínio próprio, quando existir).
4. Restrições de API: Identity Toolkit, Token Service, Cloud Firestore, Firebase Installations,
   FCM Registration e Firebase App Check.

---

## Parte B: publicação automática no Firebase Hosting (grátis)

O site passa a ser publicado em **https://galeria-de-bolso.web.app** a cada mudança no `main`,
depois que os testes passam. Cada pull request ganha um link de prévia por 7 dias.
O endereço atual no GitHub Pages continua funcionando.

### B1. Conta de serviço (a "chave" que o GitHub usa para publicar)

1. console.cloud.google.com → **IAM e administrador → Contas de serviço → Criar conta de serviço**.
2. Nome: `github-publicacao`. Papéis:
   **Administrador do Firebase**, **Administrador do Cloud Functions**, **Usuário da conta de serviço**,
   **Administrador do Cloud Scheduler**, **Administrador do Secret Manager**,
   **Administrador do Artifact Registry** e **Administrador de uso do serviço**.
3. Abra a conta criada → **Chaves → Adicionar chave → JSON**. O arquivo é baixado no celular.
4. Abra o arquivo e copie todo o texto. **Não cole em nenhum chat.**

### B2. Guardar a chave no GitHub

1. github.com/pedroasateixeira/projects → **Settings → Secrets and variables → Actions**.
2. **New repository secret** → nome `FIREBASE_SERVICE_ACCOUNT` → cole o texto do arquivo → **Add secret**.
3. Apague o arquivo do celular.

Na próxima mudança no `main` (ou em Actions → "Galeria · testes e publicação" → **Run workflow**),
o site é publicado.

### B3. Login no novo endereço

Para o "Continuar com o Google" funcionar em `galeria-de-bolso.web.app`:

1. console.cloud.google.com → **APIs e serviços → Credenciais** → "Web client (auto created by Google Service)".
2. **URIs de redirecionamento autorizados** → adicione
   `https://galeria-de-bolso.web.app/__/auth/handler`. Salvar.

### B4. Domínio próprio (quando comprar)

1. Firebase → **Hosting → Adicionar domínio personalizado** e siga os passos de DNS.
2. Me avise o domínio: eu incluo em `js/firebase-config.js` (GB_HOSTING), em `tools/galeria/site.json`
   e na lista de sites das funções, e as prévias de link passam a usar o novo endereço.
3. Repita B3 e A3 com o domínio novo.

---

## Parte C: funções do servidor (plano Blaze, pago por uso)

Ligam o aviso diário enviado pelo servidor (chega no horário, com o app fechado, no Android
e no iPhone com o app na Tela de Início), o envio dos cadastros para a ferramenta de e-mail
e o registro de erros. Com o volume atual o custo fica perto de zero, mas o plano Blaze
exige um cartão.

### C1. Plano Blaze e alerta de custo

1. Firebase → engrenagem → **Uso e faturamento → Detalhes e configurações → Modificar plano → Blaze**.
2. console.cloud.google.com → **Faturamento → Orçamentos e alertas → Criar orçamento**:
   valor **R$ 50 por mês**, alertas em 50%, 90% e 100%, enviados para o seu e-mail.

### C2. Ligar as funções (automático)

Nada a fazer. A cada publicação no `main`, o workflow confere com a conta de serviço se o projeto
já está no plano Blaze e em que região fica o banco (`tools/galeria/scripts/servidor-pronto.cjs`).
Com o Blaze ativo, ele publica as funções e liga o servidor no app (`GB_SERVER.ativo`). Se a
publicação das funções falhar (é comum na primeira vez, enquanto o Google ativa as APIs), o site
sai assim mesmo e a próxima publicação tenta de novo. Para publicar na hora depois de ativar o Blaze:
Actions → "Galeria · testes e publicação" → **Run workflow** (branch `main`).

Para desligar as funções: GitHub → Settings → Secrets and variables → Actions → **Variables** →
`GALERIA_FUNCOES` = `false`.

### C3. Aviso diário pelo servidor

1. Firebase → engrenagem → **Configurações do projeto → Cloud Messaging** →
   **Certificados push da Web → Gerar par de chaves**.
2. Me mande a **chave pública** que aparece (é pública, pode ir no chat). Eu ligo `GB_SERVER`
   em `js/firebase-config.js` e quem já tinha o lembrete ligado passa para o aviso do servidor.

Com o servidor ligado, os avisos ficam completos: mensagens variadas que aprendem quais funcionam
melhor (coleção `avisos_stats`), o aviso das 21h para salvar a sequência, o aviso quando alguém
comenta na turma, e a volta/despedida para quem sumiu. No máximo 2 avisos por dia por aparelho.

### C4. Cadastros na ferramenta de e-mail (Brevo)

Só entram na lista pessoas que **aceitaram** receber novidades e **confirmaram o e-mail**.
Quem desiste sai da lista; quem exclui a conta é apagado do Brevo.

1. Crie a conta em brevo.com (grátis até 300 e-mails por dia).
2. **Contatos → Listas → Nova lista**: "Galeria de Bolso". Anote o número (ID) da lista.
3. **Configurações → SMTP e API → Chaves de API → Gerar nova chave**. Copie. **Não cole em nenhum chat.**
4. GitHub → Settings → Secrets and variables → Actions:
   - **Secret** `BREVO_API_KEY` com a chave;
   - **Variable** `BREVO_LISTA` com o número da lista.
5. Rode de novo o workflow: Actions → "Galeria · testes e publicação" → **Run workflow** (branch `main`).
6. No Brevo, em **Remetentes e domínios**, autentique o domínio de envio (quando houver domínio próprio).

### C5. App Check (bloqueia acessos que não vêm do app)

1. console.cloud.google.com → **reCAPTCHA** → **Criar chave** (tipo Site, plataforma Web) com os
   domínios `galeria-de-bolso.web.app`, `galeria-de-bolso.firebaseapp.com` e `pedroasateixeira.github.io`.
2. Firebase → **App Check → Apps** → app web → **reCAPTCHA Enterprise** → cole a chave do site.
3. Me mande a **chave do site** (é pública). Eu ligo no app (`GB_SERVER.appCheckKey`).
4. Depois de uma semana com as métricas do App Check mostrando quase tudo verificado:
   App Check → APIs → **Aplicar** para Cloud Firestore e Authentication, e eu mudo
   `EXIGIR_APPCHECK=true` nas funções.

### C6. Ver os erros do app

console.cloud.google.com → **Error Reporting**. Cada erro aparece agrupado, com a tela e a versão
do app. Ative a notificação por e-mail no topo da página para saber de erros novos.

---

## Login com a Apple (precisa de conta de desenvolvedor Apple, US$ 99/ano)

1. developer.apple.com → Certificates, IDs & Profiles:
   - **App ID** com "Sign in with Apple" ligado.
   - **Services ID** (ex.: `com.galeriadebolso.web`), com Sign in with Apple configurado para os domínios
     `galeria-de-bolso.firebaseapp.com` e `galeria-de-bolso.web.app` e as URLs de retorno
     `https://galeria-de-bolso.firebaseapp.com/__/auth/handler` e `https://galeria-de-bolso.web.app/__/auth/handler`.
   - **Key** com "Sign in with Apple"; baixe o arquivo .p8 (só dá para baixar uma vez).
2. Firebase → Authentication → Método de login → **Apple**: preencha Services ID, Team ID, Key ID e o conteúdo do .p8.
3. Me avise: eu troco `apple:false` por `apple:true` em `js/firebase-config.js`.

## Ver e exportar os cadastros

Firestore Database → coleção **leads**. Cada documento é uma pessoa com:
`email`, `name`, `provider`, `emailVerified`, `createdAt`, `lastLoginAt`, `source` (de onde veio),
`marketingOptIn` (aceitou receber e-mails), `marketingOptInAt` (quando) e `marketingTextVersion` (texto aceito).
Com o passo C4 feito, a lista do Brevo é mantida sozinha.

## Denúncias das turmas

Firestore Database → coleção **denuncias**. Cada documento tem a turma (`turma`), a mensagem (`msg`),
quem escreveu (`autor`), o texto denunciado (`texto`), o motivo (`ofensa`, `assedio`, `spam` ou `outro`),
quem denunciou (`por`) e a data (`criada`). Ninguém lê essa coleção pelo app: só pelo console.
Para remover uma mensagem: `turmas/{turma}/msgs/{msg}` → excluir documento. Para tirar alguém de uma
turma: `turmas/{turma}/membros/{uid}` → excluir. Para suspender uma conta: Authentication → Users →
desativar. Olhe as denúncias pelo menos uma vez por semana. Se houver sinal de risco a uma criança ou
adolescente, guarde as provas (não apague antes de copiar) e procure as autoridades, como o Disque 100.

## Imagens das obras

O workflow "Galeria · imagens" baixa do Wikimedia Commons as imagens em domínio público ou com
licença livre, gera versões leves e grava os créditos. Roda sozinho quando o acervo muda.
Opcional: crie a variável `WIKI_UA` com um nome e um contato (ex.: `GaleriaDeBolso/1.0 (seu e-mail)`),
como pede a política de uso do Wikimedia.

## Domínio próprio (galeriadebolso.com.br)

1. Firebase → **Hosting → Adicionar domínio personalizado** → `galeriadebolso.com.br`. O Firebase mostra
   os registros de DNS (um TXT de verificação e os A do site). Coloque-os no Registro.br
   (**Meus domínios → DNS → Editar zona**, mantendo os servidores DNS do Registro.br).
2. Adicione também `www.galeriadebolso.com.br` como **redirecionamento** para o principal.
3. Firebase → **Authentication → Configurações → Domínios autorizados**: adicione `galeriadebolso.com.br`
   e `www.galeriadebolso.com.br`.
4. Google Cloud → **APIs e serviços → Credenciais**: no cliente OAuth da web, em **URIs de redirecionamento**,
   acrescente `https://galeriadebolso.com.br/__/auth/handler`; na chave de API, se houver restrição por site,
   acrescente `https://galeriadebolso.com.br/*` e `https://www.galeriadebolso.com.br/*`.
5. O endereço também está em `js/firebase-config.js` (`GB_HOSTING`), `js/story.js`, `index.html` e `tools/galeria/site.json`.
