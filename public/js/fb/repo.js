// Repositório Firestore: salvar (com versões e índice), carregar, histórico.
import {
  doc, getDoc, getDocFromCache, writeBatch, collection, query, orderBy, limit, getDocs, onSnapshot,
} from './sdk.js';
import { montarGravacao } from '../core/gravacao.js';
import { serializar, desserializar } from '../core/prontuario.js';

const ESPERA_PENDENTE_MS = 4000;
const LIMITE_LEITURA_MS = 10000; // servidor fora do ar com o navegador "online": não prender a tela
const LIMITE_COMMIT_MS = 15000;

function dadosValidos(bruto) {
  const r = desserializar(serializar(bruto));
  if (!r.ok) throw new Error(r.erro);
  return r.dados;
}

function comLimite(promessa, ms) {
  let timer;
  const limite = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('Tempo esgotado ao falar com o banco.')), ms); });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}

// Resolve 'ok' quando o servidor confirma. Se não confirmou em 4 s e o navegador está offline,
// resolve 'pendente' (o commit continua em segundo plano e avisa por aoConfirmar/aoFalhar).
// Online mas sem resposta em 15 s: rejeita (a tela mostra erro; o arquivo já foi baixado).
function confirmarCommit(batch, { aoConfirmar, aoFalhar } = {}) {
  return new Promise((resolve, reject) => {
    let resolvido = false;
    let timer = null;
    const inicio = Date.now();
    const checar = () => {
      if (resolvido) return;
      if (navigator.onLine === false) { resolvido = true; resolve('pendente'); return; }
      if (Date.now() - inicio >= LIMITE_COMMIT_MS) {
        resolvido = true;
        reject(new Error('Tempo esgotado ao gravar no banco.'));
        return;
      }
      timer = setTimeout(checar, 1000);
    };
    timer = setTimeout(checar, ESPERA_PENDENTE_MS);
    batch.commit().then(() => {
      clearTimeout(timer);
      if (!resolvido) { resolvido = true; resolve('ok'); } else aoConfirmar?.();
    }, (e) => {
      clearTimeout(timer);
      if (!resolvido) { resolvido = true; reject(e); } else aoFalhar?.(e);
    });
  });
}

// Leitura do documento atual. Offline (ou "unavailable") cai para o cache; sem cache, segue como
// documento novo (sem checar conflito) e a escrita entra na fila do SDK.
async function lerExistente(ref) {
  try {
    return await comLimite(getDoc(ref), LIMITE_LEITURA_MS);
  } catch (e) {
    if (e?.code !== 'unavailable' && navigator.onLine !== false) throw e;
    try {
      return await getDocFromCache(ref);
    } catch {
      return null;
    }
  }
}

async function gravar(db, dados, perfil, { agoraIso, aoConfirmar, aoFalhar, aoLer } = {}, verificar) {
  const iso = agoraIso ?? new Date().toISOString();
  const id = dados.pacienteId;
  const ref = doc(db, 'pacientes', id);
  const snap = await lerExistente(ref);
  const existente = snap?.exists() ? snap.data() : null;
  aoLer?.(existente !== null);
  if (verificar && verificar(existente)) return 'conflito';
  const { prontuario, versao, entradaIndice } = montarGravacao(dados, perfil, iso, existente);
  const batch = writeBatch(db);
  batch.set(ref, prontuario);
  batch.set(doc(db, 'pacientes', id, 'versoes', String(Date.parse(iso))), versao);
  batch.set(doc(db, 'indice', 'pacientes'), { lista: { [id]: entradaIndice } }, { merge: true });
  return confirmarCommit(batch, { aoConfirmar, aoFalhar });
}

// opcoes: { agoraIso?, aoConfirmar?, aoFalhar?, aoLer?(existiaAntes) }
export function salvarNuvem(db, dados, perfil, atualizadoEmAoAbrir, opcoes = {}) {
  return gravar(db, dados, perfil, opcoes, (existente) =>
    existente !== null
    && existente.atualizadoEm !== atualizadoEmAoAbrir
    && existente.atualizadoPorUid !== perfil.uid);
}

export function forcarSalvarNuvem(db, dados, perfil, opcoes = {}) {
  return gravar(db, dados, perfil, opcoes, null);
}

export async function carregarPaciente(db, id) {
  const snap = await comLimite(getDoc(doc(db, 'pacientes', id)), LIMITE_LEITURA_MS);
  if (!snap.exists()) throw new Error('Paciente não encontrado.');
  const d = snap.data();
  return { dados: dadosValidos(d.dados), atualizadoEm: d.atualizadoEm ?? null, atualizadoPor: d.atualizadoPor ?? '' };
}

export function observarIndice(db, callback, aoErro) {
  return onSnapshot(
    doc(db, 'indice', 'pacientes'),
    { includeMetadataChanges: true },
    (snap) => callback(snap.exists() ? (snap.data().lista ?? {}) : {}, { doCache: snap.metadata.fromCache }),
    aoErro,
  );
}

export async function listarVersoes(db, id) {
  const q = query(collection(db, 'pacientes', id, 'versoes'), orderBy('salvoEm', 'desc'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, salvoEm: d.data().salvoEm, salvoPor: d.data().salvoPor }));
}

export async function carregarVersao(db, id, versaoId) {
  const snap = await getDoc(doc(db, 'pacientes', id, 'versoes', versaoId));
  if (!snap.exists()) throw new Error('Versão não encontrada.');
  return dadosValidos(snap.data().dados);
}
