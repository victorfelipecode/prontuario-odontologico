// Seção 9: declaração do paciente, cidade/data e linhas de assinatura.
import { CLINICA } from '../config.js';

const DECLARACAO = 'Declaro que as informações prestadas neste prontuário são verdadeiras e que comunicarei ao cirurgião-dentista qualquer alteração no meu estado de saúde. Autorizo a realização do tratamento proposto, após ter recebido as explicações necessárias, e o registro e tratamento dos meus dados pessoais, inclusive de saúde, neste prontuário, para fins de assistência odontológica, nos termos da Lei nº 13.709/2018 (LGPD).';

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function campo(rotulo, tipo, id) {
  const label = el('label', 'campo termo-campo');
  label.append(el('span', null, rotulo));
  const input = el('input');
  input.type = tipo;
  input.id = id;
  if (tipo === 'text') input.autocomplete = 'off';
  label.append(input);
  return { label, input };
}

function assinatura(legenda) {
  const bloco = el('div', 'assinatura');
  bloco.append(el('div', 'assinatura-linha'), el('p', 'assinatura-legenda', legenda));
  return bloco;
}

export function montarTermo(container, aoMudar) {
  const cidade = campo('Cidade', 'text', 'f-termo-cidade');
  const data = campo('Data', 'date', 'f-termo-data');
  const linha = el('div', 'termo-linha');
  linha.append(cidade.label, data.label);

  const assinaturas = el('div', 'assinaturas');
  const prof = [CLINICA.responsavel, CLINICA.cro ? `CRO ${CLINICA.cro}` : ''].filter(Boolean).join(' — ');
  assinaturas.append(assinatura('Paciente ou responsável legal'), assinatura(prof || 'Cirurgião-dentista responsável'));

  const bloco = el('div', 'termo-bloco');
  bloco.append(el('p', 'termo-texto', DECLARACAO), linha, assinaturas);
  container.replaceChildren(bloco);

  for (const i of [cidade.input, data.input]) {
    i.addEventListener('input', aoMudar);
    i.addEventListener('change', aoMudar);
  }

  return {
    escrever(termo) {
      const t = termo && typeof termo === 'object' ? termo : {};
      cidade.input.value = typeof t.cidade === 'string' && t.cidade.trim() !== '' ? t.cidade : CLINICA.cidade;
      data.input.value = typeof t.data === 'string' ? t.data : '';
    },
    ler() {
      return { cidade: cidade.input.value, data: data.input.value };
    },
  };
}
