// Regras puras da pasta de prontuários (testadas em tests/unit/pasta.test.js).

// prontuario_maria_2026-12-18.json, 2 -> prontuario_maria_2026-12-18-2.json
export function nomeAlternativo(nome, n) {
  if (n <= 1) return nome;
  const i = nome.toLowerCase().endsWith('.json') ? nome.length - 5 : nome.length;
  return `${nome.slice(0, i)}-${n}${nome.slice(i)}`;
}

// Um arquivo já existente na pasta só é substituído se for do MESMO paciente
// (mesmo pacienteId). Dois pacientes com o mesmo nome no mesmo dia ganham arquivos separados.
export function mesmoPaciente(textoExistente, pacienteId) {
  try {
    return JSON.parse(textoExistente)?.pacienteId === pacienteId;
  } catch {
    return false;
  }
}
