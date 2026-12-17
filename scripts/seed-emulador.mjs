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
const autorizados = [
  { email: 'ana@clinica.com', campos: { nome: 'Dra. Ana Souza', cro: 'SP-12345' } },
  { email: 'bia@clinica.com', campos: { nome: 'Bia Recepção' } },
];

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

async function gravarAutorizado(a) {
  const fields = Object.fromEntries(Object.entries(a.campos).map(([k, v]) => [k, { stringValue: v }]));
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
