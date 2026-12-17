import test from 'node:test';
import assert from 'node:assert/strict';
import { rascunhoDeOutroPaciente, mensagemRascunhoDeOutro, formatarDataHora } from '../../public/js/core/rascunho-oferta.js';
import { indiceQuaseCheio } from '../../public/js/core/indice.js';

test('rascunho de outro paciente: oferece só se existir e for de id diferente', () => {
  assert.equal(rascunhoDeOutroPaciente(null, 'p_a'), false);
  assert.equal(rascunhoDeOutroPaciente({ pacienteId: 'p_a' }, 'p_a'), false);
  assert.equal(rascunhoDeOutroPaciente({ pacienteId: 'p_a' }, 'p_b'), true);
  assert.equal(rascunhoDeOutroPaciente({ pacienteId: 'p_a' }, null), true);
});

test('mensagem do rascunho traz nome e data/hora, com padrão para nome vazio', () => {
  const iso = new Date(2026, 11, 5, 9, 7).toISOString();
  assert.equal(formatarDataHora(iso), '05/12/2026 09:07');
  assert.equal(
    mensagemRascunhoDeOutro({ identificacao: { nome: ' Maria ' } }, iso),
    'Há um prontuário não salvo de Maria (de 05/12/2026 09:07). Abrir agora?',
  );
  assert.equal(
    mensagemRascunhoDeOutro({ identificacao: { nome: '  ' } }, null),
    'Há um prontuário não salvo de paciente sem nome. Abrir agora?',
  );
});

test('índice quase cheio acima de 4000 entradas', () => {
  assert.equal(indiceQuaseCheio(4000), false);
  assert.equal(indiceQuaseCheio(4001), true);
});
