// Dentes (notação FDI) e situações do odontograma. Módulo puro.
const seq = (de, ate) => {
  const passo = de <= ate ? 1 : -1;
  const lista = [];
  for (let n = de; n !== ate + passo; n += passo) lista.push(String(n));
  return lista;
};

// Quadrantes na ordem de exibição: sup. direito, sup. esquerdo, inf. direito, inf. esquerdo.
export const DENTES_PERMANENTES = [seq(18, 11), seq(21, 28), seq(48, 41), seq(31, 38)];
export const DENTES_DECIDUOS = [seq(55, 51), seq(61, 65), seq(85, 81), seq(71, 75)];

// Cores claras: texto #1d2b2b com contraste >= 7:1 sobre todas; o símbolo identifica a situação sem a cor.
export const COR_TEXTO = '#1d2b2b';
export const SITUACOES = [
  { id: 'higido',     rotulo: 'Hígido',          cor: '#cdebcd', simbolo: '✓' },
  { id: 'carie',      rotulo: 'Cárie',           cor: '#f4b6b0', simbolo: 'C' },
  { id: 'restaurado', rotulo: 'Restaurado',      cor: '#b4d0f2', simbolo: 'R' },
  { id: 'ausente',    rotulo: 'Ausente',         cor: '#d4d4d4', simbolo: 'X' },
  { id: 'extracao',   rotulo: 'Extração indicada', cor: '#f2b27a', simbolo: 'EX' },
  { id: 'canal',      rotulo: 'Tratamento de canal', cor: '#dcbdf0', simbolo: 'TC' },
  { id: 'coroa',      rotulo: 'Coroa',           cor: '#f1dc84', simbolo: 'CO' },
  { id: 'implante',   rotulo: 'Implante',        cor: '#a9e0e0', simbolo: 'I' },
  { id: 'fratura',    rotulo: 'Fratura',         cor: '#f0a3bd', simbolo: 'F' },
  { id: 'outro',      rotulo: 'Outro',           cor: '#e3dfc4', simbolo: '?' },
];

export function acharSituacao(id) {
  return SITUACOES.find(s => s.id === id) || null;
}
