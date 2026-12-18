// Telas de entrada: login e "Quem está usando?".
// Recebe o módulo fb/sessao.js já carregado; não importa Firebase diretamente.

const MENSAGENS_AUTH = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/too-many-requests': 'Muitas tentativas. Tente novamente em alguns minutos.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
};

export function mensagemDeErro(e) {
  if (e?.name === 'SemAcesso') return e.message;
  return MENSAGENS_AUTH[e?.code] ?? 'Não foi possível entrar.';
}

function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...filhos);
  return n;
}

// opcoes: { sessao, aoEntrar({ perfil, db }), aoUsarArquivo(), ativa() }
// ativa() = false: o usuário já escolheu outro caminho (modo arquivo); nenhuma tela daqui deve aparecer.
export function criarTelaPerfis({ sessao, aoEntrar, aoUsarArquivo, ativa = () => true }) {
  const raiz = document.getElementById('tela-perfis');
  const repo = sessao.perfisRepo;

  function mostrar(...filhos) {
    if (!ativa()) return;
    raiz.replaceChildren(el('div', { class: 'perfis-caixa' }, ...filhos));
    raiz.hidden = false;
    for (const id of ['tela-pacientes', 'tela-prontuario']) document.getElementById(id).hidden = true;
  }

  async function concluir(promessa, { erroEl, botoes }) {
    erroEl.textContent = '';
    for (const b of botoes) b.disabled = true;
    try {
      const r = await promessa();
      if (!ativa()) return;
      raiz.hidden = true;
      for (const i of raiz.querySelectorAll('input[type=password]')) i.value = ''; // a senha não fica no campo
      aoEntrar(r);
    } catch (e) {
      if (!ativa()) return;
      if (e.message === 'SESSAO_EXPIRADA') return mostrarPerfis();
      erroEl.textContent = mensagemDeErro(e);
      for (const b of botoes) b.disabled = false;
    }
  }

  // perfilExpirado: perfil existente que precisa só da senha.
  function mostrarLogin(perfilExpirado = null) {
    const erro = el('p', { class: 'perfis-erro', role: 'alert' });
    const email = el('input', {
      type: 'email', id: 'login-email', name: 'email', autocomplete: 'username', required: true,
      readonly: Boolean(perfilExpirado), value: perfilExpirado?.email ?? '',
    });
    const senha = el('input', { type: 'password', id: 'login-senha', name: 'senha', autocomplete: 'current-password', required: true });
    const entrar = el('button', { type: 'submit', class: 'btn btn-prim', id: 'btn-entrar' }, 'Entrar');
    const arquivo = el('button', { type: 'button', class: 'btn-link', id: 'btn-modo-arquivo', onclick: aoUsarArquivo }, 'Usar sem login (modo arquivo)');
    const esqueci = el('button', {
      type: 'button', class: 'btn-link', id: 'btn-esqueci-senha',
      onclick: async () => {
        const alvo = email.value.trim();
        if (!alvo) { erro.textContent = 'Digite seu e-mail acima e clique de novo em "Esqueci minha senha".'; email.focus(); return; }
        try {
          await sessao.redefinirSenha(alvo);
          erro.textContent = `Se o e-mail ${alvo} tiver conta, chegará um link para criar uma senha nova. Veja também a caixa de spam.`;
        } catch (e) {
          erro.textContent = mensagemDeErro(e);
        }
      },
    }, 'Esqueci minha senha');
    const extras = [esqueci, arquivo];
    if (repo.listar().length > 0) {
      extras.unshift(el('button', { type: 'button', class: 'btn-link', id: 'btn-voltar-perfis', onclick: () => mostrarPerfis() }, 'Voltar'));
    }
    const form = el('form', { class: 'perfis-form' },
      el('label', { for: 'login-email' }, 'E-mail'), email,
      el('label', { for: 'login-senha' }, 'Senha'), senha,
      erro, entrar,
    );
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      concluir(async () => sessao.ativar((await sessao.entrar(email.value, senha.value)).uid), { erroEl: erro, botoes: [entrar] });
    });
    mostrar(
      el('h1', {}, perfilExpirado ? `Entrar novamente, ${perfilExpirado.nome}` : 'Entrar'),
      el('p', { class: 'perfis-sub' }, perfilExpirado ? 'A sessão deste perfil terminou. Digite a senha.' : 'Prontuário — Clínica Exemplo'),
      form,
      el('div', { class: 'perfis-extras' }, ...extras),
    );
    (perfilExpirado ? senha : email).focus();
  }

  function cartao(p, erro) {
    const avatar = el('span', { class: 'perfil-avatar', style: `background:${p.cor}`, 'aria-hidden': 'true' }, p.iniciais);
    const nome = el('span', { class: 'perfil-nome' }, p.nome);
    const dica = p.expirado ? el('span', { class: 'perfil-dica' }, 'entrar novamente') : null;
    const botao = el('button', {
      type: 'button', class: 'perfil-botao', 'data-uid': p.uid,
      onclick: () => (p.expirado ? mostrarLogin(p) : concluir(() => sessao.ativar(p.uid), { erroEl: erro, botoes: [botao] })),
    }, avatar, nome, ...(dica ? [dica] : []));
    const remover = el('button', {
      type: 'button', class: 'btn-link perfil-remover',
      onclick: async () => {
        if (!confirm(`Remover o perfil de ${p.nome} deste aparelho? Será preciso digitar a senha de novo.`)) return;
        try {
          const r = await sessao.removerDoAparelho(p.uid);
          if (r && r.cacheLimpo === false) {
            alert('Não foi possível apagar os dados guardados neste aparelho. Feche as outras abas do prontuário e tente remover de novo.');
          }
        } catch (e) { console.warn(e); }
        mostrarPerfis();
      },
    }, 'Remover deste aparelho');
    const menu = el('details', { class: 'perfil-menu' }, el('summary', { 'aria-label': `Opções de ${p.nome}` }, '⋯'), remover);
    return el('li', { class: 'perfil-item' + (p.expirado ? ' expirado' : '') }, botao, menu);
  }

  function mostrarPerfis(mensagem = '') {
    const erro = el('p', { class: 'perfis-erro', role: 'alert' }, mensagem);
    const lista = el('ul', { class: 'perfis-lista' }, ...repo.listar().map((p) => cartao(p, erro)));
    mostrar(
      el('h1', {}, 'Quem está usando?'),
      lista,
      erro,
      el('div', { class: 'perfis-extras' },
        el('button', { type: 'button', class: 'btn btn-sec', id: 'btn-add-perfil', onclick: () => mostrarLogin() }, '+ Adicionar perfil'),
        el('button', { type: 'button', class: 'btn-link', id: 'btn-modo-arquivo', onclick: aoUsarArquivo }, 'Usar sem login (modo arquivo)'),
      ),
    );
  }

  // Decide a primeira tela ao abrir o app.
  async function iniciar() {
    const perfis = repo.listar();
    if (perfis.length === 0) return mostrarLogin();
    if (perfis.length === 1 && !perfis[0].expirado) {
      try {
        const r = await sessao.ativar(perfis[0].uid);
        if (!ativa()) return;
        raiz.hidden = true;
        return aoEntrar(r);
      } catch (e) {
        if (!ativa()) return;
        return mostrarPerfis(e.message === 'SESSAO_EXPIRADA' ? '' : 'Não foi possível entrar.');
      }
    }
    return mostrarPerfis();
  }

  return { iniciar, mostrarPerfis, mostrarLogin };
}
