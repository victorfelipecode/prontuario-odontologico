import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, writeBatch,
} from 'firebase/firestore';
import { criarVazio } from '../../public/js/core/prontuario.js';
import { montarGravacao } from '../../public/js/core/gravacao.js';

const agoraIso = '2026-12-16T10:00:00.000Z';
let env;

before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-clinica-exemplo',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
});

after(async () => { await env?.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'autorizados', 'ana@clinica.com'),
      { email: 'ana@clinica.com', nome: 'Dra. Ana', cro: 'SP-1', uid: 'uid-ana', admin: true, ativo: true });
    await setDoc(doc(db, 'autorizados', 'bia@clinica.com'),
      { email: 'bia@clinica.com', nome: 'Bia', uid: 'uid-bia', admin: false, ativo: true });
    await setDoc(doc(db, 'autorizados', 'cleo@clinica.com'),
      { email: 'cleo@clinica.com', nome: 'Cleo', uid: 'uid-cleo', admin: false, ativo: false });
    await setDoc(doc(db, 'pacientes', 'x'), { versao: 1, dados: {} });
    await setDoc(doc(db, 'pacientes', 'x', 'versoes', '1'), { dados: {}, salvoEm: agoraIso });
    await setDoc(doc(db, 'indice', 'pacientes'), { lista: {} });
  });
});

const anon = () => env.unauthenticatedContext().firestore();
const como = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const ana = () => como('uid-ana', 'ana@clinica.com');
const bia = () => como('uid-bia', 'bia@clinica.com');
const intruso = () => como('uid-int', 'intruso@x.com');

test('sem login: ler e gravar pacientes é negado', async () => {
  await assertFails(getDoc(doc(anon(), 'pacientes', 'x')));
  await assertFails(setDoc(doc(anon(), 'pacientes', 'x'), { versao: 1 }));
  await assertFails(getDoc(doc(anon(), 'indice', 'pacientes')));
  await assertFails(getDoc(doc(anon(), 'autorizados', 'ana@clinica.com')));
});

test('logado mas não autorizado: nada de pacientes, índice ou versões', async () => {
  const db = intruso();
  await assertFails(getDoc(doc(db, 'pacientes', 'x')));
  await assertFails(getDoc(doc(db, 'indice', 'pacientes')));
  await assertFails(getDoc(doc(db, 'pacientes', 'x', 'versoes', '1')));
  await assertFails(setDoc(doc(db, 'pacientes', 'novo'), { versao: 1 }));
  await assertFails(setDoc(doc(db, 'indice', 'pacientes'), { lista: {} }, { merge: true }));
});

test('token sem e-mail: negado', async () => {
  const db = env.authenticatedContext('uid-sem-email').firestore();
  await assertFails(getDoc(doc(db, 'pacientes', 'x')));
  await assertFails(getDoc(doc(db, 'autorizados', 'ana@clinica.com')));
});

test('autorizada (ana): cria e atualiza paciente, cria versão, atualiza índice', async () => {
  const db = ana();
  await assertSucceeds(setDoc(doc(db, 'pacientes', 'y'), { versao: 1, dados: {} }));
  await assertSucceeds(updateDoc(doc(db, 'pacientes', 'x'), { atualizadoPor: 'Ana' }));
  await assertSucceeds(getDoc(doc(db, 'pacientes', 'x')));
  await assertSucceeds(setDoc(doc(db, 'pacientes', 'x', 'versoes', '2'), { dados: {} }));
  await assertSucceeds(getDoc(doc(db, 'pacientes', 'x', 'versoes', '1')));
  await assertSucceeds(updateDoc(doc(db, 'indice', 'pacientes'), { 'lista.x': { nome: 'A' } }));
  await assertSucceeds(getDoc(doc(db, 'indice', 'pacientes')));
});

test('e-mail em maiúsculas no token também é autorizado', async () => {
  const db = como('uid-ana', 'Ana@Clinica.com');
  await assertSucceeds(getDoc(doc(db, 'pacientes', 'x')));
  await assertSucceeds(setDoc(doc(db, 'pacientes', 'z'), { versao: 1 }));
  await assertSucceeds(getDoc(doc(db, 'autorizados', 'ana@clinica.com')));
});

test('lote real do app (montarGravacao): novo paciente e regravação, ana e bia', async () => {
  const dados = criarVazio(new Date(agoraIso));
  dados.identificacao.nome = 'Maria Silva';
  const id = dados.pacienteId;
  for (const [db, perfil] of [[ana(), { uid: 'uid-ana', nome: 'Dra. Ana' }], [bia(), { uid: 'uid-bia', nome: 'Bia' }]]) {
    for (const [n, existente] of [[0, null], [1, { criadoEm: agoraIso, criadoPor: 'Dra. Ana' }]]) {
      const iso = new Date(Date.parse(agoraIso) + 1000 * (n + (perfil.uid === 'uid-bia' ? 10 : 0))).toISOString();
      const { prontuario, versao, entradaIndice } = montarGravacao(dados, perfil, iso, existente);
      const batch = writeBatch(db);
      batch.set(doc(db, 'pacientes', id), prontuario);
      batch.set(doc(db, 'pacientes', id, 'versoes', String(Date.parse(iso))), versao);
      batch.set(doc(db, 'indice', 'pacientes'), { lista: { [id]: entradaIndice } }, { merge: true });
      await assertSucceeds(batch.commit());
    }
  }
});

test('lote real do app feito por não autorizado: negado por inteiro', async () => {
  const dados = criarVazio(new Date(agoraIso));
  dados.identificacao.nome = 'Maria Silva';
  const db = intruso();
  const { prontuario, versao, entradaIndice } = montarGravacao(dados, { uid: 'uid-int', nome: 'Int' }, agoraIso, null);
  const batch = writeBatch(db);
  batch.set(doc(db, 'pacientes', dados.pacienteId), prontuario);
  batch.set(doc(db, 'pacientes', dados.pacienteId, 'versoes', '1'), versao);
  batch.set(doc(db, 'indice', 'pacientes'), { lista: { [dados.pacienteId]: entradaIndice } }, { merge: true });
  await assertFails(batch.commit());
});

test('ana: apagar paciente, versão ou índice é negado; alterar versão negado', async () => {
  const db = ana();
  await assertFails(deleteDoc(doc(db, 'pacientes', 'x')));
  await assertFails(updateDoc(doc(db, 'pacientes', 'x', 'versoes', '1'), { dados: { alterado: true } }));
  await assertFails(setDoc(doc(db, 'pacientes', 'x', 'versoes', '1'), { dados: {} }));
  await assertFails(deleteDoc(doc(db, 'pacientes', 'x', 'versoes', '1')));
  await assertFails(deleteDoc(doc(db, 'indice', 'pacientes')));
});

test('autorizados (não administradora): ler o próprio ok; outros, listar e gravar negados', async () => {
  const db = bia();
  await assertSucceeds(getDoc(doc(db, 'autorizados', 'bia@clinica.com')));
  await assertFails(getDoc(doc(db, 'autorizados', 'outro@x.com')));
  await assertFails(getDoc(doc(db, 'autorizados', 'ana@clinica.com')));
  await assertFails(getDocs(collection(db, 'autorizados')));
  await assertFails(setDoc(doc(db, 'autorizados', 'qualquer'), { nome: 'x' }));
  await assertFails(setDoc(doc(db, 'autorizados', 'bia@clinica.com'), { nome: 'x' }));
  await assertFails(updateDoc(doc(db, 'autorizados', 'bia@clinica.com'), { admin: true }));
  await assertFails(deleteDoc(doc(db, 'autorizados', 'bia@clinica.com')));
  // intruso lê o próprio documento inexistente (o app trata como "sem acesso"), mas não grava
  const i = intruso();
  const snap = await assertSucceeds(getDoc(doc(i, 'autorizados', 'intruso@x.com')));
  assert.equal(snap.exists(), false);
  await assertFails(setDoc(doc(i, 'autorizados', 'intruso@x.com'), { nome: 'x' }));
});

test('outras coleções: negado', async () => {
  const db = ana();
  await assertFails(getDoc(doc(db, 'outra-colecao', 'y')));
  await assertFails(setDoc(doc(db, 'outra-colecao', 'y'), { a: 1 }));
});

test('índice: substituir a lista apagando chaves existentes é negado; merge e acréscimo passam', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'indice', 'pacientes'), { lista: { a: { nome: 'A' }, b: { nome: 'B' } } });
  });
  const db = ana();
  const ref = doc(db, 'indice', 'pacientes');
  // set sem merge que perde a chave 'b': negado
  await assertFails(setDoc(ref, { lista: { a: { nome: 'A' } } }));
  // lista vazia: negado
  await assertFails(setDoc(ref, { lista: {} }));
  // sem o campo lista: negado
  await assertFails(setDoc(ref, { outro: 1 }));
  // set sem merge mantendo todas as chaves (e acrescentando): permitido
  await assertSucceeds(setDoc(ref, { lista: { a: { nome: 'A2' }, b: { nome: 'B' }, c: { nome: 'C' } } }));
  // merge do app (uma entrada): permitido
  await assertSucceeds(setDoc(ref, { lista: { d: { nome: 'D' } } }, { merge: true }));
  const lista = (await getDoc(ref)).data().lista;
  assert.deepEqual(Object.keys(lista).sort(), ['a', 'b', 'c', 'd']);
});

const membro = (email, extra = {}) => ({
  email, nome: 'Nova Pessoa', cro: '', uid: 'uid-nova', admin: false, ativo: true,
  criadoEm: agoraIso, criadoPor: 'ana@clinica.com', ...extra,
});

test('conta com e-mail autorizado mas uid diferente (criada por outra pessoa): negado', async () => {
  const db = como('uid-impostor', 'bia@clinica.com');
  await assertFails(getDoc(doc(db, 'pacientes', 'x')));
  await assertFails(setDoc(doc(db, 'pacientes', 'w'), { versao: 1 }));
  await assertFails(getDoc(doc(db, 'indice', 'pacientes')));
});

test('membro desativado: perde o acesso aos pacientes', async () => {
  const db = como('uid-cleo', 'cleo@clinica.com');
  await assertFails(getDoc(doc(db, 'pacientes', 'x')));
  await assertFails(getDoc(doc(db, 'indice', 'pacientes')));
  // ainda lê o próprio cadastro (o app mostra "acesso desativado")
  await assertSucceeds(getDoc(doc(db, 'autorizados', 'cleo@clinica.com')));
});

test('administradora: lista a equipe e cadastra membro válido', async () => {
  const db = ana();
  const snap = await assertSucceeds(getDocs(collection(db, 'autorizados')));
  assert.equal(snap.size, 3);
  await assertSucceeds(setDoc(doc(db, 'autorizados', 'nova@clinica.com'), membro('nova@clinica.com')));
});

test('cadastro inválido é negado (campo extra, sem uid, e-mail diferente do ID, nome vazio)', async () => {
  const db = ana();
  await assertFails(setDoc(doc(db, 'autorizados', 'a@x.com'), membro('a@x.com', { senha: '123' })));
  const semUid = membro('b@x.com'); delete semUid.uid;
  await assertFails(setDoc(doc(db, 'autorizados', 'b@x.com'), semUid));
  await assertFails(setDoc(doc(db, 'autorizados', 'c@x.com'), membro('outro@x.com')));
  await assertFails(setDoc(doc(db, 'autorizados', 'd@x.com'), membro('d@x.com', { nome: '' })));
  await assertFails(setDoc(doc(db, 'autorizados', 'e@x.com'), membro('e@x.com', { admin: 'sim' })));
});

test('não administradora e desativado não cadastram ninguém', async () => {
  await assertFails(setDoc(doc(bia(), 'autorizados', 'nova@clinica.com'), membro('nova@clinica.com')));
  const cleo = como('uid-cleo', 'cleo@clinica.com');
  await assertFails(setDoc(doc(cleo, 'autorizados', 'nova@clinica.com'), membro('nova@clinica.com')));
  await assertFails(getDocs(collection(cleo, 'autorizados')));
});

test('administradora: desativa e promove outros; não altera a si mesma, não troca uid, não apaga', async () => {
  const db = ana();
  const ref = doc(db, 'autorizados', 'bia@clinica.com');
  await assertSucceeds(updateDoc(ref, { ativo: false }));
  await assertSucceeds(updateDoc(ref, { ativo: true, admin: true }));
  await assertFails(updateDoc(ref, { uid: 'uid-outro' }));
  await assertFails(deleteDoc(ref));
  await assertFails(updateDoc(doc(db, 'autorizados', 'ana@clinica.com'), { admin: false }));
  await assertFails(updateDoc(doc(db, 'autorizados', 'ana@clinica.com'), { ativo: false }));
});

test('administradora desativada perde os poderes de administradora', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'autorizados', 'ana@clinica.com'), { ativo: false });
  });
  const db = ana();
  await assertFails(getDocs(collection(db, 'autorizados')));
  await assertFails(setDoc(doc(db, 'autorizados', 'nova@clinica.com'), membro('nova@clinica.com')));
});

test('administradora remove (removido + inativo) e restaura; removido não acessa', async () => {
  const db = ana();
  const ref = doc(db, 'autorizados', 'bia@clinica.com');
  await assertFails(updateDoc(ref, { removido: true })); // removido com ativo true: negado
  await assertFails(updateDoc(ref, { removido: 'sim', ativo: false }));
  await assertSucceeds(updateDoc(ref, { removido: true, ativo: false }));
  await assertFails(getDoc(doc(bia(), 'pacientes', 'x')));
  await assertSucceeds(updateDoc(ref, { removido: false, ativo: true }));
  await assertSucceeds(getDoc(doc(bia(), 'pacientes', 'x')));
  await assertFails(deleteDoc(ref));
  await assertFails(updateDoc(doc(db, 'autorizados', 'ana@clinica.com'), { removido: true, ativo: false }));
});

test('removido com ativo true gravado por fora (console) ainda não acessa', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), 'autorizados', 'bia@clinica.com'), { removido: true });
  });
  await assertFails(getDoc(doc(bia(), 'pacientes', 'x')));
});
