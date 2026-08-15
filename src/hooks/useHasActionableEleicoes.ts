import { auth } from '../services/firebase';
import { useEleicoesForCountry } from './useEleicoes';
import { hasActionableEleicao } from '../utils/eleicaoEligibility';
import type { UserProfile } from '../types/userProfile';

/** Existe alguma eleição aberta em que este usuário pode votar ou se candidatar agora? Usado pro badge/glow da navbar. */
export function useHasActionableEleicoes(userData: UserProfile | null): boolean {
  const { eleicoes } = useEleicoesForCountry(userData?.countryCode);
  const uid = auth.currentUser?.uid;
  return eleicoes.some((eleicao) => hasActionableEleicao(eleicao, userData, uid));
}
