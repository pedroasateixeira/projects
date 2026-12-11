/* Configuração do projeto Firebase "galeria-de-bolso".
   Estes valores são públicos por natureza (ficam em qualquer site que usa Firebase).
   Quem protege os dados são as regras do Firestore, que só deixam cada pessoa
   ler e gravar os próprios documentos (firebase/firestore.rules). Para proteger a
   chave contra abuso, restrinja-a por site no Google Cloud (ver firebase/LEIA-ME.md). */
const GB_FIREBASE={
  apiKey:"AIzaSyDJiRiru8YU2IG3BfYTCmyXomGw6Hu69jw",
  authDomain:"galeria-de-bolso.firebaseapp.com",
  projectId:"galeria-de-bolso",
  storageBucket:"galeria-de-bolso.firebasestorage.app",
  messagingSenderId:"111146078160",
  appId:"1:111146078160:web:854e0da3bb5533e7e933d5"
};

/* Formas de entrar. Cada uma precisa estar ativada no Firebase
   (Authentication → Método de login). A Apple exige conta de desenvolvedor Apple:
   deixe false até concluir a configuração descrita em firebase/LEIA-ME.md. */
const GB_AUTH={google:true,apple:false,email:true};
