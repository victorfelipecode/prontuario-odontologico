// Ligação geral: estado, telas e inicialização.
import { CLINICA, configEfetiva } from './config.js';
import { criarVazio, validarParaSalvar } from './core/prontuario.js';
import { montarOdontograma } from './ui/odontograma.js';
import { montarPlano, montarEvolucao } from './ui/tabelas.js';
import { montarFormulario, escreverDados, lerDados, atualizarCondicionais } from './ui/form.js';
import { salvarCopia, escolherArquivos, lerArquivo } from './ui/arquivo.js';
import { pastaSuportada, carregarPasta, escolherPasta, aoMudarPasta } from './ui/pasta.js';
import { montarTermo } from './ui/termo.js';
import { renderizarAlertas } from './ui/alertas-ui.js';
import { montarImpressao } from './ui/impressao.js';
import { mostrarEstado } from './ui/estado.js';
import { salvarRascunho, lerRascunho, lerRascunhoEm, limparRascunho, protegerSaida } from './ui/rascunho.js';
import { rascunhoDeOutroPaciente, mensagemRascunhoDeOutro } from './core/rascunho-oferta.js';

let odontogramaUI = null;
let planoUI = null;
let evolucaoUI = null;
let termoUI = null;
let impressaoUI = null;

export const estado = {
  dados: null, perfil: null, db: null, modo: 'arquivo', sujo: false,
  edicoes: 0, // contador de mudanças: detecta edição feita durante um salvamento em andamento
  atualizadoEmAoAbrir: null, // atualizadoEm do documento na nuvem quando foi aberto (null: novo ou de arquivo)
};

let telaPerfis = null;
let equipe = null; // { fb: fb/equipe.js, abrir: ui/tela-equipe.js#abrirEquipe }, carregados com a nuvem
let nuvem = null; // ui/nuvem.js, carregado sob demanda
let pacientesUI = null; // ui/tela-pacientes.js, carregado sob demanda
export const obterNuvem = () => nuvem; // a lista de pacientes usa abrirPaciente/importar

const TELAS = ['tela-perfis', 'tela-pacientes', 'tela-prontuario'];

export function mostrarTela(id) {
  for (const t of TELAS) document.getElementById(t).hidden = t !== id;
}

export function atualizarIndicador() {
  if (estado.sujo) mostrarEstado('sujo');
  else mostrarEstado('');
}

export function marcarSujo() {
  estado.sujo = true;
  estado.edicoes += 1;
  atualizarIndicador();
}

let timerRascunho = null;

function agendarRascunho() {
  clearTimeout(timerRascunho);
  timerRascunho = setTimeout(gravarRascunho, 1000);
}

// O rascunho é único: antes de sobrescrever o de outro paciente, oferece o que estava guardado.
function gravarRascunho() {
  const dados = coletarDados();
  if (estado.modo === 'nuvem'
    && oferecerRascunhoPendente(dados.pacienteId, ' As alterações que você está fazendo agora serão descartadas.')) return;
  salvarRascunho(dados);
}

function aoMudar() {
  marcarSujo();
  atualizarCondicionais();
  renderizarAlertas(document.getElementById('alertas'), coletarDados());
  agendarRascunho();
}

export function coletarDados() {
  const dados = lerDados(estado.dados);
  dados.odontograma = odontogramaUI.ler();
  dados.plano = planoUI.ler();
  dados.evolucao = evolucaoUI.ler();
  dados.termo = termoUI.ler();
  dados.pacienteId = estado.dados.pacienteId;
  dados.versao = estado.dados.versao;
  return dados;
}

export function carregarDados(dados, { atualizadoEm = null } = {}) {
  clearTimeout(timerRascunho);
  nuvem?.sairSomenteLeitura();
  estado.edicoes += 1;
  estado.dados = dados;
  estado.atualizadoEmAoAbrir = atualizadoEm;
  escreverDados(dados);
  odontogramaUI.escrever(dados.odontograma);
  planoUI.escrever(dados.plano);
  evolucaoUI.escrever(dados.evolucao);
  termoUI.escrever(dados.termo);
  atualizarCondicionais();
  renderizarAlertas(document.getElementById('alertas'), coletarDados());
  estado.sujo = false;
  atualizarIndicador();
}

// Após salvar com sucesso: o que está na tela passa a ser a referência e o rascunho some.
// Devolve false (sem tocar em nada) se houve edição depois de `edicoesNoInicio`.
export function marcarSalvo(dados, edicoesNoInicio = estado.edicoes) {
  if (estado.edicoes !== edicoesNoInicio) return false;
  estado.dados = dados;
  estado.sujo = false;
  clearTimeout(timerRascunho);
  limparRascunho();
  return true;
}

export function salvarArquivo() {
  const dados = coletarDados();
  const erro = validarParaSalvar(dados);
  if (erro) {
    alert(erro);
    document.getElementById('f-identificacao-nome')?.focus();
    return;
  }
  salvarCopia(dados);
  // Na nuvem, o arquivo é só uma cópia: a nuvem não foi atualizada, então continua "não salvo" e o rascunho fica.
  if (estado.modo === 'nuvem') return;
  marcarSalvo(dados);
  mostrarEstado('arquivo');
}

// Devolve true se um arquivo foi carregado na tela.
export async function abrirArquivo() {
  const descartou = estado.sujo;
  if (descartou && !confirm('Há alterações não salvas. Descartar e abrir outro arquivo?')) return false;
  const [arquivo] = await escolherArquivos({ multiplos: false });
  if (!arquivo) return false;
  const r = await lerArquivo(arquivo);
  if (!r.ok) {
    alert(r.erro);
    return false;
  }
  // O rascunho só some se o usuário descartou as alterações de propósito; um rascunho deste mesmo
  // paciente é oferecido (aceitar ou recusar), nunca apagado em silêncio.
  if (descartou) limparRascunho();
  carregarDados(r.dados);
  if (!descartou) oferecerRascunho((rasc) => rasc.pacienteId === r.dados.pacienteId);
  return true;
}

// Oferece o rascunho local (uma vez: aceitar ou recusar, o aviso não volta). `aceita(rascunho)` decide
// se este rascunho pertence ao prontuário que acabou de abrir; `atualizadoEm` mantém a referência da nuvem.
function oferecerRascunho(aceita, { atualizadoEm = null } = {}) {
  const rascunho = lerRascunho();
  if (!rascunho || !aceita(rascunho)) return;
  const nome = rascunho.identificacao?.nome?.trim() || 'paciente sem nome';
  if (confirm(`Há um prontuário não salvo de ${nome}. Continuar de onde parou?`)) {
    carregarDados(rascunho, { atualizadoEm });
    marcarSujo();
  } else {
    limparRascunho();
  }
}

// Oferece o rascunho de OUTRO paciente que ficou guardado (aceitar abre o rascunho; recusar o apaga,
// só então o autosalvamento pode sobrescrever). `idEmEdicao`: paciente na tela (null: nenhum).
// Devolve true se o rascunho foi aberto.
function oferecerRascunhoPendente(idEmEdicao, aviso = '') {
  const rascunho = lerRascunho();
  if (!rascunhoDeOutroPaciente(rascunho, idEmEdicao)) return false;
  if (confirm(mensagemRascunhoDeOutro(rascunho, lerRascunhoEm()) + aviso)) {
    carregarDados(rascunho);
    marcarSujo();
    return true;
  }
  limparRascunho();
  return false;
}

export function novoPaciente() {
  const descartou = estado.sujo;
  if (descartou && !confirm('Há alterações não salvas. Descartar e começar um novo paciente?')) return;
  if (descartou) limparRascunho();
  carregarDados(criarVazio(new Date()));
}

function aplicarModo() {
  const nuvem = estado.modo === 'nuvem';
  for (const id of ['btn-pacientes', 'btn-salvar', 'btn-historico', 'btn-importar', 'btn-trocar-perfil']) {
    document.getElementById(id).hidden = !nuvem;
  }
  // Com perfil, "Salvar" já baixa o arquivo e grava no banco: o "Salvar arquivo" só confundiria.
  document.getElementById('btn-salvar-arquivo').hidden = nuvem;
  // No modo arquivo, volta para o login/perfis (só quando há Firebase configurado).
  document.getElementById('btn-entrar-perfil').hidden = nuvem || !configEfetiva();
  const ativo = document.getElementById('perfil-ativo');
  ativo.hidden = !(nuvem && estado.perfil);
  if (!ativo.hidden) {
    ativo.replaceChildren();
    const av = document.createElement('span');
    av.className = 'perfil-avatar perfil-avatar-mini';
    av.style.background = estado.perfil.cor;
    av.setAttribute('aria-hidden', 'true');
    av.textContent = estado.perfil.iniciais;
    ativo.append(av, estado.perfil.nome);
  }
}

// Ponto único de entrada após o login: a primeira tela é a lista de pacientes.
export function entrarNoApp({ perfil, db }) {
  estado.modo = 'nuvem';
  estado.perfil = perfil;
  estado.db = db;
  aplicarModo();
  mostrarTela('tela-pacientes');
  pacientesUI.iniciar(db, { perfil });
  verificarCadastro(db, perfil);
  // Rascunho que ficou de uma sessão anterior: oferecido uma vez, antes de qualquer autosalvamento.
  if (!estado.sujo && oferecerRascunhoPendente(null)) mostrarTela('tela-prontuario');
}

// Confere o próprio cadastro a cada entrada: mostra "Equipe" a administradores e avisa
// quem teve o acesso desativado. Sem internet, segue em frente (as regras do banco decidem).
async function verificarCadastro(db, perfil) {
  let cadastro;
  try {
    cadastro = await equipe?.fb.lerMeuCadastro(db, perfil.email);
  } catch (e) {
    console.warn('Não foi possível conferir o cadastro agora.', e);
    return;
  }
  if (estado.db !== db) return; // trocou de perfil enquanto lia
  const valido = cadastro && cadastro.uid === perfil.uid && cadastro.ativo !== false;
  if (!valido) {
    alert('Seu acesso ao prontuário foi desativado. Fale com o administrador da clínica.');
    trocarPerfil();
    return;
  }
  pacientesUI.mostrarEquipe(cadastro.admin === true);
}

function entrarModoArquivo() {
  mostrarCarregando(false);
  pacientesUI?.parar();
  estado.modo = 'arquivo';
  estado.perfil = null;
  estado.db = null;
  aplicarModo();
  mostrarTela('tela-prontuario');
  if (!estado.sujo) oferecerRascunho(() => true);
}

// Esvazia o paciente aberto na memória: quem entrar depois não herda nada. O rascunho do
// localStorage só é apagado quando o usuário descartou as alterações de propósito.
function limparPacienteAberto({ descartarRascunho = false } = {}) {
  if (descartarRascunho) limparRascunho();
  carregarDados(criarVazio(new Date()));
}

function trocarPerfil() {
  const descartou = estado.sujo;
  if (descartou && !confirm('Há alterações não salvas. Trocar de perfil mesmo assim?')) return;
  pacientesUI?.parar();
  estado.perfil = null;
  estado.db = null;
  limparPacienteAberto({ descartarRascunho: descartou });
  telaPerfis.mostrarPerfis();
}

// Sai do modo arquivo para a tela de login/perfis.
function entrarComPerfil() {
  const descartou = estado.sujo;
  if (descartou && !confirm('Há alterações não salvas. Entrar com um perfil mesmo assim?')) return;
  abandonouEntrada = false;
  limparPacienteAberto({ descartarRascunho: descartou });
  if (telaPerfis) {
    mostrarTela(null);
    telaPerfis.iniciar();
  } else {
    iniciarEntrada();
  }
}

function voltarParaLista() {
  if (estado.sujo) {
    if (!confirm('Há alterações não salvas. Voltar à lista mesmo assim?')) return;
    limparPacienteAberto({ descartarRascunho: true });
  }
  mostrarTela('tela-pacientes');
  pacientesUI.focar();
}

let abrindo = false;

async function abrirDaLista(id) {
  if (abrindo) return;
  const descartou = estado.sujo;
  if (descartou && !confirm('Há alterações não salvas. Descartar e abrir outro paciente?')) return;
  const db = estado.db; // se mudar durante a espera (Trocar perfil), o resultado não é aplicado
  abrindo = true;
  pacientesUI.bloquear(true);
  let r;
  try {
    r = await nuvem.abrirPaciente(id, { aplicar: () => estado.db === db && db !== null });
  } catch (e) {
    console.error(e);
    if (estado.db === db) alert('Não foi possível abrir este paciente.');
    return;
  } finally {
    abrindo = false;
    pacientesUI.bloquear(false);
  }
  if (!r || estado.db !== db) return;
  if (descartou) limparRascunho(); // o usuário descartou as alterações do paciente anterior
  mostrarTela('tela-prontuario');
  oferecerRascunho((rasc) => rasc.pacienteId === id, { atualizadoEm: r.atualizadoEm });
}

function novoDaLista() {
  limparPacienteAberto();
  mostrarTela('tela-prontuario');
  // Rascunho de paciente que ainda não está na lista (nunca salvo na nuvem).
  oferecerRascunho((rasc) => !pacientesUI.conhece(rasc.pacienteId));
  document.getElementById('f-identificacao-nome')?.focus();
}

async function abrirArquivoDaLista() {
  if (await abrirArquivo()) mostrarTela('tela-prontuario');
}

// Texto "Carregando…" enquanto o SDK carrega e o perfil ativa; passados 10 s, oferece o modo arquivo.
const ESPERA_OFERTA_ARQUIVO_MS = 10000;
let abandonouEntrada = false;
let timerOferta = null;

function mostrarCarregando(sim) {
  clearTimeout(timerOferta);
  const caixa = document.getElementById('carregando');
  caixa.hidden = !sim;
  const botao = document.getElementById('btn-carregando-arquivo');
  botao.hidden = true;
  if (sim) timerOferta = setTimeout(() => { botao.hidden = false; }, ESPERA_OFERTA_ARQUIVO_MS);
}

function usarArquivoPorDemora() {
  abandonouEntrada = true; // o que terminar de carregar depois não troca a tela
  entrarModoArquivo();
}

// "Usar sem login" na tela de perfis: mesma regra, um ativar/entrar em andamento não pode voltar à nuvem.
function usarArquivoDaTelaPerfis() {
  abandonouEntrada = true;
  entrarModoArquivo();
}

// Carrega o Firebase sob demanda; qualquer falha (CDN bloqueada, offline) cai no modo arquivo.
async function iniciarEntrada() {
  if (!configEfetiva()) return entrarModoArquivo();
  document.getElementById('btn-carregando-arquivo').addEventListener('click', usarArquivoPorDemora);
  mostrarCarregando(true);
  try {
    return await iniciarEntradaNuvem();
  } finally {
    mostrarCarregando(false);
  }
}

async function iniciarEntradaNuvem() {
  try {
    const [sessao, { criarTelaPerfis }, { criarNuvem }, { montarTelaPacientes }, equipeFb, { abrirEquipe }] = await Promise.all([
      import('./fb/sessao.js'),
      import('./ui/tela-perfis.js'),
      import('./ui/nuvem.js'),
      import('./ui/tela-pacientes.js'),
      import('./fb/equipe.js'),
      import('./ui/tela-equipe.js'),
    ]);
    equipe = { fb: equipeFb, abrir: abrirEquipe };
    nuvem = criarNuvem({ estado, coletarDados, carregarDados, marcarSalvo, marcarSujo, atualizarIndicador });
    pacientesUI = montarTelaPacientes(document.getElementById('tela-pacientes'), {
      aoAbrir: abrirDaLista,
      aoNovo: novoDaLista,
      aoAbrirArquivo: abrirArquivoDaLista,
      aoImportar: () => nuvem.importar(),
      aoTrocarPerfil: trocarPerfil,
      aoEquipe: () => equipe.abrir({ equipe: equipe.fb, db: estado.db, meuEmail: estado.perfil?.email }),
    });
    telaPerfis = criarTelaPerfis({
      sessao,
      aoEntrar: (r) => { if (!abandonouEntrada) entrarNoApp(r); },
      ativa: () => !abandonouEntrada,
      aoUsarArquivo: usarArquivoDaTelaPerfis,
    });
  } catch (e) {
    console.warn('Firebase indisponível; usando o modo arquivo.', e);
    return abandonouEntrada ? undefined : entrarModoArquivo();
  }
  // Ligados mesmo se o usuário já foi para o modo arquivo: "Entrar com perfil" reaproveita esta carga.
  document.getElementById('btn-trocar-perfil').addEventListener('click', trocarPerfil);
  document.getElementById('btn-pacientes').addEventListener('click', voltarParaLista);
  if (abandonouEntrada) return;
  await telaPerfis.iniciar();
}

// Botões no fim da ficha: repetem o Salvar e o Imprimir do topo, com o mesmo estado
// (desabilitado durante o salvamento e na versão somente leitura).
function ligarBotoesDoFim() {
  const $ = (id) => document.getElementById(id);
  const salvarDoTopo = () => ($('btn-salvar').hidden ? $('btn-salvar-arquivo') : $('btn-salvar'));
  const sincronizar = () => { $('btn-salvar-fim').disabled = salvarDoTopo().disabled; };
  const observador = new MutationObserver(sincronizar);
  for (const id of ['btn-salvar', 'btn-salvar-arquivo']) {
    observador.observe($(id), { attributes: true, attributeFilter: ['disabled', 'hidden'] });
  }
  sincronizar();
  $('btn-salvar-fim').addEventListener('click', () => { const b = salvarDoTopo(); if (!b.disabled) b.click(); });
  $('btn-imprimir-fim').addEventListener('click', () => $('btn-imprimir').click());
}

// Botão "Pasta dos arquivos": escolhe/troca a pasta onde o Salvar grava o .json (só Chrome/Edge de computador).
function ligarPasta() {
  const botao = document.getElementById('btn-pasta');
  if (!pastaSuportada()) return;
  botao.hidden = false;
  aoMudarPasta((nome) => {
    botao.textContent = nome ? `Pasta: ${nome}` : 'Pasta dos arquivos';
    botao.title = nome
      ? `Os arquivos .json vão para a pasta "${nome}". Clique para trocar.`
      : 'Escolha uma pasta para os arquivos .json (senão vão para Downloads).';
  });
  botao.addEventListener('click', () => escolherPasta());
  carregarPasta();
}

function montarCabecalho() {
  document.documentElement.style.setProperty('--destaque', CLINICA.corDestaque);
  document.getElementById('clinica-nome').textContent = CLINICA.nome;
  const partes = [CLINICA.endereco, CLINICA.telefone].filter(Boolean);
  document.getElementById('clinica-detalhes').textContent = partes.join(' · ');
  const logo = document.getElementById('clinica-logo');
  if (CLINICA.logoUrl) {
    logo.src = CLINICA.logoUrl;
    logo.hidden = false;
  }
}

// Offline: depois da primeira visita a página abre sem internet (public/sw.js). Não vale em file://.
function registrarServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Sem cache offline:', e));
  });
}

function iniciar() {
  registrarServiceWorker();
  montarCabecalho();
  montarFormulario(document.getElementById('form-secoes'), aoMudar);
  odontogramaUI = montarOdontograma(document.getElementById('odontograma'), aoMudar);
  planoUI = montarPlano(document.getElementById('plano'), aoMudar);
  evolucaoUI = montarEvolucao(document.getElementById('evolucao'), aoMudar, () => estado.perfil?.nome ?? '');
  termoUI = montarTermo(document.getElementById('termo'), aoMudar);
  impressaoUI = montarImpressao({ coletarDados, odontograma: odontogramaUI });
  aplicarModo();
  document.getElementById('btn-novo').addEventListener('click', novoPaciente);
  document.getElementById('btn-entrar-perfil').addEventListener('click', entrarComPerfil);
  document.getElementById('btn-abrir').addEventListener('click', abrirArquivo);
  document.getElementById('btn-imprimir').addEventListener('click', () => impressaoUI.imprimir());
  document.getElementById('btn-salvar-arquivo').addEventListener('click', salvarArquivo);
  ligarBotoesDoFim();
  ligarPasta();
  protegerSaida(() => estado.sujo);
  estado.dados = criarVazio(new Date());
  carregarDados(estado.dados);
  return iniciarEntrada();
}

iniciar();
