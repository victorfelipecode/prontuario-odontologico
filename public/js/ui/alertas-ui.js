// Faixa de alertas médicos no topo do prontuário.
import { calcularAlertas } from '../core/alertas.js';

export function renderizarAlertas(container, dados) {
  const alertas = calcularAlertas(dados);
  container.replaceChildren();
  if (alertas.length === 0) {
    container.hidden = true;
    return;
  }
  const titulo = document.createElement('strong');
  titulo.className = 'alertas-titulo';
  titulo.textContent = '⚠ Alertas médicos';
  const lista = document.createElement('ul');
  lista.className = 'alertas-lista';
  for (const a of alertas) {
    const li = document.createElement('li');
    li.textContent = a.texto;
    lista.append(li);
  }
  container.append(titulo, lista);
  container.hidden = false;
}
