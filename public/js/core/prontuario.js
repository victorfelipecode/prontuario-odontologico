// Criação, (de)serialização e validação do prontuário (sem navegador, sem Firebase).
import { SECOES } from './schema.js';
import { slugNome } from './validacao.js';

export const VERSAO_FORMATO = 1;

const ALFABETO = 'abcdefghijklmnopqrstuvwxyz0123456789';

function dataLocal(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function valorVazio(campo) {
  if (campo.tipo === 'simnao' || campo.tipo === 'normalAlterado') return { resp: '', obs: '' };
  if (campo.tipo === 'escala') return null;
  return '';
}

export function gerarPacienteId(agora) {
  let sufixo = '';
  for (let i = 0; i < 6; i++) sufixo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  return `p_${agora.getTime().toString(36)}_${sufixo}`;
}

export function criarVazio(agora) {
  const dados = { versao: VERSAO_FORMATO, pacienteId: gerarPacienteId(agora) };
  for (const secao of SECOES) {
    dados[secao.id] = {};
    for (const campo of secao.campos) dados[secao.id][campo.id] = valorVazio(campo);
  }
  const hoje = dataLocal(agora);
  dados.identificacao.primeiroAtendimento = hoje;
  dados.odontograma = { decidua: false, dentes: {} };
  dados.plano = [];
  dados.evolucao = [];
  dados.termo = { cidade: '', data: hoje };
  return dados;
}

export function serializar(dados) {
  return JSON.stringify(dados, null, 2);
}

const ERRO_FORMATO = 'Este arquivo não é um arquivo de prontuário válido.';

// Mescla `valor` sobre o modelo `vazio` mantendo sempre o formato do modelo.
function mesclar(vazio, valor) {
  if (ehObjeto(vazio)) {
    if (!ehObjeto(valor)) return vazio;
    const r = { ...vazio };
    for (const [k, v] of Object.entries(valor)) r[k] = k in vazio ? mesclar(vazio[k], v) : v;
    return r;
  }
  if (vazio === null) return valor === null || typeof valor === 'number' ? valor : vazio; // escala
  return typeof valor === typeof vazio ? valor : vazio;
}

export function desserializar(texto, agora = new Date()) {
  let lido;
  try {
    lido = JSON.parse(texto);
  } catch {
    return { ok: false, erro: 'Não foi possível ler o arquivo: ele não é um JSON válido.' };
  }
  if (!ehObjeto(lido)) return { ok: false, erro: ERRO_FORMATO };
  if (lido.versao !== VERSAO_FORMATO) {
    return { ok: false, erro: `Versão ${JSON.stringify(lido.versao) ?? 'desconhecida'} do arquivo não é suportada (esperada: ${VERSAO_FORMATO}).` };
  }
  if (typeof lido.pacienteId !== 'string' || lido.pacienteId.trim() === '') {
    return { ok: false, erro: 'Arquivo de prontuário sem identificador do paciente (pacienteId).' };
  }
  const dados = criarVazio(agora);
  dados.pacienteId = lido.pacienteId;
  for (const [chave, vazio] of Object.entries(dados)) {
    if (chave === 'versao' || chave === 'pacienteId' || !(chave in lido)) continue;
    const valor = lido[chave];
    if (Array.isArray(vazio)) dados[chave] = Array.isArray(valor) ? valor.filter(ehObjeto) : vazio;
    else dados[chave] = mesclar(vazio, valor);
  }
  const dentes = {};
  for (const [k, v] of Object.entries(dados.odontograma.dentes)) {
    if (ehObjeto(v) && typeof v.situacao === 'string') dentes[k] = v;
  }
  dados.odontograma.dentes = dentes;
  return { ok: true, dados };
}

export function validarParaSalvar(dados) {
  const nome = dados?.identificacao?.nome;
  if (typeof nome !== 'string' || nome.trim() === '') return 'Informe o nome do paciente.';
  return null;
}

export function nomeArquivo(dados, agora) {
  return `prontuario_${slugNome(dados.identificacao.nome)}_${dataLocal(agora)}.json`;
}
