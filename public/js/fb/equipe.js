// Tela Equipe: cadastro de contas e acesso (só administradores; as regras do Firestore garantem).
import { configEfetiva } from '../config.js';
import { documentoMembro } from '../core/equipe.js';
import {
  initializeApp, deleteApp, initializeAuth, inMemoryPersistence, connectAuthEmulator,
  createUserWithEmailAndPassword, deleteUser, signOut,
  doc, getDoc, getDocs, collection, setDoc, updateDoc,
} from './sdk.js';

// Cadastro do próprio usuário (para saber se é administrador e se está ativo).
export async function lerMeuCadastro(db, email) {
  const snap = await getDoc(doc(db, 'autorizados', String(email).toLowerCase()));
  return snap.exists() ? snap.data() : null;
}

export async function listarEquipe(db) {
  const snap = await getDocs(collection(db, 'autorizados'));
  return snap.docs.map((d) => ({ ...d.data(), email: d.data().email ?? d.id }));
}

// Cria a conta numa instância temporária (sem tocar na sessão do administrador) e depois
// grava autorizados/{email} com o uid da conta. Se a gravação falhar, a conta recém-criada
// é apagada, para não sobrar conta sem cadastro.
// Devolve 'criado' ou 'restaurado' (pessoa removida antes, cadastrada de novo com o mesmo e-mail:
// volta com a mesma conta e a senha antiga; pode usar "Esqueci minha senha").
export async function cadastrarMembro(db, membro, criadoPor) {
  const ref = doc(db, 'autorizados', membro.email);
  const existente = await getDoc(ref);
  if (existente.exists()) {
    if (existente.data().removido !== true) throw Object.assign(new Error('ja-na-equipe'), { code: 'ja-na-equipe' });
    await updateDoc(ref, { nome: membro.nome, cro: membro.cro ?? '', admin: Boolean(membro.admin), ativo: true, removido: false });
    return 'restaurado';
  }
  const cfg = configEfetiva();
  if (!cfg) throw new Error('Firebase não configurado.');
  const app = initializeApp(cfg.config, 'cadastro-' + Date.now());
  try {
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    if (cfg.emulador) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    const { user } = await createUserWithEmailAndPassword(auth, membro.email, membro.senha);
    try {
      await setDoc(doc(db, 'autorizados', membro.email),
        documentoMembro(membro, user.uid, criadoPor, new Date().toISOString()));
    } catch (e) {
      await deleteUser(user).catch(() => {});
      throw e;
    }
    await signOut(auth).catch(() => {});
  } finally {
    await deleteApp(app).catch(() => {});
  }
  return 'criado';
}

export async function alterarMembro(db, email, campos) {
  await updateDoc(doc(db, 'autorizados', email), campos);
}
