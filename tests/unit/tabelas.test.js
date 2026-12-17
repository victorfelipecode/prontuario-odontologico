import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totalPlano } from '../../public/js/core/validacao.js';

test('totalPlano soma valores não nulos', () => {
  assert.equal(totalPlano([{ valor: 1250.5 }, { valor: null }, { valor: 80 }]), 1330.5);
});

test('totalPlano de lista vazia é 0', () => {
  assert.equal(totalPlano([]), 0);
});

test('totalPlano ignora valores que não são número', () => {
  assert.equal(totalPlano([{ valor: '1.250,50' }, { valor: 10 }, {}, { valor: NaN }]), 10);
});

test('totalPlano evita erro de ponto flutuante', () => {
  assert.equal(totalPlano([{ valor: 0.1 }, { valor: 0.2 }]), 0.3);
});
