/**
 * Tipos do "eleicoes-service" — microsserviço Java/Spring Boot dedicado às regras de negócio de
 * eleições, num repositório separado (não confundir com `src/types/eleicao.ts`, o modelo
 * Firestore da feature de Eleições já existente no app — são dois sistemas paralelos, sem
 * relação entre si; ver `src/services/eleicoesServiceApi.ts`).
 */

export type ElectionType = 'TRIBUNO' | 'CONSELHO';

export type ElectionStatus = 'ABERTA' | 'SEGUNDO_TURNO' | 'RESOLVIDA';

export type CandidacyType =
  | 'AUTOCANDIDATURA'
  | 'INDICACAO'
  | 'INDICACAO_EXTRAORDINARIA';

export interface CandidateResponse {
  id: string;
  memberId: string;
  type: CandidacyType;
  nominatedByMemberId: string | null;
  justification: string | null;
  registeredAt: string;
}

export interface DrawRecordResponse {
  tiedCandidateIds: string[];
  triggeredByMemberId: string;
  occurredAt: string;
}

export interface ElectionResponse {
  id: string;
  type: ElectionType;
  polisId: string | null;
  reinoId: string;
  status: ElectionStatus;
  currentRound: 1 | 2;
  currentRoundDeadline: string;
  candidates: CandidateResponse[];
  winnerMemberId: string | null;
  draw: DrawRecordResponse | null;
}

export interface OpenElectionRequest {
  type: ElectionType;
  polisId: string | null;
  reinoId: string;
  openedByMemberId: string;
  /** ISO-8601 Instant (ex.: `new Date(...).toISOString()`). */
  firstRoundDeadline: string;
}

export interface RegisterCandidacyRequest {
  candidateMemberId: string;
  type: CandidacyType;
  nominatedByMemberId?: string | null;
  justification?: string | null;
}

export interface CastVoteRequest {
  voterMemberId: string;
  candidateId: string;
}

export interface TriggerDrawRequest {
  triggeredByMemberId: string;
}

export interface ListElectionsFilters {
  reinoId?: string;
  polisId?: string;
  status?: ElectionStatus;
}

/** Shape de erro uniforme devolvido pela API em toda resposta não-2xx. */
export interface EleicoesServiceErrorBody {
  timestamp: string;
  status: 400 | 401 | 404 | 409;
  erro: string;
}
