export type NationalMintRequestStatus = 'pending_approval' | 'approved' | 'vetoed';

/**
 * Uma missão pública nacional criada por um Conselheiro, financiada pelo
 * Pote Nacional em vez da carteira pessoal de quem cria. Fica em
 * PENDING_APPROVAL até o Representante do país no Dominatium aprovar
 * (dispara o registro no Ledger) ou vetar (libera a reserva de volta ao Pote).
 */
export interface NationalMintRequest {
  id: string;
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  missionTitle: string;
  missionDescription: string;
  category: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  justification: string;
  status: NationalMintRequestStatus;
  createdAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  vetoReason?: string;
  ledgerTransactionId?: string;
  missionId?: string;
}
