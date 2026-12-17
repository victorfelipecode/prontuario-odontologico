// Renderiza o formulário a partir de SECOES; lê e escreve valores.
import { SECOES } from '../core/schema.js';
import { calcularIdade, cpfValido, formatarCpf } from '../core/validacao.js';

const CAMPOS_CPF = new Set(['identificacao.cpf', 'identificacao.respCpf']);
const idCampo = (secao, campo) => `f-${secao}-${campo}`;

function el(tag, attrs = {}, filhos = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const f of filhos) e.append(f);
  return e;
}

function grupo(legenda, id, conteudo) {
  const fs = el('fieldset', { class: 'grupo', id }, [el('legend', { text: legenda })]);
  fs.append(conteudo);
  return fs;
}

function radios(nome, base, opcoes) {
  const linha = el('div', { class: 'opcoes' });
  for (const o of opcoes) {
    const id = `${base}-${o.valor}`;
    linha.append(el('label', { class: 'opcao', for: id }, [
      el('input', { type: 'radio', id, name: nome, value: o.valor }),
      el('span', { text: o.rotulo }),
    ]));
  }
  return linha;
}

function criarCampo(secao, campo) {
  const base = idCampo(secao.id, campo.id);
  const meia = campo.largura === 'curta';
  const caixa = el('div', {
    class: `campo ${meia ? 'curta' : 'longa'}`,
    'data-secao': secao.id, 'data-campo': campo.id, 'data-tipo': campo.tipo,
  });
  const rotulo = () => el('label', { for: base, text: campo.rotulo });

  switch (campo.tipo) {
    case 'texto':
    case 'data': {
      caixa.append(rotulo());
      const entrada = el('input', {
        type: campo.tipo === 'data' ? 'date' : 'text', id: base, 'data-v': 'valor',
        autocomplete: 'off',
      });
      if (campo.id === 'nascimento') {
        caixa.append(el('div', { class: 'linha-idade' }, [entrada, el('span', { class: 'idade', id: 'idade-nascimento' })]));
      } else {
        caixa.append(entrada);
      }
      break;
    }
    case 'textarea':
      caixa.append(rotulo(), el('textarea', { id: base, rows: '3', 'data-v': 'valor' }));
      break;
    case 'select': {
      const sel = el('select', { id: base, 'data-v': 'valor' }, [el('option', { value: '', text: '—' })]);
      for (const o of campo.opcoes) sel.append(el('option', { value: o.valor, text: o.rotulo }));
      caixa.append(rotulo(), sel);
      break;
    }
    case 'radio':
      caixa.append(grupo(campo.rotulo, base, radios(base, base, campo.opcoes)));
      break;
    case 'escala': {
      const sel = el('select', { id: base, 'data-v': 'valor' }, [el('option', { value: '', text: '—' })]);
      for (let i = 0; i <= 10; i++) sel.append(el('option', { value: String(i), text: String(i) }));
      caixa.append(rotulo(), sel);
      break;
    }
    case 'simnao':
    case 'normalAlterado': {
      const sn = campo.tipo === 'simnao';
      const obs = el('input', {
        type: 'text', id: `${base}-obs`, 'data-v': 'obs', hidden: true,
        'aria-label': `${sn ? 'Qual? / Observação' : 'Descreva a alteração'}: ${campo.rotulo}`,
        placeholder: sn ? 'Qual? / Observação' : 'Descreva a alteração',
      });
      const opcoes = sn
        ? [{ valor: 'nao', rotulo: 'Não' }, { valor: 'sim', rotulo: 'Sim' }]
        : [{ valor: 'normal', rotulo: 'Normal' }, { valor: 'alterado', rotulo: 'Alterado' }];
      caixa.append(grupo(campo.rotulo, base, el('div', { class: 'simnao' }, [radios(base, base, opcoes), obs])));
      if (campo.critico) caixa.classList.add('critico');
      break;
    }
    default:
      throw new Error(`Tipo de campo desconhecido: ${campo.tipo}`);
  }
  return caixa;
}

let raiz = null;
// Valores carregados fora do domínio do campo (não representáveis na tela):
// guardados aqui e devolvidos por lerCampo até o usuário editar o campo.
const originais = new WeakMap();

export function montarFormulario(container, aoMudar) {
  raiz = container;
  container.textContent = '';
  for (const secao of SECOES) {
    const grade = el('div', { class: 'grade' });
    for (const campo of secao.campos) grade.append(criarCampo(secao, campo));
    container.append(el('section', { class: 'secao', id: `secao-${secao.id}` }, [
      el('h2', {}, [el('span', { class: 'num', text: String(secao.numero) }), ` ${secao.titulo}`]),
      grade,
    ]));
  }
  // Um disparo por edição: 'input' para texto livre, 'change' para o resto.
  const textoLivre = (t) => t.matches('input[type=text], textarea');
  const editado = (e) => {
    const caixa = e.target.closest?.('.campo');
    if (caixa) originais.delete(caixa); // usuário alterou: vale o que está na tela
    aoMudar();
  };
  container.addEventListener('input', (e) => { if (textoLivre(e.target)) editado(e); });
  container.addEventListener('change', (e) => { if (!textoLivre(e.target)) editado(e); });
  container.addEventListener('focusout', (e) => {
    const c = e.target.closest?.('.campo');
    if (c && CAMPOS_CPF.has(`${c.dataset.secao}.${c.dataset.campo}`)) tratarCpf(e.target, true);
  });
}

// `formatar` só na saída do campo; ao carregar dados apenas marca validade.
function tratarCpf(input, formatar = false) {
  const v = input.value.trim();
  if (v === '') { input.removeAttribute('aria-invalid'); return; }
  if (cpfValido(v)) {
    if (formatar) input.value = formatarCpf(v);
    input.removeAttribute('aria-invalid');
  } else {
    input.setAttribute('aria-invalid', 'true');
  }
}

function lerCampo(caixa) {
  if (originais.has(caixa)) return originais.get(caixa);
  const q = (s) => caixa.querySelector(s);
  const marcado = q('input[type=radio]:checked');
  switch (caixa.dataset.tipo) {
    case 'simnao':
    case 'normalAlterado':
      return { resp: marcado ? marcado.value : '', obs: q('[data-v=obs]').value };
    case 'radio':
      return marcado ? marcado.value : '';
    case 'escala': {
      const v = q('select').value;
      return v === '' ? null : Number(v);
    }
    default:
      return q('[data-v=valor]').value;
  }
}

// Select com opção extra para valor desconhecido (rótulo = o próprio valor).
function selecionar(sel, v) {
  for (const o of sel.querySelectorAll('option[data-extra]')) o.remove();
  if (v !== '' && ![...sel.options].some((o) => o.value === v)) {
    const o = document.createElement('option');
    o.value = v; o.textContent = v; o.setAttribute('data-extra', '');
    sel.append(o);
  }
  sel.value = v;
}

function escreverCampo(caixa, valor) {
  originais.delete(caixa);
  const q = (s) => caixa.querySelector(s);
  // Marca o radio de `v`; false se `v` não existe entre as opções.
  const marcar = (v) => {
    const rs = [...caixa.querySelectorAll('input[type=radio]')];
    for (const r of rs) r.checked = v !== '' && r.value === v;
    return v === '' || rs.some((r) => r.value === v);
  };
  switch (caixa.dataset.tipo) {
    case 'simnao':
    case 'normalAlterado': {
      const ok = marcar(valor?.resp ?? '');
      q('[data-v=obs]').value = valor?.obs ?? '';
      if (!ok) originais.set(caixa, structuredClone(valor));
      break;
    }
    case 'radio':
      if (!marcar(valor ?? '')) originais.set(caixa, valor);
      break;
    case 'escala':
      selecionar(q('select'), valor === null || valor === undefined ? '' : String(valor));
      break;
    case 'select':
      selecionar(q('select'), valor ?? '');
      break;
    default: {
      const inp = q('[data-v=valor]');
      inp.value = valor ?? '';
      if (caixa.dataset.tipo === 'data' && (valor ?? '') !== '' && inp.value !== valor) originais.set(caixa, valor);
    }
  }
}

const camposDe = (secaoId) => raiz.querySelectorAll(`.campo[data-secao="${secaoId}"]`);

function lerSecoes() {
  const r = {};
  for (const secao of SECOES) {
    r[secao.id] = {};
    for (const caixa of camposDe(secao.id)) r[secao.id][caixa.dataset.campo] = lerCampo(caixa);
  }
  return r;
}

export function escreverDados(dados) {
  for (const secao of SECOES) {
    for (const caixa of camposDe(secao.id)) {
      escreverCampo(caixa, dados?.[secao.id]?.[caixa.dataset.campo]);
    }
  }
  for (const cpf of raiz.querySelectorAll('.campo[data-campo="cpf"] input, .campo[data-campo="respCpf"] input')) {
    tratarCpf(cpf);
  }
  atualizarCondicionais();
}

// Copia de `base` com as seções do schema sobrescritas pelo formulário
// (campos ocultos por mostrarSe mantêm o valor).
export function lerDados(base) {
  return Object.assign(structuredClone(base), lerSecoes());
}

export function atualizarCondicionais() {
  if (!raiz) return;
  const atual = lerSecoes();
  for (const secao of SECOES) {
    for (const campo of secao.campos) {
      const caixa = raiz.querySelector(`.campo[data-secao="${secao.id}"][data-campo="${campo.id}"]`);
      if (campo.mostrarSe) caixa.hidden = !campo.mostrarSe(atual);
      if (campo.tipo === 'simnao' || campo.tipo === 'normalAlterado') {
        const alvo = campo.tipo === 'simnao' ? 'sim' : 'alterado';
        caixa.querySelector('[data-v=obs]').hidden = atual[secao.id][campo.id].resp !== alvo;
      }
    }
  }
  const idade = calcularIdade(atual.identificacao.nascimento, new Date());
  const rot = document.getElementById('idade-nascimento');
  if (rot) rot.textContent = typeof idade === 'number' ? `${idade} ${idade === 1 ? 'ano' : 'anos'}` : '';
}
