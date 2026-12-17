// Resumo para o índice de busca e filtro. Módulo puro.
import { normalizarBusca, somenteDigitos, formatarCpf, calcularIdade } from './validacao.js';
import { calcularAlertas } from './alertas.js';

export function resumoIndice(dados, atualizadoEm) {
  const ident = dados.identificacao || {};
  return {
    nome: String(ident.nome ?? '').trim(),
    cpf: ident.cpf ?? '',
    telefone: ident.telefone ?? '',
    nascimento: ident.nascimento ?? '',
    alerta: calcularAlertas(dados).length > 0,
    atualizadoEm,
  };
}

export function filtrarIndice(lista, termo) {
  const entradas = Object.entries(lista || {}).map(([id, e]) => ({ id, ...e }));
  const nomeBusca = normalizarBusca(termo);
  const digitos = somenteDigitos(termo);
  const usaDigitos = digitos.length >= 3;
  const filtradas = nomeBusca === '' && !usaDigitos
    ? entradas
    : entradas.filter((e) =>
        (nomeBusca !== '' && normalizarBusca(e.nome).includes(nomeBusca)) ||
        (usaDigitos && (somenteDigitos(e.cpf).includes(digitos) || somenteDigitos(e.telefone).includes(digitos))));
  return filtradas.sort((a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR'));
}

// Texto de uma linha da lista de pacientes (entrada = { id, ...resumoIndice }).
export function linhaPaciente(entrada, hoje = new Date()) {
  const nome = String(entrada.nome ?? '').trim();
  const idade = calcularIdade(entrada.nascimento, hoje);
  const data = entrada.atualizadoEm ? new Date(entrada.atualizadoEm) : null;
  const p = (n) => String(n).padStart(2, '0');
  const atualizado = data && !Number.isNaN(data.getTime())
    ? `Atualizado em ${p(data.getDate())}/${p(data.getMonth() + 1)}/${data.getFullYear()}`
    : '';
  return {
    id: entrada.id,
    nome: nome || '(sem nome)',
    alerta: Boolean(entrada.alerta),
    cpf: formatarCpf(entrada.cpf ?? ''),
    telefone: entrada.telefone ?? '',
    idade: idade === null ? '' : `${idade} ${idade === 1 ? 'ano' : 'anos'}`,
    atualizado,
  };
}

export function rotuloContagem(n) {
  return `${n} ${n === 1 ? 'paciente' : 'pacientes'}`;
}

// O índice é um único documento (limite de 1 MiB, cerca de 5 000 pacientes): avisa antes de encher.
export const LIMITE_AVISO_INDICE = 4000;
export function indiceQuaseCheio(total, limite = LIMITE_AVISO_INDICE) {
  return total > limite;
}
