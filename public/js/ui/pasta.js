// Pasta dos prontuários: no Chrome/Edge de computador, o Salvar grava o .json direto numa
// pasta escolhida pela pessoa (API File System Access). A permissão vale só para este site.
// Onde a API não existe (celular, Safari, Firefox) ou algo falha, o arquivo é baixado como antes.
import { nomeAlternativo, mesmoPaciente } from '../core/pasta.js';

const BANCO = 'prontuario-pasta';
const LOJA = 'kv';
const CHAVE = 'pasta';
const RECUSOU = 'prontuario.pasta.recusou'; // localStorage: não perguntar de novo a cada Salvar

let pasta = null; // FileSystemDirectoryHandle em memória
const ouvintes = new Set();

export const pastaSuportada = () => typeof window.showDirectoryPicker === 'function' && window.isSecureContext;
export const nomeDaPasta = () => pasta?.name ?? null;
export function aoMudarPasta(fn) { ouvintes.add(fn); }
const avisar = () => { for (const fn of ouvintes) fn(nomeDaPasta()); };

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(BANCO, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function guardar(valor) {
  const db = await abrirBanco();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(LOJA, 'readwrite');
      tx.objectStore(LOJA).put(valor, CHAVE);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function ler() {
  const db = await abrirBanco();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction(LOJA).objectStore(LOJA).get(CHAVE);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

// Chamado ao abrir a página: recupera a pasta lembrada (sem pedir permissão ainda).
export async function carregarPasta() {
  if (!pastaSuportada()) return;
  try {
    pasta = await ler();
  } catch (e) {
    console.warn('Não foi possível ler a pasta guardada.', e);
  }
  avisar();
}

// Abre o seletor de pasta. Devolve true se uma pasta foi escolhida.
export async function escolherPasta() {
  if (!pastaSuportada()) return false;
  let escolhida;
  try {
    escolhida = await window.showDirectoryPicker({ id: 'prontuarios', mode: 'readwrite', startIn: 'documents' });
  } catch {
    return false; // cancelou
  }
  pasta = escolhida;
  localStorage.removeItem(RECUSOU);
  try {
    await guardar(escolhida);
  } catch (e) {
    console.warn('Não foi possível lembrar a pasta (vale só até fechar a página).', e);
  }
  avisar();
  return true;
}

async function temPermissao(h) {
  const opcoes = { mode: 'readwrite' };
  if ((await h.queryPermission?.(opcoes)) === 'granted') return true;
  return (await h.requestPermission?.(opcoes)) === 'granted';
}

async function gravar(h, nomeBase, texto, pacienteId) {
  for (let n = 1; n < 100; n++) {
    const nome = nomeAlternativo(nomeBase, n);
    let existente = null;
    try {
      existente = await h.getFileHandle(nome);
    } catch {
      existente = null; // não existe: pode criar
    }
    if (existente && !mesmoPaciente(await (await existente.getFile()).text(), pacienteId)) continue;
    const arquivo = existente ?? await h.getFileHandle(nome, { create: true });
    const w = await arquivo.createWritable();
    await w.write(texto);
    await w.close();
    return nome;
  }
  throw new Error('Nomes de arquivo esgotados.');
}

// Tenta gravar na pasta. Devolve o nome gravado, ou null para o chamador baixar o arquivo.
// Precisa ser chamado direto do clique em Salvar (o navegador exige um clique para pedir permissão).
export async function salvarNaPasta(nomeBase, texto, pacienteId) {
  if (!pastaSuportada()) return null;
  if (!pasta) {
    if (localStorage.getItem(RECUSOU)) return null;
    const quer = confirm('Escolher uma pasta para guardar os arquivos dos prontuários?\n\n'
      + 'OK: escolha ou crie a pasta (ex.: "Prontuários"). Os próximos arquivos vão direto para ela.\n'
      + 'Cancelar: continuar baixando em Downloads (dá para escolher depois em "Pasta dos arquivos").');
    if (!quer) {
      localStorage.setItem(RECUSOU, '1');
      return null;
    }
    if (!(await escolherPasta())) return null;
  }
  try {
    if (!(await temPermissao(pasta))) return null;
    return await gravar(pasta, nomeBase, texto, pacienteId);
  } catch (e) {
    console.warn('Não foi possível gravar na pasta; o arquivo será baixado.', e);
    return null;
  }
}
