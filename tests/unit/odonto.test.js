import test from 'node:test';
import assert from 'node:assert/strict';
import { DENTES_PERMANENTES, DENTES_DECIDUOS, SITUACOES } from '../../public/js/core/odonto.js';

test('dentes', () => {
  assert.equal(DENTES_PERMANENTES.flat().length, 32);
  assert.equal(DENTES_DECIDUOS.flat().length, 20);
  assert.equal(new Set([...DENTES_PERMANENTES.flat(), ...DENTES_DECIDUOS.flat()]).size, 52);
  assert.deepEqual(DENTES_PERMANENTES[0], ['18','17','16','15','14','13','12','11']);
  assert.equal(SITUACOES.length, 10); SITUACOES.forEach(s => assert.ok(s.simbolo && s.cor));
});

test('ordem dos quadrantes e símbolos', () => {
  assert.deepEqual(DENTES_PERMANENTES[1], ['21','22','23','24','25','26','27','28']);
  assert.deepEqual(DENTES_PERMANENTES[2], ['48','47','46','45','44','43','42','41']);
  assert.deepEqual(DENTES_PERMANENTES[3], ['31','32','33','34','35','36','37','38']);
  assert.deepEqual(DENTES_DECIDUOS[0], ['55','54','53','52','51']);
  assert.deepEqual(DENTES_DECIDUOS[1], ['61','62','63','64','65']);
  assert.deepEqual(DENTES_DECIDUOS[2], ['85','84','83','82','81']);
  assert.deepEqual(DENTES_DECIDUOS[3], ['71','72','73','74','75']);
  assert.deepEqual(SITUACOES.map(s => s.id),
    ['higido','carie','restaurado','ausente','extracao','canal','coroa','implante','fratura','outro']);
  assert.deepEqual(SITUACOES.map(s => s.simbolo), ['✓','C','R','X','EX','TC','CO','I','F','?']);
});
