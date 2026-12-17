// Rascunho local (localStorage) e aviso ao fechar a aba.
import { serializar, desserializar } from '../core/prontuario.js';

export const CHAVE_RASCUNHO = 'clinica-exemplo.rascunho';
export const CHAVE_RASCUNHO_EM = 'clinica-exemplo.rascunho.em'; // quando o rascunho foi gravado (ISO)

export function salvarRascunho(dados) {
  try {
    localStorage.setItem(CHAVE_RASCUNHO, serializar(dados));
    localStorage.setItem(CHAVE_RASCUNHO_EM, new Date().toISOString());
  } catch (e) {
    console.warn('Não foi possível gravar o rascunho:', e);
  }
}

// Retorna os dados do rascunho ou null (ausente ou inválido; inválido é descartado).
export function lerRascunho() {
  let texto = null;
  try {
    texto = localStorage.getItem(CHAVE_RASCUNHO);
  } catch (e) {
    console.warn('Não foi possível ler o rascunho:', e);
    return null;
  }
  if (texto === null) return null;
  const r = desserializar(texto);
  if (r.ok) return r.dados;
  limparRascunho();
  return null;
}

// Data/hora (ISO) da última gravação do rascunho, ou null.
export function lerRascunhoEm() {
  try {
    return localStorage.getItem(CHAVE_RASCUNHO_EM);
  } catch {
    return null;
  }
}

export function limparRascunho() {
  try {
    localStorage.removeItem(CHAVE_RASCUNHO);
    localStorage.removeItem(CHAVE_RASCUNHO_EM);
  } catch (e) {
    console.warn('Não foi possível limpar o rascunho:', e);
  }
}

export function protegerSaida(estaSujo) {
  window.addEventListener('beforeunload', (ev) => {
    if (!estaSujo()) return;
    ev.preventDefault();
    ev.returnValue = '';
  });
}
