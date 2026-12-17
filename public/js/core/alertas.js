// Alertas médicos a partir dos campos críticos da anamnese. Módulo puro.
import { SECOES } from './schema.js';

export function calcularAlertas(dados) {
  const alertas = [];
  for (const secao of SECOES) {
    for (const campo of secao.campos) {
      if (!campo.critico) continue;
      if (typeof campo.mostrarSe === 'function' && !campo.mostrarSe(dados)) continue;
      const valor = dados?.[secao.id]?.[campo.id];
      if (valor?.resp !== 'sim') continue;
      const obs = typeof valor.obs === 'string' ? valor.obs.trim() : '';
      alertas.push({ chave: campo.id, texto: campo.rotuloAlerta + (obs ? ': ' + obs : '') });
    }
  }
  return alertas;
}
