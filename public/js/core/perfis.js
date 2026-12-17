// Perfis salvos neste aparelho (puro: o storage é injetado).
export const CHAVE_PERFIS = 'clinica-exemplo.perfis';
const CHAVE_ULTIMO = 'clinica-exemplo.perfis.ultimo';

// Iniciais brancas sobre estas cores têm contraste >= 4.5:1.
export const PALETA = ['#0f6b6b', '#7a3e9d', '#b0412e', '#1f5fa8', '#8a5a00', '#2e7d32'];

const IGNORADAS = new Set(['dr', 'dr.', 'dra', 'dra.', 'de', 'da', 'do', 'dos', 'das']);

export function iniciais(nome) {
  const partes = String(nome ?? '').trim().split(/\s+/).filter((p) => p && !IGNORADAS.has(p.toLowerCase()));
  if (partes.length === 0) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

export function corPara(uid) {
  let h = 0;
  for (const c of String(uid)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return PALETA[h % PALETA.length];
}

export function criarRepositorioPerfis(storage) {
  function ler() {
    try {
      const v = JSON.parse(storage.getItem(CHAVE_PERFIS));
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  const gravar = (lista) => storage.setItem(CHAVE_PERFIS, JSON.stringify(lista));

  return {
    listar: ler,
    adicionar(p) {
      const lista = ler();
      const i = lista.findIndex((x) => x.uid === p.uid);
      if (i >= 0) lista[i] = p; else lista.push(p);
      gravar(lista);
    },
    remover(uid) {
      gravar(ler().filter((p) => p.uid !== uid));
      if (storage.getItem(CHAVE_ULTIMO) === uid) storage.setItem(CHAVE_ULTIMO, '');
    },
    marcarExpirado(uid, sim) {
      const lista = ler();
      const p = lista.find((x) => x.uid === uid);
      if (!p) return;
      p.expirado = Boolean(sim);
      gravar(lista);
    },
    ultimoAtivo: () => storage.getItem(CHAVE_ULTIMO) || null,
    definirUltimoAtivo: (uid) => storage.setItem(CHAVE_ULTIMO, uid),
    corPara,
  };
}
