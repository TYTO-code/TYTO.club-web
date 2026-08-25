import { isEligibleForTribuno, isEligibleForConselho } from './tierValidation';
import type { Eleicao } from '../types/eleicao';
import type { UserProfile } from '../types/userProfile';

/**
 * Só heurística de UI (mostrar/esconder botão de votar, candidatar-se, o
 * glow do badge) — a autorização real agora é enforçada pela API externa de
 * eleições (`electionService.ts`); uma chamada pode ser recusada mesmo que
 * estas funções retornem `true`, se o estado no servidor já tiver mudado.
 */

/** Pode votar agora: está no roster congelado, não é candidato (impedimento), ainda não votou neste
 * turno, e já existe pelo menos um candidato pra votar — sem isso a tela não tem nenhum botão de
 * voto pra mostrar, então não conta como "acionável" pro glow da navbar (`useHasActionableEleicoes`). */
export function canVoteInEleicao(eleicao: Eleicao, uid?: string | null): boolean {
  if (!uid) return false;
  if (eleicao.status !== 'candidatura_votacao' && eleicao.status !== 'segundo_turno') return false;
  if (!eleicao.eligibleVoterUids.includes(uid)) return false;
  if (eleicao.candidates?.[uid]) return false;

  const candidatePool = eleicao.round === 1 ? Object.keys(eleicao.candidates ?? {}) : (eleicao.round2CandidateUids ?? []);
  if (candidatePool.length === 0) return false;

  const votes = eleicao.round === 1 ? eleicao.votesRound1 : eleicao.votesRound2;
  return !votes?.[uid];
}

/** Pode se autocandidatar agora: turno de candidatura aberto, ainda não é candidato, elegível pela Polis/país + tier. */
export function canSelfCandidateInEleicao(eleicao: Eleicao, userData?: UserProfile | null, uid?: string | null): boolean {
  if (!uid || !userData) return false;
  if (eleicao.status !== 'candidatura_votacao') return false;
  if (eleicao.candidates?.[uid]) return false;

  if (eleicao.type === 'tribuno') {
    return userData.polisId === eleicao.polisId && isEligibleForTribuno(userData.tier ?? '');
  }
  if (eleicao.type === 'rex') {
    // Eleição do Rex (Carta, Art. II): só entre os próprios Conselheiros em exercício.
    return userData.countryCode === eleicao.countryCode && userData.conselheiro === true;
  }
  return userData.countryCode === eleicao.countryCode && userData.conselheiro !== true && isEligibleForConselho(userData.tier ?? '');
}

/** Existe algo pra este usuário fazer nesta eleição agora (votar ou se candidatar)? */
export function hasActionableEleicao(eleicao: Eleicao, userData?: UserProfile | null, uid?: string | null): boolean {
  return canVoteInEleicao(eleicao, uid) || canSelfCandidateInEleicao(eleicao, userData, uid);
}
