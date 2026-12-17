import { test } from 'node:test'; import assert from 'node:assert/strict';
import { criarRepositorioPerfis, iniciais, PALETA, CHAVE_PERFIS } from '../../public/js/core/perfis.js';

function storageFalso() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}
const perfil = (uid, extra = {}) => ({ uid, email: `${uid}@x.com`, nome: `Nome ${uid}`, iniciais: 'NU', cor: PALETA[0], expirado: false, ...extra });

test('adicionar e listar na ordem de inclusão', () => {
  const r = criarRepositorioPerfis(storageFalso());
  assert.deepEqual(r.listar(), []);
  r.adicionar(perfil('a')); r.adicionar(perfil('b'));
  assert.deepEqual(r.listar().map((p) => p.uid), ['a', 'b']);
});
test('mesmo uid substitui sem duplicar e mantém posição', () => {
  const r = criarRepositorioPerfis(storageFalso());
  r.adicionar(perfil('a')); r.adicionar(perfil('b'));
  r.adicionar(perfil('a', { nome: 'Novo' }));
  assert.equal(r.listar().length, 2);
  assert.equal(r.listar()[0].nome, 'Novo');
});
test('persiste na chave clinica-exemplo.perfis', () => {
  const s = storageFalso();
  criarRepositorioPerfis(s).adicionar(perfil('a'));
  assert.equal(CHAVE_PERFIS, 'clinica-exemplo.perfis');
  assert.equal(criarRepositorioPerfis(s).listar().length, 1);
  assert.ok(s._m.has('clinica-exemplo.perfis'));
});
test('remover tira o perfil e limpa ultimoAtivo se era ele', () => {
  const r = criarRepositorioPerfis(storageFalso());
  r.adicionar(perfil('a')); r.adicionar(perfil('b'));
  r.definirUltimoAtivo('a');
  r.remover('a');
  assert.deepEqual(r.listar().map((p) => p.uid), ['b']);
  assert.equal(r.ultimoAtivo(), null);
});
test('marcarExpirado liga e desliga', () => {
  const r = criarRepositorioPerfis(storageFalso());
  r.adicionar(perfil('a'));
  r.marcarExpirado('a', true);
  assert.equal(r.listar()[0].expirado, true);
  r.marcarExpirado('a', false);
  assert.equal(r.listar()[0].expirado, false);
  r.marcarExpirado('inexistente', true); // não quebra
});
test('ultimoAtivo', () => {
  const r = criarRepositorioPerfis(storageFalso());
  assert.equal(r.ultimoAtivo(), null);
  r.definirUltimoAtivo('b');
  assert.equal(r.ultimoAtivo(), 'b');
});
test('storage corrompido vira lista vazia', () => {
  const s = storageFalso();
  s.setItem('clinica-exemplo.perfis', '{{{');
  assert.deepEqual(criarRepositorioPerfis(s).listar(), []);
  s.setItem('clinica-exemplo.perfis', '{"x":1}');
  assert.deepEqual(criarRepositorioPerfis(s).listar(), []);
});
test('iniciais', () => {
  assert.equal(iniciais('Dra. Fulana de Tal'), 'FT');
  assert.equal(iniciais('Dr. João da Silva'), 'JS');
  assert.equal(iniciais('Bia Recepção'), 'BR');
  assert.equal(iniciais('Maria'), 'M');
  assert.equal(iniciais('  ana   dos santos das neves '), 'AN');
  assert.equal(iniciais(''), '?');
});
test('cor determinística por uid, de paleta de 6', () => {
  const r = criarRepositorioPerfis(storageFalso());
  assert.equal(PALETA.length, 6);
  assert.equal(r.corPara('abc123'), r.corPara('abc123'));
  for (const uid of ['a', 'b', 'c', 'uid-longo-xyz', '']) assert.ok(PALETA.includes(r.corPara(uid)));
});
test('paleta: iniciais brancas com contraste >= 4.5', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  for (const cor of PALETA) assert.ok(1.05 / (lum(cor) + 0.05) >= 4.5, cor);
});
