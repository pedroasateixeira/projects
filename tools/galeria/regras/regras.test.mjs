/* Regras do banco (galeria/firebase/firestore.rules) no emulador do Firestore.
   Rodar: npm test (nesta pasta; precisa de Java 21). Os casos seguem em ordem: cada um parte do anterior. */
import fs from "node:fs";
import { test, after } from "node:test";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, query, where, orderBy, limit, writeBatch, serverTimestamp as ts, deleteField, addDoc } from "firebase/firestore";

const REGRAS = new URL("../../../galeria/firebase/firestore.rules", import.meta.url);
const env = await initializeTestEnvironment({ projectId: "demo-galeria", firestore: { rules: fs.readFileSync(REGRAS, "utf8"), host: "127.0.0.1", port: 8181 } });
after(() => env.cleanup());
const caso = (nome, f) => test(nome, f);

/* ---------- perfil: users/{uid} ---------- */
const U = env.authenticatedContext("u1").firestore(), U2 = env.authenticatedContext("u2").firestore();
const perfil = doc(U, "users/u1");
caso("perfil: só a foto (conta nova sem favoritas)", () => assertSucceeds(setDoc(perfil, { avatar: "o-grito", updatedAt: ts() }, { merge: true })));
caso("perfil: favoritas junto, depois", () => assertSucceeds(setDoc(perfil, { favs: ["mona-lisa"], updatedAt: ts() }, { merge: true })));
caso("perfil: trocar a foto", () => assertSucceeds(setDoc(perfil, { avatar: "letra", updatedAt: ts() }, { merge: true })));
caso("perfil: ler o próprio", () => assertSucceeds(getDoc(perfil)));
caso("perfil: foto com maiúscula ou espaço", () => assertFails(setDoc(perfil, { avatar: "O Grito", updatedAt: ts() }, { merge: true })));
caso("perfil: foto que é endereço", () => assertFails(setDoc(perfil, { avatar: "https://x.com/a.png", updatedAt: ts() }, { merge: true })));
caso("perfil: foto longa demais", () => assertFails(setDoc(perfil, { avatar: "a".repeat(41), updatedAt: ts() }, { merge: true })));
caso("perfil: foto que não é texto", () => assertFails(setDoc(perfil, { avatar: 7, updatedAt: ts() }, { merge: true })));
caso("perfil: campo estranho", () => assertFails(setDoc(perfil, { foto: "x", updatedAt: ts() }, { merge: true })));
caso("perfil: sem updatedAt do servidor", () => assertFails(setDoc(perfil, { avatar: "leao", updatedAt: new Date() }, { merge: true })));
caso("perfil: favs que não é lista", () => assertFails(setDoc(perfil, { favs: "x", updatedAt: ts() }, { merge: true })));
caso("perfil: lista de turmas longa demais", () => assertFails(setDoc(perfil, { turmas: Array.from({ length: 21 }, (_, i) => "t" + i), updatedAt: ts() }, { merge: true })));
caso("perfil: outra pessoa grava", () => assertFails(setDoc(doc(U2, "users/u1"), { avatar: "leao", updatedAt: ts() }, { merge: true })));
caso("perfil: outra pessoa lê", () => assertFails(getDoc(doc(U2, "users/u1"))));

/* ---------- turmas ---------- */
const A = env.authenticatedContext("ana").firestore();      // dona, maior
const B = env.authenticatedContext("bia").firestore();      // entra pelo convite, sem idade declarada
const C = env.authenticatedContext("caio").firestore();     // de fora
const anon = env.unauthenticatedContext().firestore();
const COD = "Abc123Abc123Abc1", COD2 = "Xyz987Xyz987Xyz9", COD3 = "Aula555Aula555Au";
const msgs = c => collection(c, "turmas/t1/msgs");

caso("Ana declara 18+", () => assertSucceeds(setDoc(doc(A, "users/ana"), { maior: true, turmas: ["t1"], updatedAt: ts() }, { merge: true })));
caso("maior precisa ser booleano", () => assertFails(setDoc(doc(A, "users/ana"), { maior: "sim", updatedAt: ts() }, { merge: true })));
caso("criar turma + membro + convite no mesmo lote", () => { const b = writeBatch(A);
  b.set(doc(A, "turmas/t1"), { nome: "Turma da facul", dono: "ana", convite: COD, criada: ts() });
  b.set(doc(A, "turmas/t1/membros/ana"), { nome: "Ana", avatar: "o-grito", convite: COD, desde: ts() });
  b.set(doc(A, "convites/" + COD), { turma: "t1", nome: "Turma da facul", dono: "ana", criado: ts() });
  return assertSucceeds(b.commit()); });
caso("criar turma sem entrar como membro", () => assertFails(setDoc(doc(A, "turmas/t2"), { nome: "X", dono: "ana", convite: COD2, criada: ts() })));
caso("criar turma em nome de outra pessoa", () => { const b = writeBatch(C);
  b.set(doc(C, "turmas/t3"), { nome: "X", dono: "ana", convite: COD2, criada: ts() });
  b.set(doc(C, "turmas/t3/membros/caio"), { nome: "Caio", convite: COD2, desde: ts() });
  return assertFails(b.commit()); });
caso("convite: qualquer pessoa logada lê pelo código", () => assertSucceeds(getDoc(doc(B, "convites/" + COD))));
caso("convite: sem login não lê", () => assertFails(getDoc(doc(anon, "convites/" + COD))));
caso("convite: ninguém lista", () => assertFails(getDocs(collection(B, "convites"))));
caso("de fora não lê a turma", () => assertFails(getDoc(doc(C, "turmas/t1"))));
caso("entrar com código errado", () => assertFails(setDoc(doc(C, "turmas/t1/membros/caio"), { nome: "Caio", convite: COD2, desde: ts() })));
caso("entrar no lugar de outra pessoa", () => assertFails(setDoc(doc(C, "turmas/t1/membros/bia"), { nome: "Bia", convite: COD, desde: ts() })));
caso("Bia entra com o código certo", () => assertSucceeds(setDoc(doc(B, "turmas/t1/membros/bia"), { nome: "Bia", avatar: null, convite: COD, desde: ts() })));
caso("Bia lê a turma e os membros", async () => { await assertSucceeds(getDoc(doc(B, "turmas/t1"))); await assertSucceeds(getDocs(collection(B, "turmas/t1/membros"))); });
caso("Bia troca o próprio nome e foto", () => assertSucceeds(updateDoc(doc(B, "turmas/t1/membros/bia"), { nome: "Bia S.", avatar: "leao" })));
caso("Bia não troca o nome da Ana", () => assertFails(updateDoc(doc(B, "turmas/t1/membros/ana"), { nome: "Boba" })));
caso("Bia não muda o nome da turma", () => assertFails(updateDoc(doc(B, "turmas/t1"), { nome: "Minha" })));
caso("Ana renomeia a turma", () => assertSucceeds(updateDoc(doc(A, "turmas/t1"), { nome: "Turma da facul 2" })));
// configurações: obra do dia ou épocas escolhidas; só frases prontas
caso("Ana escolhe épocas para a turma", () => assertSucceeds(updateDoc(doc(A, "turmas/t1"), { tema: "epocas", epocas: ["renascimento", "barroco"], livre: true })));
caso("salas da Antiguidade e todas as 13 épocas", async () => {
  await assertSucceeds(updateDoc(doc(A, "turmas/t1"), { tema: "epocas", epocas: ["grecia-roma", "bizantino"], livre: true }));
  await assertSucceeds(updateDoc(doc(A, "turmas/t1"), { epocas: ["grecia-roma", "bizantino", "gotico", "renascimento", "maneirismo", "barroco", "rococo", "neoclassico", "romantismo", "realismo", "impressionismo", "posimp", "modernismo"] }));
  await assertSucceeds(updateDoc(doc(A, "turmas/t1"), { epocas: ["renascimento", "barroco"] }));
});
caso("época que não existe", () => assertFails(updateDoc(doc(A, "turmas/t1"), { epocas: ["renascimento", "<script>"] })));
caso("tema épocas sem nenhuma época", () => assertFails(updateDoc(doc(A, "turmas/t1"), { tema: "epocas", epocas: [] })));
caso("tema inventado", () => assertFails(updateDoc(doc(A, "turmas/t1"), { tema: "tudo" })));
caso("livre que não é sim ou não", () => assertFails(updateDoc(doc(A, "turmas/t1"), { livre: "não" })));
caso("Bia não muda as configurações", () => assertFails(updateDoc(doc(B, "turmas/t1"), { tema: "dia", epocas: [] })));
caso("Ana volta para a obra do dia", () => assertSucceeds(updateDoc(doc(A, "turmas/t1"), { tema: "dia", epocas: [] })));
caso("criar turma de aula só com frases prontas", () => { const b = writeBatch(A);
  b.set(doc(A, "turmas/t9"), { nome: "Arte 2B", dono: "ana", convite: COD3, criada: ts(), tema: "epocas", epocas: ["gotico"], livre: false });
  b.set(doc(A, "turmas/t9/membros/ana"), { nome: "Ana", avatar: null, convite: COD3, desde: ts() });
  b.set(doc(A, "convites/" + COD3), { turma: "t9", nome: "Arte 2B", dono: "ana", criado: ts() });
  return assertSucceeds(b.commit()); });
caso("turma só com frases: nem quem tem 18+ escreve texto", () => assertFails(addDoc(collection(A, "turmas/t9/msgs"), { autor: "ana", obra: null, texto: "oi", criada: ts() })));
caso("turma só com frases: frase pronta vale", () => assertSucceeds(addDoc(collection(A, "turmas/t9/msgs"), { autor: "ana", obra: null, frase: "kkk", criada: ts() })));

caso("Ana (18+) escreve texto livre", () => assertSucceeds(setDoc(doc(A, "turmas/t1/msgs/m1"), { autor: "ana", obra: "casal-arnolfini", texto: "Esse chapéu é uma panela de pressão 😂", criada: ts() })));
caso("Bia (sem idade declarada) não escreve texto livre", () => assertFails(addDoc(msgs(B), { autor: "bia", obra: null, texto: "oi", criada: ts() })));
caso("Bia manda frase pronta", () => assertSucceeds(addDoc(msgs(B), { autor: "bia", obra: "casal-arnolfini", frase: "obra-prima", criada: ts() })));
caso("Bia responde com frase", () => assertSucceeds(addDoc(msgs(B), { autor: "bia", obra: null, frase: "concordo", resp: "m1", criada: ts() })));
caso("Bia comenta em cima da obra com frase", () => assertSucceeds(addDoc(msgs(B), { autor: "bia", obra: "casal-arnolfini", frase: "olha-isso", x: 0.4, y: 0.3, criada: ts() })));
caso("frase com caracteres estranhos", () => assertFails(addDoc(msgs(B), { autor: "bia", obra: null, frase: "Olá <b>", criada: ts() })));
caso("ponto fora da obra", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: "casal-arnolfini", frase: "olha-isso", x: 1.4, y: 0.3, criada: ts() })));
caso("ponto pela metade", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: "casal-arnolfini", frase: "olha-isso", x: 0.4, criada: ts() })));
caso("ponto sem obra", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, frase: "olha-isso", x: 0.4, y: 0.3, criada: ts() })));
caso("texto e frase juntos", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, texto: "a", frase: "b", criada: ts() })));
caso("texto com link", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, texto: "veja https://golpe.com", criada: ts() })));
caso("texto com www em outra linha", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, texto: "oi\nWWW.golpe.com", criada: ts() })));
caso("texto longo demais", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, texto: "a".repeat(281), criada: ts() })));
caso("mensagem já com reações", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, frase: "kkk", reac: { bia: "riso" }, criada: ts() })));
caso("mensagem em nome de outra pessoa", () => assertFails(addDoc(msgs(A), { autor: "bia", obra: null, frase: "oi", criada: ts() })));
caso("data que não é do servidor", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, frase: "oi", criada: new Date() })));
caso("campo desconhecido", () => assertFails(addDoc(msgs(A), { autor: "ana", obra: null, frase: "oi", criada: ts(), cor: "red" })));
caso("de fora não escreve", () => assertFails(addDoc(msgs(C), { autor: "caio", obra: null, frase: "oi", criada: ts() })));
caso("de fora não lê", () => assertFails(getDocs(msgs(C))));
caso("Bia lê as mensagens de uma obra", () => assertSucceeds(getDocs(query(msgs(B), where("obra", "==", "casal-arnolfini")))));
// aviso de mensagem nova na aba Turma
const novas = db => query(msgs(db), where("criada", ">", new Date(Date.now() - 864e5)), orderBy("criada"), limit(10));
caso("Bia procura mensagens novas", () => assertSucceeds(getDocs(novas(B))));
caso("de fora não procura mensagens novas", () => assertFails(getDocs(novas(C))));
caso("Bia reage", () => assertSucceeds(updateDoc(doc(B, "turmas/t1/msgs/m1"), { "reac.bia": "riso" })));
caso("Bia tira a reação", () => assertSucceeds(updateDoc(doc(B, "turmas/t1/msgs/m1"), { "reac.bia": deleteField() })));
caso("Bia não reage no lugar da Ana", () => assertFails(updateDoc(doc(B, "turmas/t1/msgs/m1"), { "reac.ana": "riso" })));
caso("reação inventada", () => assertFails(updateDoc(doc(B, "turmas/t1/msgs/m1"), { "reac.bia": "<script>" })));
caso("Bia não edita o texto da Ana", () => assertFails(updateDoc(doc(B, "turmas/t1/msgs/m1"), { texto: "editado" })));
caso("Bia não apaga mensagem da Ana", () => assertFails(deleteDoc(doc(B, "turmas/t1/msgs/m1"))));

caso("Bia vota", () => assertSucceeds(setDoc(doc(B, "turmas/t1/vereditos/casal-arnolfini"), { votos: { bia: "sobrinho" } }, { merge: true })));
caso("Ana vota", () => assertSucceeds(setDoc(doc(A, "turmas/t1/vereditos/casal-arnolfini"), { votos: { ana: "prima" } }, { merge: true })));
caso("Bia muda o voto", () => assertSucceeds(updateDoc(doc(B, "turmas/t1/vereditos/casal-arnolfini"), { "votos.bia": "naoentendi" })));
caso("Bia não vota pela Ana", () => assertFails(updateDoc(doc(B, "turmas/t1/vereditos/casal-arnolfini"), { "votos.ana": "sobrinho" })));
caso("voto inventado", () => assertFails(updateDoc(doc(B, "turmas/t1/vereditos/casal-arnolfini"), { "votos.bia": "lixo" })));
caso("de fora não vota", () => assertFails(setDoc(doc(C, "turmas/t1/vereditos/casal-arnolfini"), { votos: { caio: "prima" } }, { merge: true })));

caso("Bia denuncia", () => assertSucceeds(addDoc(collection(B, "denuncias"), { turma: "t1", msg: "m1", autor: "ana", texto: "Esse chapéu", motivo: "ofensa", por: "bia", criada: ts() })));
caso("denúncia em nome de outra pessoa", () => assertFails(addDoc(collection(B, "denuncias"), { turma: "t1", msg: "m1", autor: "ana", texto: "x", motivo: "spam", por: "ana", criada: ts() })));
caso("de fora não denuncia", () => assertFails(addDoc(collection(C, "denuncias"), { turma: "t1", msg: "m1", autor: "ana", texto: "x", motivo: "spam", por: "caio", criada: ts() })));
caso("ninguém lê as denúncias", () => assertFails(getDocs(collection(B, "denuncias"))));

caso("Ana troca o convite (lote)", () => { const b = writeBatch(A);
  b.update(doc(A, "turmas/t1"), { convite: COD2 });
  b.set(doc(A, "convites/" + COD2), { turma: "t1", nome: "Turma da facul 2", dono: "ana", criado: ts() });
  b.delete(doc(A, "convites/" + COD));
  return assertSucceeds(b.commit()); });
caso("convite antigo não serve mais", () => assertFails(setDoc(doc(C, "turmas/t1/membros/caio"), { nome: "Caio", convite: COD, desde: ts() })));
caso("Bia não cria convite para a turma da Ana", () => assertFails(setDoc(doc(B, "convites/Bbbbbbbbbbbbbbbb"), { turma: "t1", nome: "x", dono: "bia", criado: ts() })));
caso("Caio entra com o convite novo", () => assertSucceeds(setDoc(doc(C, "turmas/t1/membros/caio"), { nome: "Caio", avatar: null, convite: COD2, desde: ts() })));
caso("Ana apaga mensagem da Bia (moderação)", async () => { const s = await getDocs(query(msgs(A), where("autor", "==", "bia"))); await assertSucceeds(deleteDoc(s.docs[0].ref)); });
caso("Ana tira a Bia da turma", () => assertSucceeds(deleteDoc(doc(A, "turmas/t1/membros/bia"))));
caso("Bia, fora da turma, não lê mais", () => assertFails(getDocs(msgs(B))));

// Caio exclui a conta: apaga as próprias mensagens, o voto e a participação (como js/turmas.js)
caso("Caio manda uma frase e vota", async () => {
  await assertSucceeds(setDoc(doc(C, "turmas/t1/msgs/c1"), { autor: "caio", obra: null, frase: "kkk", criada: ts() }));
  await assertSucceeds(setDoc(doc(C, "turmas/t1/vereditos/casal-arnolfini"), { votos: { caio: "prima" } }, { merge: true }));
});
caso("Caio limpa a conta", async () => {
  await assertSucceeds(deleteDoc(doc(C, "turmas/t1/msgs/c1")));
  await assertSucceeds(updateDoc(doc(C, "turmas/t1/vereditos/casal-arnolfini"), { "votos.caio": deleteField() }));
  await assertSucceeds(deleteDoc(doc(C, "turmas/t1/membros/caio")));
});

// Ana apaga a turma, na ordem do app: mensagens, votos, membros e convite, o próprio membro e a turma
caso("Ana apaga a turma inteira", async () => {
  for (const col of ["msgs", "vereditos"]) { const s = await getDocs(collection(A, "turmas/t1/" + col)); const b = writeBatch(A); s.docs.forEach(d => b.delete(d.ref)); await assertSucceeds(b.commit()); }
  const b = writeBatch(A); b.delete(doc(A, "convites/" + COD2)); await assertSucceeds(b.commit());
  await assertSucceeds(deleteDoc(doc(A, "turmas/t1/membros/ana")));
  await assertSucceeds(deleteDoc(doc(A, "turmas/t1")));
});
