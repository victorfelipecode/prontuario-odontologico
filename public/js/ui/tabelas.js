// Tabelas editáveis: plano de tratamento e evolução clínica.
import { parseValorBR, formatarValorBR, totalPlano } from '../core/validacao.js';

const SITUACOES_PLANO = [
  ['planejado', 'Planejado'],
  ['andamento', 'Em andamento'],
  ['concluido', 'Concluído'],
];

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function texto(v) {
  return v === null || v === undefined ? '' : String(v);
}

// Data local (não UTC) no formato aaaa-mm-dd.
function hojeLocal() {
  const d = new Date();
  const dois = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

// colunas: [{ chave, rotulo, tipo: 'texto'|'data'|'area'|'valor'|'situacao', largura }]
// Cada campo só é gravado no registro quando o usuário o altera: valores vindos de arquivo em formato
// inesperado sobrevivem a ler() intactos.
function criarTabela({ container, colunas, rotuloAdicionar, nomeTabela, novoRegistro, aoMudar, rodape }) {
  let linhas = []; // { dados, linhaEl }

  const grade = el('div', 'tab');
  grade.setAttribute('role', 'group');
  grade.setAttribute('aria-label', nomeTabela);
  const cabecalho = el('div', 'tab-linha tab-cab');
  cabecalho.setAttribute('aria-hidden', 'true');
  for (const c of colunas) cabecalho.append(el('span', `tab-col tab-${c.chave}`, c.rotulo));
  cabecalho.append(el('span', 'tab-acao'));
  const corpo = el('div', 'tab-corpo');
  const btnAdd = el('button', 'btn btn-sec tab-add', rotuloAdicionar);
  btnAdd.type = 'button';
  const total = el('p', 'tab-total');
  total.setAttribute('aria-live', 'polite');
  total.hidden = true;
  grade.append(cabecalho, corpo);
  container.append(grade, btnAdd, total);

  function atualizarRodape() {
    const t = rodape ? rodape(linhas.map(l => l.dados)) : 0;
    total.hidden = !(t > 0);
    total.textContent = t > 0 ? `Total: ${formatarValorBR(t)}` : '';
  }

  function criarCampo(c, linha) {
    const celula = el('label', `tab-celula tab-${c.chave}`);
    celula.append(el('span', 'tab-rotulo', c.rotulo));
    let campo;
    if (c.tipo === 'situacao') {
      campo = el('select');
      const atual = linha.dados[c.chave];
      const opcoes = [...SITUACOES_PLANO];
      if (!opcoes.some(([v]) => v === atual)) opcoes.push([texto(atual), atual ? `Outro (${atual})` : 'Outro']);
      for (const [v, r] of opcoes) {
        const o = el('option', null, r);
        o.value = v;
        campo.append(o);
      }
      campo.value = texto(atual);
      campo.addEventListener('change', () => {
        linha.dados[c.chave] = campo.value;
        aoMudar();
      });
    } else if (c.tipo === 'area') {
      campo = el('textarea');
      campo.rows = 2;
      campo.value = texto(linha.dados[c.chave]);
      campo.addEventListener('input', () => {
        linha.dados[c.chave] = campo.value;
        aoMudar();
      });
    } else if (c.tipo === 'valor') {
      campo = el('input');
      campo.type = 'text';
      campo.inputMode = 'decimal';
      campo.placeholder = 'R$ 0,00';
      const v = linha.dados[c.chave];
      campo.value = typeof v === 'number' ? formatarValorBR(v) : texto(v);
      campo.addEventListener('input', () => {
        linha.dados[c.chave] = parseValorBR(campo.value);
        campo.removeAttribute('aria-invalid');
        atualizarRodape();
        aoMudar();
      });
      campo.addEventListener('blur', () => {
        const v2 = linha.dados[c.chave];
        if (typeof v2 === 'number') campo.value = formatarValorBR(v2);
        else if (campo.value.trim() !== '' && v2 === null) campo.setAttribute('aria-invalid', 'true');
      });
    } else {
      campo = el('input');
      campo.type = c.tipo === 'data' ? 'date' : 'text';
      campo.value = texto(linha.dados[c.chave]);
      campo.addEventListener('input', () => {
        linha.dados[c.chave] = campo.value;
        aoMudar();
      });
    }
    celula.append(campo);
    return celula;
  }

  function criarLinha(dados) {
    const linha = { dados, linhaEl: el('div', 'tab-linha') };
    linha.linhaEl.setAttribute('role', 'group');
    for (const c of colunas) linha.linhaEl.append(criarCampo(c, linha));
    const btnRem = el('button', 'btn btn-sec tab-remover', 'Remover');
    btnRem.type = 'button';
    btnRem.addEventListener('click', () => {
      if (!confirm('Remover esta linha?')) return;
      linhas = linhas.filter(l => l !== linha);
      linha.linhaEl.remove();
      atualizarRodape();
      aoMudar();
      btnAdd.focus();
    });
    linha.linhaEl.append(btnRem);
    corpo.append(linha.linhaEl);
    linhas.push(linha);
    return linha;
  }

  btnAdd.addEventListener('click', () => {
    const linha = criarLinha(novoRegistro());
    atualizarRodape();
    aoMudar();
    linha.linhaEl.querySelector('input, select, textarea').focus();
  });

  return {
    escrever(lista) {
      linhas = [];
      corpo.replaceChildren();
      for (const item of Array.isArray(lista) ? lista : []) {
        const origem = item && typeof item === 'object' ? item : {};
        const dados = {};
        for (const c of colunas) dados[c.chave] = origem[c.chave];
        criarLinha(dados);
      }
      atualizarRodape();
    },
    ler() {
      return linhas.map(l => ({ ...l.dados }));
    },
  };
}

export function montarPlano(container, aoMudar) {
  return criarTabela({
    container,
    nomeTabela: 'Plano de tratamento',
    rotuloAdicionar: '+ Adicionar procedimento',
    aoMudar,
    rodape: totalPlano,
    novoRegistro: () => ({ dentes: '', procedimento: '', valor: null, situacao: 'planejado' }),
    colunas: [
      { chave: 'dentes', rotulo: 'Dente(s)', tipo: 'texto' },
      { chave: 'procedimento', rotulo: 'Procedimento', tipo: 'texto' },
      { chave: 'valor', rotulo: 'Valor', tipo: 'valor' },
      { chave: 'situacao', rotulo: 'Situação', tipo: 'situacao' },
    ],
  });
}

export function montarEvolucao(container, aoMudar, profissionalAtual) {
  return criarTabela({
    container,
    nomeTabela: 'Evolução clínica',
    rotuloAdicionar: '+ Adicionar evolução',
    aoMudar,
    novoRegistro: () => ({
      data: hojeLocal(),
      procedimento: '',
      obs: '',
      profissional: texto(profissionalAtual ? profissionalAtual() : ''),
    }),
    colunas: [
      { chave: 'data', rotulo: 'Data', tipo: 'data' },
      { chave: 'procedimento', rotulo: 'Procedimento realizado', tipo: 'texto' },
      { chave: 'obs', rotulo: 'Observações', tipo: 'area' },
      { chave: 'profissional', rotulo: 'Profissional', tipo: 'texto' },
    ],
  });
}
