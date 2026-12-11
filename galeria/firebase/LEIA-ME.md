# Firebase da Galeria de Bolso: o que configurar

Passos feitos no painel do Firebase (console.firebase.google.com), projeto **galeria-de-bolso**.
Todos dá para fazer pelo celular, no navegador.

## 1. Publicar as regras novas do banco de dados (obrigatório)

As regras novas validam os campos e liberam o cadastro (leads) com o consentimento de marketing.

1. Firestore Database → aba **Regras**.
2. Apague o texto e cole o conteúdo de `firebase/firestore.rules`.
3. Toque em **Publicar**.

Sem isso, o login continua funcionando, mas o cadastro (lead) não é salvo.

## 2. Ligar o login com e-mail (obrigatório para "Continuar com e-mail")

1. Authentication → **Método de login** → **Adicionar novo provedor** → **E-mail/senha**.
2. Ative só a primeira chave (E-mail/senha). Deixe "Link do e-mail" desligado. Salvar.
3. Authentication → **Configurações** → **Proteção contra enumeração de e-mails**: deixe **ativada**.
4. Authentication → **Modelos** → mude o idioma dos e-mails para **Português (Brasil)** e, em "Nome do remetente", use **Galeria de Bolso**.

## 3. Login com a Apple (precisa de conta de desenvolvedor Apple, US$ 99/ano)

1. developer.apple.com → Certificates, IDs & Profiles:
   - **App ID** com "Sign in with Apple" ligado.
   - **Services ID** (ex.: `com.galeriadebolso.web`), com Sign in with Apple configurado para o domínio
     `galeria-de-bolso.firebaseapp.com` e a URL de retorno `https://galeria-de-bolso.firebaseapp.com/__/auth/handler`.
   - **Key** com "Sign in with Apple"; baixe o arquivo .p8 (só dá para baixar uma vez).
2. Firebase → Authentication → Método de login → **Apple**: preencha Services ID, Team ID, Key ID e o conteúdo do .p8.
3. Em `js/firebase-config.js`, troque `apple:false` por `apple:true`.

## 4. Proteger a chave do app contra uso por outros sites

1. console.cloud.google.com → projeto galeria-de-bolso → **APIs e serviços → Credenciais**.
2. Abra a chave "Browser key (auto created by Firebase)".
3. Restrições de aplicativo: **Sites** → adicione `pedroasateixeira.github.io/*` e `galeria-de-bolso.firebaseapp.com/*`
   (e o domínio próprio, quando existir).
4. Restrições de API: limite às APIs Identity Toolkit, Token Service, Cloud Firestore e Firebase Installations.

## 5. App Check (recomendado antes de divulgar)

Bloqueia acessos ao banco que não venham do app. Firebase → **App Check** → registrar o app web com reCAPTCHA Enterprise;
depois ligar a verificação para Firestore e Authentication. Exige uma pequena mudança no código, feita na fase de produção.

## 6. Ver e exportar os leads

Firestore Database → coleção **leads**. Cada documento é uma pessoa com:
`email`, `name`, `provider`, `emailVerified`, `createdAt`, `lastLoginAt`, `source` (de onde veio),
`marketingOptIn` (aceitou receber e-mails), `marketingOptInAt` (quando) e `marketingTextVersion` (texto aceito).

Para campanhas, use **só** quem tem `marketingOptIn = true` e, de preferência, `emailVerified = true`.
A exportação automática para a ferramenta de e-mail (Brevo, RD Station ou Mailchimp) entra na fase 1 do plano,
com uma função no servidor (exige o plano Blaze, pago por uso, com custo baixo nesse volume).

## 7. Hospedagem no Firebase (fase 1 do plano)

`firebase.json` já traz os cabeçalhos de segurança (CSP, nosniff, Referrer-Policy, Permissions-Policy)
e o cache certo para cada tipo de arquivo. A publicação é feita com o Firebase CLI (`firebase deploy`)
a partir de uma automação no GitHub, sem precisar de computador.
