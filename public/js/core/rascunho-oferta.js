// Regras puras da oferta de rascunho local (sem tela, sem localStorage).

export function formatarDataHora(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso ?? '');
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Há rascunho de um paciente diferente do que está em edição? (idEmEdicao null: nenhum em edição)
export function rascunhoDeOutroPaciente(rascunho, idEmEdicao) {
  return Boolean(rascunho) && rascunho.pacienteId !== idEmEdicao;
}

export function mensagemRascunhoDeOutro(rascunho, emIso) {
  const nome = rascunho?.identificacao?.nome?.trim() || 'paciente sem nome';
  const quando = emIso ? ` (de ${formatarDataHora(emIso)})` : '';
  return `Há um prontuário não salvo de ${nome}${quando}. Abrir agora?`;
}
