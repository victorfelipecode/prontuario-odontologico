// Regras puras da tela Equipe (testadas em tests/unit/equipe.test.js).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Confere o formulário de cadastro. Devolve { ok: true, membro } ou { ok: false, erro }.
export function validarNovoMembro({ nome, email, cro = '', senha, admin = false }) {
  const n = String(nome ?? '').trim();
  const e = String(email ?? '').trim().toLowerCase();
  const c = String(cro ?? '').trim();
  const s = String(senha ?? '');
  if (!n) return { ok: false, erro: 'Informe o nome.' };
  if (n.length > 120) return { ok: false, erro: 'Nome muito longo (máximo 120 caracteres).' };
  if (!EMAIL_RE.test(e)) return { ok: false, erro: 'Informe um e-mail válido.' };
  if (s.length < 6) return { ok: false, erro: 'A senha inicial precisa ter pelo menos 6 caracteres.' };
  return { ok: true, membro: { nome: n, email: e, cro: c, senha: s, admin: Boolean(admin) } };
}

// Documento gravado em autorizados/{email}: só os campos que as regras aceitam (sem a senha).
export function documentoMembro({ nome, email, cro, admin }, uid, criadoPor, agoraIso) {
  return { email, nome, cro: cro ?? '', uid, admin: Boolean(admin), ativo: true, criadoEm: agoraIso, criadoPor };
}

// Lista para a tela: sem os removidos; ativos primeiro, depois por nome.
export function ordenarEquipe(membros) {
  return membros.filter((m) => m.removido !== true).sort((a, b) =>
    (a.ativo === false) - (b.ativo === false) || String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
}

const MENSAGENS = {
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Use outro e-mail ou peça ao responsável técnico para apagar a conta antiga no Firebase.',
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/weak-password': 'A senha inicial precisa ter pelo menos 6 caracteres.',
  'auth/operation-not-allowed': 'A criação de contas está desligada no Firebase. Veja docs/publicacao.md.',
  'auth/admin-restricted-operation': 'A criação de contas está desligada no Firebase. Veja docs/publicacao.md.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  'permission-denied': 'Você não tem permissão para alterar a equipe.',
  'ja-na-equipe': 'Este e-mail já está na equipe (veja a lista acima).',
};

export function mensagemErroEquipe(e) {
  return MENSAGENS[e?.code] ?? 'Não foi possível concluir. Tente de novo.';
}
