// Baixar, escolher e ler arquivos .json de prontuário.
import { serializar, desserializar, nomeArquivo } from '../core/prontuario.js';
import { salvarNaPasta, nomeDaPasta } from './pasta.js';

// Cópia em arquivo de cada Salvar: vai para a pasta escolhida (Chrome/Edge de computador)
// ou, se não houver pasta, é baixada como antes. Nunca lança erro.
export async function salvarCopia(dados) {
  const texto = serializar(dados);
  const nome = nomeArquivo(dados, new Date());
  let gravado = null;
  try {
    gravado = await salvarNaPasta(nome, texto, dados.pacienteId);
  } catch (e) {
    console.warn(e);
  }
  if (gravado) {
    avisoRapido(`Arquivo salvo na pasta "${nomeDaPasta()}": ${gravado}`);
    return;
  }
  baixarTexto(texto, nome);
}

function avisoRapido(texto) {
  let el = document.getElementById('aviso-rapido');
  if (!el) {
    el = document.createElement('p');
    el.id = 'aviso-rapido';
    el.className = 'aviso-rapido';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(avisoRapido.timer);
  avisoRapido.timer = setTimeout(() => { el.hidden = true; }, 4000);
}

function baixarTexto(texto, nome) {
  const blob = new Blob([texto], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escolherArquivos({ multiplos = false } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.multiple = multiplos;
    input.hidden = true;
    let resolvido = false;
    const concluir = (lista) => {
      if (resolvido) return;
      resolvido = true;
      input.remove();
      resolve(lista);
    };
    input.addEventListener('change', () => concluir(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => concluir([]));
    // Fallback para navegadores sem evento "cancel": ao voltar o foco, espera um pouco.
    window.addEventListener('focus', () => {
      setTimeout(() => { if (!input.files?.length) concluir([]); }, 1000);
    }, { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

export async function lerArquivo(file) {
  let texto;
  try {
    texto = await file.text();
  } catch {
    return { ok: false, erro: 'Não foi possível ler o arquivo.' };
  }
  return desserializar(texto);
}
