import { auth } from '../services/firebase';
import { useEleicoesForCountry } from './useEleicoes';
import { useEleicoesApiList } from './useEleicaoApi';
import { hasActionableEleicao } from '../utils/eleicaoEligibility';
import type { UserProfile } from '../types/userProfile';

/**
 * Existe alguma eleição aberta em que este usuário pode votar ou se candidatar agora? Usado
 * pro badge/glow da navbar.
 *
 * Cobre duas fontes: as eleições legadas no Firestore (Rex, e voto popular de vacância total
 * do Conselho — sem equivalente no eleicoes-service) e as eleições de Tribuno/Conselho via
 * eleicoes-service. A API não devolve o roster de votantes elegíveis, então pro caso REST o
 * critério é mais permissivo (qualquer eleição não resolvida em que o usuário ainda não é
 * candidato no turno atual) — pode acender o glow pra quem na prática não pode votar/candidatar
 * ainda; a tela de Eleições é quem trata o 409 com mensagem amigável se isso acontecer.
 */
export function useHasActionableEleicoes(userData: UserProfile | null): boolean {
  const { eleicoes } = useEleicoesForCountry(userData?.countryCode);
  const { elections } = useEleicoesApiList({ reinoId: userData?.countryCode });
  const uid = auth.currentUser?.uid;

  const legacyActionable = eleicoes.some((eleicao) => hasActionableEleicao(eleicao, userData, uid));
  const apiActionable = elections.some(
    (election) => election.status !== 'RESOLVIDA' && !election.candidates.some((c) => c.memberId === uid)
  );

  return legacyActionable || apiActionable;
}
