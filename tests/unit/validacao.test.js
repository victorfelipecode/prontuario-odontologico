import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as v from '../../public/js/core/validacao.js';
test('cpf', () => {
  assert.equal(v.cpfValido('529.982.247-25'), true);
  assert.equal(v.cpfValido('52998224725'), true);
  assert.equal(v.cpfValido('529.982.247-24'), false);
  assert.equal(v.cpfValido('111.111.111-11'), false);
  assert.equal(v.cpfValido(''), false);
  assert.equal(v.formatarCpf('52998224725'), '529.982.247-25');
});
test('idade', () => {
  const hoje = new Date('2026-12-16T12:00:00');
  assert.equal(v.calcularIdade('1990-12-16', hoje), 36);
  assert.equal(v.calcularIdade('1990-12-17', hoje), 35);
  assert.equal(v.calcularIdade('', hoje), null);
  assert.equal(v.calcularIdade('2030-01-01', hoje), null);
});
test('normalizarBusca', () => {
  assert.equal(v.normalizarBusca('  JOSÉ  da   Conceição '), 'jose da conceicao');
  assert.equal(v.normalizarBusca('123.456.789-00'), '12345678900');
});
test('valores BR', () => {
  assert.equal(v.parseValorBR('1.250,50'), 1250.5);
  assert.equal(v.parseValorBR('R$ 80'), 80);
  assert.equal(v.parseValorBR('80.5'), 80.5);
  assert.equal(v.parseValorBR(''), null);
  assert.equal(v.parseValorBR('abc'), null);
  assert.equal(v.formatarValorBR(1250.5), 'R$ 1.250,50');
});
test('valores BR: ponto seguido de exatamente 3 dígitos é milhar', () => {
  assert.equal(v.parseValorBR('1.250'), 1250);
  assert.equal(v.parseValorBR('R$ 1.250'), 1250);
  assert.equal(v.parseValorBR('1.250.000'), 1250000);
  assert.equal(v.parseValorBR('1250,5'), 1250.5);
  assert.equal(v.parseValorBR('12,5'), 12.5);
  assert.equal(v.parseValorBR('1.250,50'), 1250.5);
  assert.equal(v.parseValorBR('1.25'), 1.25);
  assert.equal(v.parseValorBR('80.5'), 80.5);
  assert.equal(v.parseValorBR('1.2500'), 1.25);
  assert.equal(v.parseValorBR('1.25.0'), null);
  assert.equal(v.parseValorBR('0.500'), 0.5);
});
test('slugNome', () => assert.equal(v.slugNome('Maria José da Silva'), 'maria-jose-da-silva'));
