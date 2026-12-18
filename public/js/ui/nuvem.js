// Ligação com a nuvem: salvar duplo, histórico (somente leitura/restaurar) e importação em lote.
// Carregado dinamicamente pelo app.js (importa fb/repo.js): se o SDK falhar, o modo arquivo segue.
import { validarParaSalvar } from '../core/prontuario.js';
import { salvarCopia, escolherArquivos, lerArquivo } from './arquivo.js';
import { mostrarEstado } from './estado.js';
import { formatarDataHora } from '../core/rascunho-oferta.js';
import * as repo from '../fb/repo.js';

export { formatarDataHora };

const SELETOR_CAMPOS = '#form-secoes, #odontograma, #plano, #evolucao, #termo';

// ctx: { estado, coletarDados, carregarDados, marcarSalvo, marcarSujo }
export function criarNuvem(ctx) {
  const { estado } = ctx;
  const $ = (id) => document.getElementById(id);
  let somenteLeitura = false;
  let importando = false;

  async function salvar() {
    const dados = ctx.coletarDados();
    const erro = validarParaSalvar(dados);
    if (erro) {
      alert(erro);
      $('f-identificacao-nome')?.focus();
      return;
    }
    salvarCopia(dados); // arquivo primeiro (pasta escolhida ou Downloads); não espera para gravar na nuvem
    mostrarEstado('salvando');
    const edicoes = estado.edicoes;
    const idSalvo = dados.pacienteId;
    // Outro paciente pode ter sido aberto durante o salvamento: então nada da tela é tocado.
    const aindaAberto = () => estado.dados?.pacienteId === idSalvo;
    const botoes = [$('btn-salvar'), $('btn-salvar-arquivo')];
    for (const b of botoes) b.disabled = true;
    // Sair durante o salvamento descartaria o que está sendo gravado: bloqueia até terminar.
    const saidas = [$('btn-pacientes'), $('btn-trocar-perfil')];
    for (const b of saidas) b.disabled = true;
    const agoraIso = new Date().toISOString();
    const opcoes = {
      agoraIso,
      aoConfirmar: () => { if (aindaAberto() && !estado.sujo) mostrarEstado('nuvem'); },
      aoFalhar: () => { if (aindaAberto()) { ctx.marcarSujo(); mostrarEstado('erro'); } },
    };
    try {
      let r = await repo.salvarNuvem(estado.db, dados, estado.perfil, estado.atualizadoEmAoAbrir, opcoes);
      if (r === 'conflito') {
        const atual = await repo.carregarPaciente(estado.db, dados.pacienteId).catch(() => ({}));
        const quem = atual.atualizadoPor || 'outra pessoa';
        const quando = atual.atualizadoEm ? formatarDataHora(atual.atualizadoEm) : 'data desconhecida';
        const msg = `Este prontuário foi alterado por ${quem} em ${quando} depois que você o abriu. `
          + 'Salvar por cima? (a versão anterior fica no histórico)';
        if (!confirm(msg)) {
          if (aindaAberto()) ctx.atualizarIndicador();
          return;
        }
        r = await repo.forcarSalvarNuvem(estado.db, dados, estado.perfil, opcoes);
      }
      if (!aindaAberto()) return;
      estado.atualizadoEmAoAbrir = agoraIso;
      if (ctx.marcarSalvo(dados, edicoes)) mostrarEstado(r === 'pendente' ? 'pendente' : 'nuvem');
      else ctx.atualizarIndicador(); // houve edição durante o salvamento: continua "não salvo"
    } catch (e) {
      console.error('Falha ao salvar na nuvem:', e);
      if (aindaAberto()) mostrarEstado('erro');
    } finally {
      for (const b of botoes) b.disabled = somenteLeitura;
      for (const b of saidas) b.disabled = false;
    }
  }

  // aplicar() (opcional) é checado depois da leitura: false = não toca na tela e devolve null.
  async function abrirPaciente(id, { aplicar = () => true } = {}) {
    const r = await repo.carregarPaciente(estado.db, id);
    if (!aplicar()) return null;
    ctx.carregarDados(r.dados, { atualizadoEm: r.atualizadoEm });
    return r;
  }

  // Importação em lote: não baixa .json; arquivo inválido entra na lista de erros.
  async function importar() {
    if (importando) return;
    const arquivos = await escolherArquivos({ multiplos: true });
    if (!arquivos.length || importando) return;
    // Banco e perfil do início do lote: trocar de perfil no meio não muda onde nem quem grava.
    const db = estado.db;
    const perfil = estado.perfil;
    importando = true;
    const bloqueados = [$('btn-importar'), $('pac-importar'), $('btn-trocar-perfil'), $('btn-trocar-perfil-lista')]
      .filter(Boolean);
    for (const b of bloqueados) b.disabled = true;
    let importados = 0;
    let atualizados = 0;
    const erros = [];
    const gravadoEm = new Map(); // pacienteId -> atualizadoEm gravado pelo lote
    try {
      for (const arq of arquivos) {
        const r = await lerArquivo(arq);
        if (!r.ok || validarParaSalvar(r.dados) || !/^p_[a-z0-9_]+$/.test(r.dados.pacienteId)) {
          erros.push(arq.name);
          continue;
        }
        try {
          const agoraIso = new Date().toISOString();
          await repo.forcarSalvarNuvem(db, r.dados, perfil, {
            agoraIso,
            aoLer: (existia) => { if (existia) atualizados += 1; },
          });
          gravadoEm.set(r.dados.pacienteId, agoraIso);
          importados += 1;
        } catch (e) {
          console.error('Falha ao importar', arq.name, e);
          erros.push(arq.name);
        }
      }
    } finally {
      importando = false;
      for (const b of bloqueados) b.disabled = false;
    }
    let nota = '';
    const aberto = estado.dados?.pacienteId;
    if (estado.db === db && gravadoEm.has(aberto)) {
      // O paciente aberto na tela foi regravado: a referência de conflito do próximo Salvar precisa ser a nova.
      if (estado.sujo) {
        estado.atualizadoEmAoAbrir = gravadoEm.get(aberto);
        nota = '\nO paciente aberto na tela foi atualizado pela importação; ao salvar, valem as alterações que estão na tela.';
      } else {
        try {
          await abrirPaciente(aberto, { aplicar: () => estado.db === db && !estado.sujo && estado.dados?.pacienteId === aberto });
        } catch (e) {
          console.error(e);
        }
      }
    }
    const sufixo = erros.length ? `, ${erros.length} com erro: ${erros.join(', ')}` : '';
    const upd = atualizados ? ` (${atualizados} atualizados)` : '';
    alert(`${importados} importados${upd}${sufixo}${nota}`);
  }

  // --- Somente leitura ---
  function travar(travado) {
    somenteLeitura = travado;
    $('tela-prontuario').classList.toggle('somente-leitura', travado);
    for (const c of document.querySelectorAll(`${SELETOR_CAMPOS}`)) {
      for (const campo of c.querySelectorAll('input, select, textarea, button')) {
        if (travado) {
          if (!campo.disabled) { campo.disabled = true; campo.dataset.roTravado = '1'; }
        } else if (campo.dataset.roTravado) {
          campo.disabled = false;
          delete campo.dataset.roTravado;
        }
      }
    }
    for (const id of ['btn-salvar', 'btn-salvar-arquivo']) $(id).disabled = travado;
    $('faixa-versao').hidden = !travado;
    if (!travado) delete $('faixa-versao').dataset.salvoEm;
  }

  // Chamado pelo app.js sempre que um prontuário é carregado na tela.
  function sairSomenteLeitura() {
    if (somenteLeitura) travar(false);
  }

  function abrirVersaoSomenteLeitura(dados, salvoEm) {
    const atualEm = estado.atualizadoEmAoAbrir;
    ctx.carregarDados(dados, { atualizadoEm: atualEm });
    $('faixa-versao-texto').textContent = `Versão de ${formatarDataHora(salvoEm)} — somente leitura`;
    travar(true);
    $('faixa-versao').dataset.salvoEm = salvoEm; // a impressão usa para indicar a versão
    $('btn-restaurar').onclick = () => {
      const copia = ctx.coletarDados();
      copia.pacienteId = dados.pacienteId;
      ctx.carregarDados(copia, { atualizadoEm: atualEm });
      ctx.marcarSujo();
    };
    $('btn-voltar-atual').onclick = async () => {
      try {
        await abrirPaciente(dados.pacienteId);
      } catch (e) {
        console.error(e);
        alert('Não foi possível carregar a versão atual.');
      }
    };
  }

  async function abrirHistorico() {
    if (!estado.dados?.pacienteId) return;
    if (estado.sujo && !confirm('Há alterações não salvas. Abrir uma versão anterior vai descartá-las. Continuar?')) return;
    const id = estado.dados.pacienteId;
    let versoes;
    try {
      versoes = await repo.listarVersoes(estado.db, id);
    } catch (e) {
      console.error(e);
      alert('Não foi possível carregar o histórico.');
      return;
    }
    if (!versoes.length) {
      alert('Este paciente ainda não tem versões salvas na nuvem.');
      return;
    }
    const dlg = document.createElement('dialog');
    dlg.className = 'odo-dialogo historico-dialogo';
    const titulo = document.createElement('h2');
    titulo.textContent = 'Histórico de versões';
    const encerrar = () => { dlg.close(); dlg.remove(); };
    const lista = document.createElement('ul');
    lista.className = 'historico-lista';
    for (const v of versoes) {
      const li = document.createElement('li');
      const info = document.createElement('span');
      info.textContent = `${formatarDataHora(v.salvoEm)} — ${v.salvoPor}`;
      const abrir = document.createElement('button');
      abrir.type = 'button';
      abrir.className = 'btn btn-sec';
      abrir.textContent = 'Abrir esta versão';
      abrir.addEventListener('click', async () => {
        try {
          const dados = await repo.carregarVersao(estado.db, id, v.id);
          encerrar();
          abrirVersaoSomenteLeitura(dados, v.salvoEm);
        } catch (e) {
          console.error(e);
          alert('Não foi possível abrir esta versão.');
        }
      });
      li.append(info, abrir);
      lista.append(li);
    }
    const fechar = document.createElement('button');
    fechar.type = 'button';
    fechar.className = 'btn btn-sec';
    fechar.textContent = 'Fechar';
    fechar.addEventListener('click', encerrar);
    dlg.append(titulo, lista, fechar);
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  $('btn-salvar').addEventListener('click', salvar);
  $('btn-historico').addEventListener('click', abrirHistorico);
  $('btn-importar').addEventListener('click', importar);

  return { salvar, importar, abrirPaciente, abrirHistorico, sairSomenteLeitura };
}
