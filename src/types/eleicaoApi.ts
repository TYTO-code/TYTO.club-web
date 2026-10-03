/**
 * Contrato do eleicoes-service (backend Spring Boot externo, fora deste repositório) que
 * fornece as regras de eleição de Tribuno e Conselho Régio. Enums e formatos batem
 * exatamente (strings case-sensitive) com o contrato fornecido pelo time de backend — não
 * confundir com `types/eleicao.ts`, que é o sistema legado (Firestore) ainda usado só para
 * Rex e para o voto popular de vacância total do Conselho (sem equivalente nesta API).
 */

export type ElectionType = 'TRIBUNO' | 'CONSELHO';

export type ElectionStatus = 'ABERTA' | 'SEGUNDO_TURNO' | 'RESOLVIDA';

export type CandidacyType =
  | 'AUTOCANDIDATURA'
  | 'INDICACAO'
  | 'INDICACAO_EXTRAORDINARIA';

export interface ElectionCandidateResponse {
  id: string;
  memberId: string;
  type: CandidacyType;
  nominatedByMemberId: string | null;
  justification: string | null;
  registeredAt: string;
}

export interface ElectionDraw {
  tiedCandidateIds: string[];
}

export interface ElectionResponse {
  id: string;
  type: ElectionType;
  polisId: string | null;
  reinoId: string;
  status: ElectionStatus;
  currentRound: number;
  currentRoundDeadline: string;
  candidates: ElectionCandidateResponse[];
  winnerMemberId: string | null;
  draw: ElectionDraw | null;
}

export interface OpenElectionInput {
  type: ElectionType;
  polisId?: string | null;
  reinoId: string;
  openedByMemberId: string;
  firstRoundDeadline: string;
}

export interface RegisterCandidacyInput {
  candidateMemberId: string;
  type: CandidacyType;
  nominatedByMemberId?: string | null;
  justification?: string | null;
}

export interface CastVoteInput {
  voterMemberId: string;
  candidateId: string;
}

export interface TriggerDrawInput {
  triggeredByMemberId: string;
}

export interface ListElectionsFilters {
  reinoId?: string;
  polisId?: string;
  status?: ElectionStatus;
}

export interface ElectionApiErrorBody {
  timestamp: string;
  status: number;
  erro: string;
}
