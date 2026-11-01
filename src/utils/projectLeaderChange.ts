import type { FormerLeaderFate, ProjectLeaderChange } from '../types/projectLeaderChange';

/** Rótulos do destino de quem deixa a liderança. */
export const FORMER_LEADER_FATE_LABELS: Record<FormerLeaderFate, string> = {
  contributor: 'Continua como contribuidor',
  partner: 'Continua como sócio',
  removed: 'Sai do projeto',
};

export interface LeaderChangeSummary {
  yes: number;
  no: number;
  /** Votos "sim" necessários (maioria simples do roster). */
  majority: number;
  isEligible: boolean;
  alreadyVoted: boolean;
}

/** Placar e situação de quem está vendo — espelha a apuração da API (`tallyLeaderChange`). */
export function leaderChangeSummary(
  change: Pick<ProjectLeaderChange, 'eligibleVoterUids' | 'votes'>,
  currentUid: string
): LeaderChangeSummary {
  const roster = change.eligibleVoterUids ?? [];
  const counted = Object.entries(change.votes ?? {}).filter(([uid]) => roster.includes(uid));
  return {
    yes: counted.filter(([, vote]) => vote === 'sim').length,
    no: counted.filter(([, vote]) => vote === 'nao').length,
    majority: Math.floor(roster.length / 2) + 1,
    isEligible: roster.includes(currentUid),
    alreadyVoted: Boolean(change.votes?.[currentUid]),
  };
}
