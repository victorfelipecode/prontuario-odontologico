// Impressão: cabeçalho, valores como texto (espelhos) e decíduos com registro.
import { CLINICA } from '../config.js';
import { formatarDataHora } from '../core/rascunho-oferta.js';

const CONTROLES = 'input:not([type=radio]):not([type=checkbox]):not([type=hidden]), select, textarea';
const AREAS = '#form-secoes, #plano, #evolucao, #termo';

const dois = (n) => String(n).padStart(2, '0');
const hoje = () => {
  const d = new Date();
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
};

function dataBR(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
}

function espelho(texto, area) {
  const s = document.createElement('span');
  s.className = area ? 'imp-valor imp-area' : 'imp-valor';
  s.textContent = texto === '' ? '—' : texto;
  return s;
}

function ocultar(elemento) {
  elemento.classList.add('imp-oculto');
}

export function montarImpressao({ coletarDados, odontograma }) {
  function cabecalho() {
    const nome = coletarDados().identificacao?.nome?.trim() || '—';
    document.getElementById('imp-clinica-nome').textContent = CLINICA.nome;
    document.getElementById('imp-clinica-det').textContent = [CLINICA.endereco, CLINICA.telefone].filter(Boolean).join(' · ');
    document.getElementById('imp-paciente').textContent = `Paciente: ${nome}`;
    // Versão antiga aberta em somente leitura: o papel diz de quando é, para não passar por a atual.
    const salvoEm = document.getElementById('faixa-versao').hidden ? '' : document.getElementById('faixa-versao').dataset.salvoEm;
    const versao = salvoEm ? `Versão de ${formatarDataHora(salvoEm)} — ` : '';
    document.getElementById('imp-data').textContent = `${versao}Impresso em ${hoje()}`;
  }

  function textoGrupo(caixa) {
    const marcado = caixa.querySelector('input[type=radio]:checked');
    if (!marcado) return '—';
    const rotulo = marcado.closest('label')?.textContent.trim() || marcado.value;
    const obs = caixa.querySelector('[data-v=obs]')?.value.trim();
    return obs && (marcado.value === 'sim' || marcado.value === 'alterado') ? `${rotulo} — ${obs}` : rotulo;
  }

  function restaurar() {
    document.querySelectorAll('.imp-valor').forEach((e) => e.remove());
    document.querySelectorAll('.imp-oculto').forEach((e) => e.classList.remove('imp-oculto'));
    odontograma.forcarDecidua(false);
  }

  function preparar() {
    restaurar();
    cabecalho();
    for (const area of document.querySelectorAll(AREAS)) {
      for (const caixa of area.querySelectorAll('.campo[data-tipo]')) {
        if (!caixa.querySelector('input[type=radio]')) continue;
        const grupo = caixa.querySelector('fieldset');
        grupo.append(espelho(textoGrupo(caixa)));
        grupo.querySelectorAll('.opcoes, [data-v=obs]').forEach(ocultar);
      }
      for (const c of area.querySelectorAll(CONTROLES)) {
        if (c.matches('[data-v=obs]') || c.hidden) continue;
        let texto;
        if (c.tagName === 'SELECT') texto = c.selectedOptions[0]?.value === '' ? '' : (c.selectedOptions[0]?.textContent ?? '');
        else if (c.type === 'date') texto = dataBR(c.value);
        else texto = c.value;
        c.after(espelho(texto, c.tagName === 'TEXTAREA'));
        ocultar(c);
      }
    }
    const { dentes, decidua } = odontograma.ler();
    if (!decidua && Object.keys(dentes).some((n) => Number(n) >= 51 && Number(n) <= 85)) odontograma.forcarDecidua(true);
  }

  window.addEventListener('beforeprint', preparar);
  window.addEventListener('afterprint', restaurar);

  return {
    preparar,
    restaurar,
    imprimir() {
      preparar();
      window.print();
    },
  };
}
