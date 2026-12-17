// Indicador de salvamento no cabeçalho (região aria-live="polite").
const TEXTOS = {
  nuvem: '● Salvo na nuvem',
  pendente: '● Salvo neste aparelho — sincroniza quando a internet voltar',
  erro: '● Erro no banco — arquivo baixado',
  arquivo: '● Arquivo salvo (sem nuvem)',
  sujo: '● Alterações não salvas',
  salvando: '● Salvando…',
};

// tipo vazio/desconhecido limpa o indicador.
export function mostrarEstado(tipo, detalhe) {
  const el = document.getElementById('estado-salvamento');
  if (!el) return;
  const base = TEXTOS[tipo] ?? '';
  el.textContent = base && detalhe ? `${base} (${detalhe})` : base;
  el.dataset.estado = TEXTOS[tipo] ? tipo : '';
}
