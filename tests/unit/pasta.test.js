import test from 'node:test';
import assert from 'node:assert/strict';
import { nomeAlternativo, mesmoPaciente } from '../../public/js/core/pasta.js';

test('nomeAlternativo numera antes do .json', () => {
  assert.equal(nomeAlternativo('prontuario_maria_2026-12-18.json', 1), 'prontuario_maria_2026-12-18.json');
  assert.equal(nomeAlternativo('prontuario_maria_2026-12-18.json', 2), 'prontuario_maria_2026-12-18-2.json');
  assert.equal(nomeAlternativo('sem-extensao', 3), 'sem-extensao-3');
});

test('mesmoPaciente compara o pacienteId do arquivo existente', () => {
  assert.equal(mesmoPaciente('{"pacienteId":"p_1"}', 'p_1'), true);
  assert.equal(mesmoPaciente('{"pacienteId":"p_2"}', 'p_1'), false);
  assert.equal(mesmoPaciente('não é json', 'p_1'), false);
  assert.equal(mesmoPaciente('null', 'p_1'), false);
});
