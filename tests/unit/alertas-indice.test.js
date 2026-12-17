import test from 'node:test';
import assert from 'node:assert/strict';
import { criarVazio } from '../../public/js/core/prontuario.js';
import { calcularAlertas } from '../../public/js/core/alertas.js';
import { resumoIndice, filtrarIndice, linhaPaciente, rotuloContagem } from '../../public/js/core/indice.js';

const agora = new Date('2026-12-16T10:00:00');

test('alertas', () => {
  const d = criarVazio(agora);
  d.anamneseMedica.alergia = { resp: 'sim', obs: 'dipirona' };
  d.anamneseMedica.hipertensao = { resp: 'sim', obs: '' };
  d.anamneseMedica.asma = { resp: 'sim', obs: '' };            // não crítico
  d.anamneseMedica.gestante = { resp: 'sim', obs: '' }; d.identificacao.sexo = 'M'; // invisível
  assert.deepEqual(calcularAlertas(d).map(a => a.texto), ['ALERGIA: dipirona', 'HIPERTENSÃO']);
  assert.deepEqual(calcularAlertas(d).map(a => a.chave), ['alergia', 'hipertensao']);
});

test('alertas: gestante visível quando sexo F', () => {
  const d = criarVazio(agora);
  d.identificacao.sexo = 'F';
  d.anamneseMedica.gestante = { resp: 'sim', obs: '' };
  assert.deepEqual(calcularAlertas(d).map(a => a.texto), ['GESTANTE/LACTANTE']);
});

test('filtrarIndice', () => {
  const lista = {
    a: { nome: 'José Souza', cpf: '529.982.247-25', telefone: '(11) 98888-7777', alerta: false },
    b: { nome: 'Ana Lima',   cpf: '', telefone: '', alerta: true },
  };
  assert.deepEqual(filtrarIndice(lista, '').map(x => x.id), ['b', 'a']);
  assert.deepEqual(filtrarIndice(lista, 'JOSE').map(x => x.id), ['a']);
  assert.deepEqual(filtrarIndice(lista, '52998224725').map(x => x.id), ['a']);
  assert.deepEqual(filtrarIndice(lista, '98888').map(x => x.id), ['a']);
  assert.deepEqual(filtrarIndice(lista, '11').map(x => x.id), []);
  assert.deepEqual(filtrarIndice(lista, 'xyz').map(x => x.id), []);
  assert.deepEqual(filtrarIndice(lista, '(11) 9').map(x => x.id), ['a']);
});

test('resumoIndice', () => {
  const d = criarVazio(agora); d.identificacao.nome = ' Ana '; d.anamneseMedica.diabetes.resp = 'sim';
  assert.deepEqual(resumoIndice(d, '2026-12-16T10:00:00.000Z'),
    { nome: 'Ana', cpf: '', telefone: '', nascimento: '', alerta: true, atualizadoEm: '2026-12-16T10:00:00.000Z' });
});

test('linhaPaciente: formata linha da lista', () => {
  const hoje = new Date('2026-12-16T10:00:00');
  const l = linhaPaciente({
    id: 'p_1', nome: 'José Silva', cpf: '52998224725', telefone: '(11) 91234-5678',
    nascimento: '1990-12-17', alerta: true, atualizadoEm: '2026-03-05T12:00:00.000Z',
  }, hoje);
  assert.equal(l.id, 'p_1');
  assert.equal(l.nome, 'José Silva');
  assert.equal(l.alerta, true);
  assert.equal(l.cpf, '529.982.247-25');
  assert.equal(l.telefone, '(11) 91234-5678');
  assert.equal(l.idade, '35 anos');
  assert.equal(l.atualizado, 'Atualizado em 05/03/2026');
});

test('linhaPaciente: campos ausentes e idade singular', () => {
  const hoje = new Date('2026-12-16T10:00:00');
  const l = linhaPaciente({ id: 'p_2', nome: '', nascimento: '2025-12-16' }, hoje);
  assert.equal(l.nome, '(sem nome)');
  assert.equal(l.alerta, false);
  assert.equal(l.cpf, '');
  assert.equal(l.idade, '1 ano');
  assert.equal(l.atualizado, '');
  assert.equal(linhaPaciente({ id: 'p_3', nome: 'A', nascimento: '2026-06-01' }, hoje).idade, '0 anos');
  assert.equal(linhaPaciente({ id: 'p_4', nome: 'A', atualizadoEm: 'lixo' }, hoje).atualizado, '');
});

test('rotuloContagem', () => {
  assert.equal(rotuloContagem(0), '0 pacientes');
  assert.equal(rotuloContagem(1), '1 paciente');
  assert.equal(rotuloContagem(12), '12 pacientes');
});
