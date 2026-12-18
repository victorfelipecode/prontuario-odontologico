// Sessões Firebase: uma instância (app + auth + firestore) por perfil.
// Importado dinamicamente pelo app.js: se o SDK não carregar, o app segue em modo arquivo.
import { configEfetiva } from '../config.js';
import { criarRepositorioPerfis, iniciais, corPara } from '../core/perfis.js';
import {
  initializeApp, deleteApp,
  initializeAuth, browserLocalPersistence, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  connectAuthEmulator,
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  doc, getDoc, terminate, clearIndexedDbPersistence, sendPasswordResetEmail,
} from './sdk.js';

export const perfisRepo = criarRepositorioPerfis(localStorage);

const instancias = new Map();

export function abrirInstancia(uid) {
  const chave = String(uid);
  if (instancias.has(chave)) return instancias.get(chave);
  const cfg = configEfetiva();
  if (!cfg) throw new Error('Firebase não configurado.');
  const app = initializeApp(cfg.config, 'perfil-' + chave);
  const auth = initializeAuth(app, { persistence: browserLocalPersistence });
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (cfg.emulador) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const inst = { app, auth, db };
  instancias.set(chave, inst);
  return inst;
}

async function fecharInstancia(uid, { sair, limparCache = false }) {
  const inst = instancias.get(String(uid));
  if (!inst) return true;
  instancias.delete(String(uid));
  let cacheLimpo = true;
  try {
    if (sair) await signOut(inst.auth);
  } finally {
    if (limparCache) {
      // Apaga do aparelho os dados de saúde em cache deste perfil.
      try {
        await terminate(inst.db);
        await clearIndexedDbPersistence(inst.db);
      } catch (e) {
        cacheLimpo = false;
        console.warn('Não foi possível limpar o cache local do perfil.', e);
      }
    }
    await deleteApp(inst.app);
  }
  return cacheLimpo;
}

const SEM_ACESSO = 'Este e-mail não tem acesso ao prontuário.';
const erroSemAcesso = () => Object.assign(new Error(SEM_ACESSO), { name: 'SemAcesso' });
const erroAcessoDesativado = () => Object.assign(
  new Error('Seu acesso ao prontuário foi desativado. Fale com o administrador da clínica.'), { name: 'SemAcesso' });

// "Esqueci minha senha": o Firebase manda um link para o e-mail. Não revela se o e-mail existe.
export async function redefinirSenha(email) {
  const emailNorm = String(email).trim().toLowerCase();
  const temp = abrirInstancia('senha');
  try {
    await sendPasswordResetEmail(temp.auth, emailNorm);
  } catch (e) {
    if (e?.code !== 'auth/user-not-found') throw e;
  } finally {
    await fecharInstancia('senha', { sair: false }).catch(() => {});
  }
}

export async function entrar(email, senha) {
  const emailNorm = String(email).trim().toLowerCase();
  const temp = abrirInstancia('novo');
  let user;
  let nome;
  try {
    ({ user } = await signInWithEmailAndPassword(temp.auth, emailNorm, senha));
    let snap;
    try {
      snap = await getDoc(doc(temp.db, 'autorizados', emailNorm));
    } catch (e) {
      if (e?.code === 'permission-denied') throw erroSemAcesso();
      throw e;
    }
    if (!snap.exists()) throw erroSemAcesso();
    const membro = snap.data();
    // O cadastro vale só para a conta que o administrador criou (mesmo uid) e enquanto estiver ativo.
    if (membro.uid !== user.uid) throw erroSemAcesso();
    if (membro.ativo === false) throw erroAcessoDesativado();
    nome = membro.nome || emailNorm;
  } catch (e) {
    await fecharInstancia('novo', { sair: true }).catch(() => {});
    throw e;
  }
  const uid = user.uid;
  // A sessão persistida é por nome de app: apaga a temporária e refaz o login em perfil-<uid>.
  await fecharInstancia('novo', { sair: true });
  const inst = abrirInstancia(uid);
  await signInWithEmailAndPassword(inst.auth, emailNorm, senha);
  const perfil = { uid, email: emailNorm, nome, iniciais: iniciais(nome), cor: corPara(uid), expirado: false };
  perfisRepo.adicionar(perfil);
  perfisRepo.definirUltimoAtivo(uid);
  return perfil;
}

export async function ativar(uid) {
  const { auth, db } = abrirInstancia(uid);
  const user = await new Promise((resolve, reject) => {
    const cancelar = onAuthStateChanged(auth, (u) => { cancelar(); resolve(u); }, reject);
  });
  if (user === null) {
    perfisRepo.marcarExpirado(uid, true);
    throw new Error('SESSAO_EXPIRADA');
  }
  perfisRepo.marcarExpirado(uid, false);
  perfisRepo.definirUltimoAtivo(uid);
  const perfil = perfisRepo.listar().find((p) => p.uid === uid);
  return { perfil, db };
}

export async function removerDoAparelho(uid) {
  try {
    abrirInstancia(uid); // garante a instância para que o signOut limpe a sessão persistida
    return { cacheLimpo: await fecharInstancia(uid, { sair: true, limparCache: true }) };
  } finally {
    perfisRepo.remover(uid);
  }
}
