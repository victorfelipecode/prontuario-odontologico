import test from 'node:test';
import assert from 'node:assert/strict';
import { criarVazio } from '../../public/js/core/prontuario.js';
import { montarGravacao } from '../../public/js/core/gravacao.js';

const agora = '2026-12-16T10:00:00.000Z';
const perfil = { uid: 'u1', nome: 'Dra. Ana' };

test('novo paciente: criado e atualizado iguais', () => {
  const dados = criarVazio(new Date(agora));
  dados.identificacao.nome = '  Maria Silva  ';
  const { prontuario, versao, entradaIndice } = montarGravacao(dados, perfil, agora, null);
  assert.equal(prontuario.versao, 1);
  assert.equal(prontuario.dados, dados);
  assert.equal(prontuario.criadoEm, agora);
  assert.equal(prontuario.atualizadoEm, agora);
  assert.equal(prontuario.criadoPor, 'Dra. Ana');
  assert.equal(prontuario.atualizadoPor, 'Dra. Ana');
  assert.equal(prontuario.atualizadoPorUid, 'u1');
  assert.deepEqual(versao, { dados, salvoEm: agora, salvoPor: 'Dra. Ana', salvoPorUid: 'u1' });
  assert.equal(entradaIndice.nome, 'Maria Silva');
  assert.equal(entradaIndice.atualizadoEm, agora);
});

test('paciente existente: preserva criadoEm/criadoPor', () => {
  const dados = criarVazio(new Date(agora));
  dados.identificacao.nome = 'Maria';
  const existente = { criadoEm: '2026-01-01T08:00:00.000Z', criadoPor: 'Bia' };
  const { prontuario } = montarGravacao(dados, perfil, agora, existente);
  assert.equal(prontuario.criadoEm, '2026-01-01T08:00:00.000Z');
  assert.equal(prontuario.criadoPor, 'Bia');
  assert.equal(prontuario.atualizadoEm, agora);
  assert.equal(prontuario.atualizadoPor, 'Dra. Ana');
});
