// Odontograma interativo: dentes como botões, diálogo nativo para marcar a situação.
import { DENTES_PERMANENTES, DENTES_DECIDUOS, SITUACOES, acharSituacao } from '../core/odonto.js';

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

// Situação desconhecida (arquivo antigo/editado à mão) aparece como "outro", valor original preservado.
function infoSituacao(id) {
  const s = acharSituacao(id);
  if (s) return { rotulo: s.rotulo, cor: s.cor, simbolo: s.simbolo };
  const outro = acharSituacao('outro');
  return { rotulo: id ? `Outro (${id})` : 'Outro', cor: outro.cor, simbolo: outro.simbolo };
}

export function montarOdontograma(container, aoMudar) {
  let decidua = false;
  let forcarDecidua = false; // só para impressão; não altera o valor salvo
  let dentes = {};
  const botoes = new Map();

  const cabecalho = el('label', 'odo-decidua');
  const chkDecidua = el('input');
  chkDecidua.type = 'checkbox';
  cabecalho.append(chkDecidua, el('span', null, 'Mostrar dentição decídua'));

  const arcadas = el('div', 'odo-arcadas');
  const legenda = el('ul', 'odo-legenda');
  legenda.setAttribute('aria-label', 'Legenda do odontograma');
  const itemNeutro = el('li');
  itemNeutro.append(el('span', 'odo-simbolo odo-neutro', ''), ' Sem registro');
  legenda.append(itemNeutro);
  for (const s of SITUACOES) {
    const li = el('li');
    const marca = el('span', 'odo-simbolo', s.simbolo);
    marca.style.background = s.cor;
    li.append(marca, ` ${s.rotulo}`);
    legenda.append(li);
  }

  // --- diálogo ---
  const dialogo = el('dialog', 'odo-dialogo');
  const titulo = el('h3', 'odo-titulo');
  const opcoes = el('div', 'odo-opcoes');
  opcoes.setAttribute('role', 'radiogroup');
  const lblObs = el('label', 'odo-obs', 'Observação');
  const campoObs = el('input');
  campoObs.type = 'text';
  campoObs.maxLength = 200;
  lblObs.append(campoObs);
  const aviso = el('p', 'odo-aviso');
  const acoes = el('div', 'odo-acoes');
  const btnAplicar = el('button', 'btn btn-prim', 'Aplicar');
  const btnLimpar = el('button', 'btn btn-sec', 'Limpar');
  const btnCancelar = el('button', 'btn btn-sec', 'Cancelar');
  for (const b of [btnAplicar, btnLimpar, btnCancelar]) b.type = 'button';
  acoes.append(btnAplicar, btnLimpar, btnCancelar);
  dialogo.append(titulo, opcoes, lblObs, aviso, acoes);
  container.append(cabecalho, arcadas, legenda, dialogo);

  const radios = new Map();
  for (const s of SITUACOES) {
    const rotulo = el('label', 'odo-opcao');
    const r = el('input');
    r.type = 'radio';
    r.name = 'odo-situacao';
    r.value = s.id;
    const marca = el('span', 'odo-simbolo', s.simbolo);
    marca.style.background = s.cor;
    rotulo.append(r, marca, ` ${s.rotulo}`);
    opcoes.append(rotulo);
    radios.set(s.id, r);
  }

  let denteAtual = null;
  let situacaoDesconhecida = '';

  function pintar(num) {
    const b = botoes.get(num);
    const reg = dentes[num];
    const simb = b.querySelector('.odo-s');
    if (reg && reg.situacao) {
      const info = infoSituacao(reg.situacao);
      b.style.background = info.cor;
      simb.textContent = info.simbolo;
      b.setAttribute('aria-label', `Dente ${num} — ${info.rotulo}${reg.obs ? `. Observação: ${reg.obs}` : ''}`);
      b.title = reg.obs ? `${info.rotulo}: ${reg.obs}` : info.rotulo;
    } else {
      b.style.background = '';
      simb.textContent = '';
      b.setAttribute('aria-label', `Dente ${num} — sem registro`);
      b.title = '';
    }
  }

  function montarArcadas() {
    arcadas.replaceChildren();
    botoes.clear();
    const mostrarDecidua = decidua || forcarDecidua;
    const grupos = mostrarDecidua ? [DENTES_PERMANENTES, DENTES_DECIDUOS] : [DENTES_PERMANENTES];
    for (const grupo of grupos) {
      const bloco = el('div', 'odo-bloco');
      if (mostrarDecidua) bloco.append(el('p', 'odo-bloco-titulo', grupo === DENTES_DECIDUOS ? 'Decídua' : 'Permanente'));
      for (const metade of [[0, 1], [2, 3]]) {
        const linha = el('div', 'odo-linha');
        for (const q of metade) {
          const quad = el('div', 'odo-quadrante');
          for (const num of grupo[q]) {
            const b = el('button', 'odo-dente');
            b.type = 'button';
            b.append(el('span', 'odo-n', num), el('span', 'odo-s', ''));
            b.addEventListener('click', () => abrir(num));
            quad.append(b);
            botoes.set(num, b);
            pintar(num);
          }
          linha.append(quad);
        }
        bloco.append(linha);
      }
      arcadas.append(bloco);
    }
  }

  function abrir(num) {
    denteAtual = num;
    const reg = dentes[num];
    titulo.textContent = `Dente ${num}`;
    situacaoDesconhecida = reg && reg.situacao && !acharSituacao(reg.situacao) ? reg.situacao : '';
    for (const [id, r] of radios) r.checked = !!reg && reg.situacao === id;
    campoObs.value = reg ? reg.obs || '' : '';
    aviso.textContent = situacaoDesconhecida
      ? `Situação gravada no arquivo: "${situacaoDesconhecida}". Escolha uma opção para substituir.`
      : '';
    dialogo.showModal();
    const marcado = [...radios.values()].find(r => r.checked) || radios.get('higido');
    marcado.focus();
  }

  function aplicar() {
    const escolhida = [...radios.values()].find(r => r.checked);
    const situacao = escolhida ? escolhida.value : situacaoDesconhecida;
    if (!situacao) { dialogo.close(); return; }
    dentes[denteAtual] = { situacao, obs: campoObs.value.trim() };
    pintar(denteAtual);
    dialogo.close();
    aoMudar();
  }

  function limpar() {
    if (dentes[denteAtual]) {
      delete dentes[denteAtual];
      pintar(denteAtual);
      dialogo.close();
      aoMudar();
    } else {
      dialogo.close();
    }
  }

  btnAplicar.addEventListener('click', aplicar);
  btnLimpar.addEventListener('click', limpar);
  btnCancelar.addEventListener('click', () => dialogo.close());
  // Esc e qualquer fechamento: devolve o foco ao botão do dente.
  dialogo.addEventListener('close', () => {
    const b = botoes.get(denteAtual);
    if (b) b.focus();
  });
  chkDecidua.addEventListener('change', () => {
    decidua = chkDecidua.checked;
    montarArcadas();
    aoMudar();
  });

  montarArcadas();

  return {
    forcarDecidua(v) {
      if (forcarDecidua === !!v) return;
      forcarDecidua = !!v;
      montarArcadas();
    },
    escrever(od) {
      const origem = od || {};
      decidua = !!origem.decidua;
      dentes = {};
      for (const [num, reg] of Object.entries(origem.dentes || {})) {
        if (reg && typeof reg === 'object') dentes[num] = { situacao: reg.situacao, obs: reg.obs || '' };
      }
      chkDecidua.checked = decidua;
      montarArcadas();
    },
    ler() {
      const copia = {};
      for (const [num, reg] of Object.entries(dentes)) copia[num] = { situacao: reg.situacao, obs: reg.obs };
      return { decidua, dentes: copia };
    },
  };
}
