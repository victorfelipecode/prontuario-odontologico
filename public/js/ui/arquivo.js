// Baixar, escolher e ler arquivos .json de prontuário.
import { serializar, desserializar, nomeArquivo } from '../core/prontuario.js';

export function baixarJson(dados) {
  const blob = new Blob([serializar(dados)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo(dados, new Date());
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
