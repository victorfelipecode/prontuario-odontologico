import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as p from '../../public/js/core/prontuario.js';
import { SECOES } from '../../public/js/core/schema.js';
const agora = new Date('2026-12-16T10:00:00');
test('criarVazio', () => {
  const d = p.criarVazio(agora);
  assert.equal(d.versao, 1);
  assert.match(d.pacienteId, /^p_[a-z0-9]+_[a-z0-9]{6}$/);
  assert.equal(d.identificacao.primeiroAtendimento, '2026-12-16');
  assert.equal(d.termo.data, '2026-12-16');
  assert.deepEqual(d.odontograma, { decidua: false, dentes: {} });
  assert.deepEqual(d.plano, []); assert.deepEqual(d.evolucao, []);
  assert.equal(d.anamneseMedica.alergia.resp, '');
  assert.equal(d.anamneseOdonto.medo, null);
  assert.deepEqual(d.exame.face, { resp: '', obs: '' });
});
test('ida e volta', () => {
  const d = p.criarVazio(agora); d.identificacao.nome = 'Ana';
  d.odontograma.dentes['11'] = { situacao: 'carie', obs: 'mesial' };
  const r = p.desserializar(p.serializar(d));
  assert.equal(r.ok, true); assert.deepEqual(r.dados, d);
});
test('rejeita inválidos', () => {
  assert.equal(p.desserializar('não é json').ok, false);
  assert.equal(p.desserializar('{"versao":99}').ok, false);
  assert.match(p.desserializar('{"versao":99}').erro, /99/);
  assert.equal(p.desserializar('{"versao":1}').ok, false);           // sem pacienteId
  assert.match(p.desserializar('[]').erro, /arquivo de prontuário/i);
  assert.match(p.desserializar('null').erro, /arquivo de prontuário/i);
  assert.match(p.desserializar('42').erro, /arquivo de prontuário/i);
});
test('arquivo antigo sem campos novos é completado com vazios', () => {
  const d = p.criarVazio(agora); delete d.exame; delete d.anamneseMedica.alergia;
  const r = p.desserializar(JSON.stringify(d));
  assert.equal(r.ok, true); assert.ok(r.dados.exame);
  assert.equal(r.dados.anamneseMedica.alergia.resp, '');
  assert.equal(r.dados.pacienteId, d.pacienteId);
});
test('validarParaSalvar', () => {
  const d = p.criarVazio(agora); d.identificacao.nome = '   ';
  assert.equal(p.validarParaSalvar(d), 'Informe o nome do paciente.');
  d.identificacao.nome = 'Ana'; assert.equal(p.validarParaSalvar(d), null);
});
test('nomeArquivo', () => {
  const d = p.criarVazio(agora); d.identificacao.nome = 'Maria José';
  assert.equal(p.nomeArquivo(d, agora), 'prontuario_maria-jose_2026-12-16.json');
});
test('condicionais do schema', () => {
  const campos = SECOES.flatMap(s => s.campos);
  const gest = campos.find(c => c.id === 'gestante');
  assert.equal(gest.mostrarSe({ identificacao: { sexo: 'F' } }), true);
  assert.equal(gest.mostrarSe({ identificacao: { sexo: 'M' } }), false);
  const resp = campos.find(c => c.id === 'respNome');
  assert.equal(resp.mostrarSe({ identificacao: { nascimento: '2015-01-01' } }), true);
  assert.equal(resp.mostrarSe({ identificacao: { nascimento: '1990-01-01' } }), false);
  assert.equal(resp.mostrarSe({ identificacao: { nascimento: '' } }), false);
  ['alergia','cardiaco','hipertensao','diabetes','coagulacao','bifosfonatos','gestante']
    .forEach(id => assert.equal(campos.find(c => c.id === id).critico, true, id));
});
test('ordem dos críticos e ids únicos', () => {
  const campos = SECOES.flatMap(s => s.campos);
  assert.deepEqual(campos.filter(c => c.critico).map(c => c.rotuloAlerta),
    ['ALERGIA','CARDIOPATIA','HIPERTENSÃO','DIABETES','COAGULAÇÃO/ANTICOAGULANTE','BIFOSFONATOS','GESTANTE/LACTANTE']);
  const ids = campos.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
});
test('desserializar tolera tipos malformados', () => {
  const base = p.criarVazio(agora);
  const ler = (extra) => {
    const r = p.desserializar(JSON.stringify({ versao: 1, pacienteId: 'x', ...extra }), agora);
    assert.equal(r.ok, true); return r.dados;
  };
  assert.deepEqual(ler({ anamneseMedica: { alergia: null } }).anamneseMedica.alergia, { resp: '', obs: '' });
  assert.deepEqual(ler({ anamneseMedica: { alergia: 'sim' } }).anamneseMedica.alergia, { resp: '', obs: '' });
  assert.deepEqual(ler({ anamneseMedica: { alergia: { resp: 5, obs: 'x' } } }).anamneseMedica.alergia, { resp: '', obs: 'x' });
  assert.deepEqual(ler({ anamneseMedica: [] }).anamneseMedica, base.anamneseMedica);
  assert.deepEqual(ler({ odontograma: { dentes: [] } }).odontograma.dentes, {});
  assert.deepEqual(ler({ odontograma: { dentes: 'x' } }).odontograma.dentes, {});
  const o = ler({ odontograma: { dentes: { 11: { situacao: 'carie', obs: '' }, 12: 'x', 13: { obs: 'a' }, 14: null } } });
  assert.deepEqual(Object.keys(o.odontograma.dentes), ['11']);
  assert.deepEqual(ler({ plano: [null, 'texto', { procedimento: 'a' }] }).plano, [{ procedimento: 'a' }]);
  assert.deepEqual(ler({ evolucao: [1, null] }).evolucao, []);
  assert.equal(ler({ identificacao: { nome: 5 } }).identificacao.nome, '');
  assert.equal(ler({ anamneseOdonto: { medo: 7 } }).anamneseOdonto.medo, 7);
  assert.equal(ler({ anamneseOdonto: { medo: 'x' } }).anamneseOdonto.medo, null);
});
