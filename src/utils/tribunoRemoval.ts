import type { TribunoRemoval, TribunoRemovalGround } from '../types/tribunoRemoval';

export const MIN_TRIBUNO_REMOVAL_REASON = 10;
export const MAX_TRIBUNO_REMOVAL_REASON = 2000;
export const MAX_RESIGNATION_MESSAGE = 1000;

/** Hoje a API só aceita `destituicao`; a não-renovação (aplicada no aniversário do mandato) ainda não existe. */
export const TRIBUNO_REMOVAL_GROUND_LABELS: Record<TribunoRemovalGround, string> = {
  destituicao: 'Destituição',
  nao_renovacao: 'Não-renovação do mandato',
};

export interface TribunoRemovalSummary {
  /** Quantos do roster já votaram (o voto em si é secreto). */
  voted: number;
  total: number;
  /** Votos num mesmo lado que decidem antes do prazo (mais de 50% do roster). */
  majority: number;
  isEligible: boolean;
  alreadyVoted: boolean;
  isTarget: boolean;
}

/** Situação de quem está vendo — espelha a API (`domain/tribunoRemoval.ts`), sem expor voto de ninguém. */
export function tribunoRemovalSummary(
  removal: Pick<TribunoRemoval, 'eligibleVoterUids' | 'votedUids' | 'tribunoUid'>,
  currentUid: string
): TribunoRemovalSummary {
  const roster = removal.eligibleVoterUids ?? [];
  const voted = (removal.votedUids ?? []).filter((uid) => roster.includes(uid));
  return {
    voted: new Set(voted).size,
    total: roster.length,
    majority: Math.floor(roster.length / 2) + 1,
    isEligible: roster.includes(currentUid),
    alreadyVoted: voted.includes(currentUid),
    isTarget: removal.tribunoUid === currentUid,
  };
}

/** Justificativa dentro dos limites da API (mesma regra de `checkProposal`). */
export function isValidRemovalReason(reason: string): boolean {
  const length = reason.trim().length;
  return length >= MIN_TRIBUNO_REMOVAL_REASON && length <= MAX_TRIBUNO_REMOVAL_REASON;
}
