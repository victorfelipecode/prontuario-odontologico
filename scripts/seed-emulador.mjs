// Popula os emuladores locais (Auth 9099, Firestore 8080) com dados FICTÍCIOS de teste.
// Uso: npx firebase emulators:start --only auth,firestore,hosting --project demo-clinica-exemplo
//      npm run seed
const PROJETO = 'demo-clinica-exemplo';
const AUTH = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`;
const FS = `http://127.0.0.1:8080/v1/projects/${PROJETO}/databases/(default)/documents`;

const usuarios = [
  { email: 'ana@clinica.com', senha: 'senha123', nome: 'Dra. Ana Souza' },
  { email: 'bia@clinica.com', senha: 'senha123', nome: 'Bia Recepção' },
  { email: 'intruso@x.com', senha: 'senha123', nome: 'Intruso' },
];
// Ana é administradora (vê o botão "Equipe"); Bia é da equipe. O uid vem da conta criada no Auth.
const autorizados = [
  { email: 'ana@clinica.com', campos: { nome: 'Dra. Ana Souza', cro: 'SP-12345', admin: true } },
  { email: 'bia@clinica.com', campos: { nome: 'Bia Recepção', cro: '', admin: false } },
];
const LOGIN = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key';

async function criarUsuario(u) {
  const r = await fetch(AUTH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: u.email, password: u.senha, displayName: u.nome, returnSecureToken: false }),
  });
  const corpo = await r.json();
  if (r.ok) return 'criado';
  if (corpo.error?.message === 'EMAIL_EXISTS') return 'já existia';
  throw new Error(`Auth ${u.email}: ${JSON.stringify(corpo)}`);
}

async function uidDe(email) {
  const u = usuarios.find((x) => x.email === email);
  const r = await fetch(LOGIN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: u.email, password: u.senha, returnSecureToken: true }),
  });
  const corpo = await r.json();
  if (!r.ok) throw new Error(`Login ${email}: ${JSON.stringify(corpo)}`);
  return corpo.localId;
}

const valor = (v) => (typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v });

async function gravarAutorizado(a) {
  const doc = {
    email: a.email, ...a.campos, uid: await uidDe(a.email), ativo: true,
    criadoEm: new Date().toISOString(), criadoPor: 'seed',
  };
  const fields = Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, valor(v)]));
  const r = await fetch(`${FS}/autorizados/${encodeURIComponent(a.email)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error(`Firestore ${a.email}: ${await r.text()}`);
}

try {
  for (const u of usuarios) console.log(`auth ${u.email}: ${await criarUsuario(u)}`);
  for (const a of autorizados) { await gravarAutorizado(a); console.log(`autorizados/${a.email}: ok`); }
} catch (e) {
  console.error('Falha (os emuladores estão rodando?):', e.message);
  process.exit(1);
}
