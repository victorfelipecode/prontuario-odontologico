// Monta os documentos de um salvamento na nuvem. Módulo puro.
import { resumoIndice } from './indice.js';

export function montarGravacao(dados, perfil, agoraIso, existente) {
  const prontuario = {
    versao: 1,
    dados,
    criadoEm: existente?.criadoEm ?? agoraIso,
    criadoPor: existente?.criadoPor ?? perfil.nome,
    atualizadoEm: agoraIso,
    atualizadoPor: perfil.nome,
    atualizadoPorUid: perfil.uid,
  };
  const versao = { dados, salvoEm: agoraIso, salvoPor: perfil.nome, salvoPorUid: perfil.uid };
  const entradaIndice = resumoIndice(dados, agoraIso);
  return { prontuario, versao, entradaIndice };
}
