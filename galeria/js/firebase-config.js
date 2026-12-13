/* Configuração do projeto Firebase "galeria-de-bolso".
   Estes valores são públicos por natureza (ficam em qualquer site que usa Firebase).
   Quem protege os dados são as regras do Firestore, que só deixam cada pessoa
   ler e gravar os próprios documentos (firebase/firestore.rules). Para proteger a
   chave contra abuso, restrinja-a por site no Google Cloud (ver firebase/LEIA-ME.md). */
/* Endereços servidos pelo Firebase Hosting. Neles o login usa o próprio endereço
   (mais confiável no iPhone, que bloqueia cookies de outros sites). Ao ligar um
   domínio próprio no Hosting, inclua-o aqui. */
const GB_HOSTING=["galeria-de-bolso.web.app","galeria-de-bolso.firebaseapp.com","galeriadebolso.com.br","www.galeriadebolso.com.br"];
const GB_NO_HOSTING=typeof location!=="undefined"&&GB_HOSTING.includes(location.hostname);

const GB_FIREBASE={
  apiKey:"AIzaSyDJiRiru8YU2IG3BfYTCmyXomGw6Hu69jw",
  authDomain:GB_NO_HOSTING?location.hostname:"galeria-de-bolso.firebaseapp.com",
  projectId:"galeria-de-bolso",
  storageBucket:"galeria-de-bolso.firebasestorage.app",
  messagingSenderId:"111146078160",
  appId:"1:111146078160:web:854e0da3bb5533e7e933d5"
};

/* Formas de entrar. Cada uma precisa estar ativada no Firebase
   (Authentication → Método de login). A Apple exige conta de desenvolvedor Apple:
   deixe false até concluir a configuração descrita em firebase/LEIA-ME.md. */
const GB_AUTH={google:true,apple:false,email:true};

/* Servidor (Cloud Functions): aviso diário enviado pelo servidor (funciona também no
   iPhone com o app instalado), registro de erros e App Check. Fica desligado até as
   funções serem publicadas (plano Blaze). Ver firebase/LEIA-ME.md, "Fase 1". */
const GB_SERVER={
  ativo:false,
  api:GB_NO_HOSTING?"/api":"https://southamerica-east1-galeria-de-bolso.cloudfunctions.net",
  vapidKey:"",      // Firebase → Configurações do projeto → Cloud Messaging → Certificados push da Web (chave pública)
  appCheckKey:""    // App Check → chave do site do reCAPTCHA Enterprise
};
