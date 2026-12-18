import test from 'node:test';
import assert from 'node:assert/strict';
import { validarNovoMembro, documentoMembro, ordenarEquipe, mensagemErroEquipe } from '../../public/js/core/equipe.js';

test('validarNovoMembro normaliza e aceita cadastro válido', () => {
  const r = validarNovoMembro({ nome: '  Dra. Carla ', email: ' Carla@Clinica.COM ', cro: ' SP-1 ', senha: 'abc123', admin: 'on' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.membro, { nome: 'Dra. Carla', email: 'carla@clinica.com', cro: 'SP-1', senha: 'abc123', admin: true });
});

test('validarNovoMembro recusa nome vazio, e-mail inválido e senha curta', () => {
  assert.equal(validarNovoMembro({ nome: ' ', email: 'a@b.com', senha: '123456' }).erro, 'Informe o nome.');
  assert.equal(validarNovoMembro({ nome: 'A', email: 'sem-arroba', senha: '123456' }).erro, 'Informe um e-mail válido.');
  assert.match(validarNovoMembro({ nome: 'A', email: 'a@b.com', senha: '12345' }).erro, /6 caracteres/);
});

test('documentoMembro não leva a senha e começa ativo', () => {
  const d = documentoMembro({ nome: 'A', email: 'a@b.com', cro: '', senha: 'x', admin: false }, 'uid1', 'adm@b.com', '2026-12-18T10:00:00.000Z');
  assert.deepEqual(d, { email: 'a@b.com', nome: 'A', cro: '', uid: 'uid1', admin: false, ativo: true, criadoEm: '2026-12-18T10:00:00.000Z', criadoPor: 'adm@b.com' });
  assert.equal('senha' in d, false);
});

test('ordenarEquipe: ativos primeiro, depois por nome', () => {
  const r = ordenarEquipe([{ nome: 'Zé' }, { nome: 'Ana', ativo: false }, { nome: 'Bia', ativo: true }]);
  assert.deepEqual(r.map((m) => m.nome), ['Bia', 'Zé', 'Ana']);
});

test('mensagemErroEquipe traduz e-mail já usado', () => {
  assert.match(mensagemErroEquipe({ code: 'auth/email-already-in-use' }), /Já existe uma conta/);
  assert.match(mensagemErroEquipe({}), /Não foi possível/);
});

test('ordenarEquipe esconde os removidos', () => {
  const r = ordenarEquipe([{ nome: 'Ana' }, { nome: 'Bia', removido: true, ativo: false }, { nome: 'Cid', removido: false }]);
  assert.deepEqual(r.map((m) => m.nome), ['Ana', 'Cid']);
});
