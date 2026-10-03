export type EleicaoType = 'tribuno' | 'conselho' | 'rex';

export type EleicaoStatus =
  | 'candidatura_votacao'
  | 'segundo_turno'
  | 'resolvida'
  | 'empate_pendente_sorteio'
  | 'aguardando_ratificacao';

export const ABSTENCAO = 'abster-se' as const;

export interface EleicaoCandidate {
  uid: string;
  name: string;
  tier: string;
  nominatedByUid?: string | null;
  nominatedByName?: string | null;
  registeredAt?: unknown;
}

export interface EleicaoResolution {
  winnerUid: string;
  winnerName: string;
  decidedBy: 'round1_majority' | 'round1_plurality' | 'round2' | 'draw';
}

export interface Eleicao {
  id: string;
  type: EleicaoType;
  countryCode: string;
  polisId?: string | null;
  polisName?: string | null;
  status: EleicaoStatus;
  round: 1 | 2;
  openedByUid: string;
  openedByName: string;
  openedAt?: unknown;
  closesAt: unknown;
  eligibleVoterUids: string[];
  candidates: Record<string, EleicaoCandidate>;
  votesRound1: Record<string, string>;
  votesRound2?: Record<string, string>;
  round2CandidateUids?: string[];
  tiedCandidateUids?: string[];
  resolution?: EleicaoResolution;
  resolvedAt?: unknown;
  resolvedByUid?: string;
  drawnBy?: string;
  drawnAt?: unknown;
  drawSeed?: number;
  createdAt?: unknown;
  /** Vacância total do Conselho (Art. IV) — voto popular direto dos membros, sujeito a ratificação do Dominatium antes da posse. */
  popularVote?: boolean;
  ratifiedByUid?: string;
  ratifiedAt?: unknown;
  ratificationRejectedReason?: string;
}
