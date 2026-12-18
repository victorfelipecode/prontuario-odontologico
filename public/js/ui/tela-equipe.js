// Janela "Equipe": lista quem tem acesso, cadastra pessoas, desativa/reativa e define administradores.
// Recebe o módulo fb/equipe.js já carregado (o app.js nunca importa Firebase diretamente).
import { validarNovoMembro, ordenarEquipe, mensagemErroEquipe } from '../core/equipe.js';

function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...filhos);
  return n;
}

export function abrirEquipe({ equipe, db, meuEmail }) {
  const erro = el('p', { class: 'perfis-erro', role: 'alert' });
  const lista = el('ul', { class: 'equipe-lista', 'aria-label': 'Pessoas com acesso' });
  const status = el('p', { class: 'equipe-status', role: 'status' }, 'Carregando…');

  const nome = el('input', { type: 'text', id: 'eq-nome', required: true, maxlength: '120', autocomplete: 'off' });
  const email = el('input', { type: 'email', id: 'eq-email', required: true, autocomplete: 'off' });
  const cro = el('input', { type: 'text', id: 'eq-cro', autocomplete: 'off' });
  const senha = el('input', { type: 'text', id: 'eq-senha', required: true, minlength: '6', autocomplete: 'new-password' });
  const admin = el('input', { type: 'checkbox', id: 'eq-admin' });
  const cadastrar = el('button', { type: 'submit', class: 'btn btn-prim' }, 'Cadastrar');
  const form = el('form', { class: 'equipe-form' },
    el('h3', {}, 'Cadastrar pessoa'),
    el('label', { for: 'eq-nome' }, 'Nome'), nome,
    el('label', { for: 'eq-email' }, 'E-mail'), email,
    el('label', { for: 'eq-cro' }, 'CRO (dentistas)'), cro,
    el('label', { for: 'eq-senha' }, 'Senha inicial (mínimo 6 caracteres)'), senha,
    el('label', { class: 'equipe-check' }, admin, ' Administrador (pode cadastrar e desativar pessoas)'),
    erro, cadastrar,
  );

  const dlg = el('dialog', { class: 'odo-dialogo equipe-dialogo', 'aria-labelledby': 'equipe-titulo' },
    el('h2', { id: 'equipe-titulo' }, 'Equipe'),
    status, lista, form,
    el('div', { class: 'equipe-rodape' },
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => dlg.close() }, 'Fechar')),
  );
  dlg.addEventListener('close', () => dlg.remove());

  async function recarregar() {
    status.textContent = 'Carregando…';
    try {
      const membros = ordenarEquipe(await equipe.listarEquipe(db));
      lista.replaceChildren(...membros.map(linha));
      status.textContent = `${membros.length} ${membros.length === 1 ? 'pessoa' : 'pessoas'}`;
    } catch (e) {
      console.warn(e);
      status.textContent = mensagemErroEquipe(e);
    }
  }

  function linha(m) {
    const eu = m.email === meuEmail;
    const papel = m.admin ? 'Administrador' : 'Equipe';
    const situacao = m.ativo === false ? 'Desativado' : 'Ativo';
    const info = el('div', { class: 'equipe-info' },
      el('strong', {}, m.nome || m.email, eu ? ' (você)' : ''),
      el('span', {}, m.email + (m.cro ? ` · CRO ${m.cro}` : '')),
      el('span', { class: 'equipe-tags' }, `${papel} · ${situacao}`));
    const acoes = el('div', { class: 'equipe-acoes' });
    if (!eu) {
      acoes.append(
        el('button', {
          type: 'button', class: 'btn btn-sec',
          onclick: () => alterar(m, { ativo: m.ativo === false },
            m.ativo === false ? null : `Desativar o acesso de ${m.nome}? A pessoa não vai mais conseguir abrir o prontuário.`),
        }, m.ativo === false ? 'Reativar' : 'Desativar'),
        el('button', {
          type: 'button', class: 'btn btn-sec',
          onclick: () => alterar(m, { admin: !m.admin }, null),
        }, m.admin ? 'Tirar administrador' : 'Tornar administrador'),
        el('button', {
          type: 'button', class: 'btn btn-sec btn-perigo',
          onclick: () => alterar(m, { removido: true, ativo: false, admin: false },
            `Remover ${m.nome} da equipe? A pessoa perde o acesso e sai da lista. `
            + 'O histórico dos prontuários continua mostrando o que ela salvou. '
            + 'Se ela voltar, é só cadastrar de novo com o mesmo e-mail.'),
        }, 'Remover'),
      );
    }
    return el('li', { class: 'equipe-item' + (m.ativo === false ? ' desativado' : '') }, info, acoes);
  }

  async function alterar(m, campos, pergunta) {
    if (pergunta && !confirm(pergunta)) return;
    try {
      await equipe.alterarMembro(db, m.email, campos);
      await recarregar();
    } catch (e) {
      console.warn(e);
      alert(mensagemErroEquipe(e));
    }
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    erro.textContent = '';
    const r = validarNovoMembro({ nome: nome.value, email: email.value, cro: cro.value, senha: senha.value, admin: admin.checked });
    if (!r.ok) { erro.textContent = r.erro; return; }
    cadastrar.disabled = true;
    try {
      const resultado = await equipe.cadastrarMembro(db, r.membro, meuEmail);
      const aviso = resultado === 'restaurado'
        ? `${r.membro.nome} voltou para a equipe com a conta antiga. A senha inicial digitada não foi usada: `
          + 'a pessoa entra com a senha que já tinha ou usa "Esqueci minha senha" na tela de entrada.'
        : `${r.membro.nome} foi cadastrada(o). Passe o e-mail e a senha inicial para a pessoa; `
          + 'ela entra em "Adicionar perfil" e pode trocar a senha em "Esqueci minha senha".';
      form.reset();
      erro.textContent = '';
      alert(aviso);
      await recarregar();
    } catch (e) {
      console.warn(e);
      erro.textContent = mensagemErroEquipe(e);
    } finally {
      cadastrar.disabled = false;
    }
  });

  document.body.append(dlg);
  dlg.showModal();
  recarregar();
}
