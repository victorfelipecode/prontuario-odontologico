// Tela de pacientes (modo nuvem): busca, lista e ações. Lê o índice só por fb/repo.js.
// Carregado dinamicamente pelo app.js, junto com o resto da nuvem.
import { observarIndice } from '../fb/repo.js';
import { filtrarIndice, linhaPaciente, rotuloContagem, indiceQuaseCheio } from '../core/indice.js';

const LIMITE_CARGA_MS = 10000;

function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...filhos);
  return n;
}

// opcoes: { aoAbrir(id), aoNovo(), aoAbrirArquivo(), aoImportar(), aoTrocarPerfil() }
export function montarTelaPacientes(container, opcoes) {
  const { aoAbrir, aoNovo, aoAbrirArquivo, aoImportar, aoTrocarPerfil, aoEquipe } = opcoes;
  const botaoEquipe = el('button', { type: 'button', class: 'btn btn-sec', id: 'pac-equipe', hidden: true, onclick: () => aoEquipe?.() }, 'Equipe');
  let desinscrever = null;
  let timerCarga = null;
  let lista = {};
  let carregou = false;
  let db = null;

  const campo = el('input', {
    type: 'search', id: 'pac-busca', class: 'pac-busca-campo', autocomplete: 'off',
    placeholder: 'Nome, CPF ou telefone',
  });
  const perfilEl = el('span', { class: 'perfil-ativo', id: 'pac-perfil' });
  const contagem = el('p', { class: 'pac-contagem', id: 'pac-contagem', role: 'status', 'aria-live': 'polite' });
  const aviso = el('p', { class: 'pac-aviso', id: 'pac-aviso', role: 'status' });
  const tentar = el('button', { type: 'button', class: 'btn btn-sec', id: 'pac-tentar', hidden: true, onclick: () => iniciar(db, { perfil: perfilAtual }) }, 'Tentar novamente');
  const avisoIndice = el('p', { class: 'pac-aviso pac-aviso-indice', id: 'pac-aviso-indice', hidden: true }, 'O índice de pacientes está ficando cheio — avise o responsável técnico.');
  const ul = el('ul', { class: 'pac-lista', id: 'pac-lista' });
  let perfilAtual = null;

  container.replaceChildren(
    el('header', { class: 'pac-topo' },
      el('h1', {}, 'Pacientes'),
      el('div', { class: 'topo-estado' },
        perfilEl,
        botaoEquipe,
        el('button', { type: 'button', class: 'btn btn-sec', id: 'btn-trocar-perfil-lista', onclick: () => aoTrocarPerfil?.() }, 'Trocar perfil'))),
    el('div', { class: 'pac-acoes', role: 'toolbar', 'aria-label': 'Ações da lista de pacientes' },
      el('button', { type: 'button', class: 'btn btn-prim', id: 'pac-novo', onclick: () => aoNovo() }, '+ Novo paciente'),
      el('button', { type: 'button', class: 'btn btn-sec', id: 'pac-abrir-arquivo', onclick: () => aoAbrirArquivo() }, 'Abrir arquivo'),
      el('button', { type: 'button', class: 'btn btn-sec', id: 'pac-importar', onclick: () => aoImportar() }, 'Importar vários arquivos')),
    el('div', { class: 'pac-busca' },
      el('label', { for: 'pac-busca' }, 'Buscar paciente'),
      campo),
    contagem, aviso, avisoIndice, tentar, ul,
  );

  function limparTimer() {
    clearTimeout(timerCarga);
    timerCarga = null;
  }

  function mostrarAviso(texto, comTentar = false) {
    aviso.textContent = texto;
    aviso.hidden = texto === '';
    tentar.hidden = !comTentar;
  }

  function desenhar() {
    avisoIndice.hidden = !(carregou && indiceQuaseCheio(Object.keys(lista).length));
    if (!carregou) {
      contagem.textContent = '';
      ul.replaceChildren();
      return;
    }
    const filtradas = filtrarIndice(lista, campo.value);
    const hoje = new Date();
    contagem.textContent = rotuloContagem(filtradas.length);
    if (filtradas.length === 0) {
      mostrarAviso('Nenhum paciente encontrado.');
    } else {
      mostrarAviso('');
    }
    ul.replaceChildren(...filtradas.map((e) => {
      const l = linhaPaciente(e, hoje);
      const nome = el('span', { class: 'pac-nome' }, l.nome);
      if (l.alerta) nome.append(el('span', { class: 'pac-alerta', role: 'img', 'aria-label': 'Alerta médico' }, ' ⚠'));
      const detalhes = [l.cpf, l.telefone, l.idade, l.atualizado].filter(Boolean);
      const botao = el('button', { type: 'button', class: 'pac-linha', 'data-id': l.id, onclick: () => aoAbrir(l.id) },
        nome,
        el('span', { class: 'pac-detalhes' }, detalhes.join(' · ')));
      if (ul.dataset.bloqueado) botao.disabled = true;
      return el('li', {}, botao);
    }));
  }

  function falhou(e) {
    limparTimer();
    desinscrever?.();
    desinscrever = null;
    if (e?.code === 'permission-denied') {
      // Acesso revogado: não manter à vista a lista que estava em cache.
      lista = {};
      carregou = false;
      desenhar();
    }
    mostrarAviso('Não foi possível carregar a lista de pacientes. Verifique a conexão e tente novamente.', true);
  }

  function parar() {
    botaoEquipe.hidden = true;
    limparTimer();
    desinscrever?.();
    desinscrever = null;
    lista = {};
    carregou = false;
    db = null;
    campo.value = '';
    ul.replaceChildren();
    contagem.textContent = '';
    mostrarAviso('');
    avisoIndice.hidden = true;
  }

  function iniciar(novoDb, { perfil = null } = {}) {
    parar();
    db = novoDb;
    perfilAtual = perfil;
    perfilEl.replaceChildren();
    if (perfil) {
      perfilEl.append(
        el('span', { class: 'perfil-avatar perfil-avatar-mini', style: `background:${perfil.cor}`, 'aria-hidden': 'true' }, perfil.iniciais),
        perfil.nome);
    }
    mostrarAviso('Carregando pacientes…');
    timerCarga = setTimeout(falhou, LIMITE_CARGA_MS);
    desinscrever = observarIndice(db, (nova, meta = {}) => {
      // Cache vazio e ainda sem resposta do servidor: não anunciar "nenhum paciente" cedo demais.
      if (!carregou && meta.doCache && Object.keys(nova).length === 0) return;
      limparTimer();
      lista = nova;
      carregou = true;
      if (indiceQuaseCheio(Object.keys(nova).length)) console.warn('O índice de pacientes está ficando cheio (limite de 1 MiB).');
      desenhar();
    }, (e) => {
      console.error('Falha ao ouvir o índice de pacientes:', e);
      falhou(e);
    });
    campo.focus();
  }

  campo.addEventListener('input', desenhar);
  campo.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { campo.value = ''; desenhar(); } });

  return {
    iniciar,
    parar,
    focar: () => campo.focus(),
    bloquear: (b) => {
      for (const x of ul.querySelectorAll('button')) x.disabled = b;
      for (const x of container.querySelectorAll('.pac-acoes button')) x.disabled = b;
      ul.dataset.bloqueado = b ? '1' : '';
    },
    conhece: (id) => Object.hasOwn(lista, id),
    // Botão "Equipe" só para administradores (as regras do banco também barram os demais).
    mostrarEquipe: (sim) => { botaoEquipe.hidden = !sim; },
  };
}
