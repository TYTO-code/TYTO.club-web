export type NationalMintRequestStatus = 'pending_approval' | 'approved' | 'vetoed';

/** `'mission'` (padrão) é a missão nacional já existente; `'marketplace_purchase'` é uma compra do
 * Marketplace paga com o Pote Nacional (ver `docs/DOMINATIUM.md` e `docs/MARKETPLACE.md`). */
export type NationalMintRequestKind = 'mission' | 'marketplace_purchase';

/**
 * Uma missão pública nacional criada por um Conselheiro, financiada pelo
 * Pote Nacional em vez da carteira pessoal de quem cria — OU uma compra do
 * Marketplace paga com o Pote (`kind === 'marketplace_purchase'`, reusando
 * exatamente os mesmos campos: `missionTitle`/`missionDescription` viram o
 * nome/descrição do item comprado). Fica em PENDING_APPROVAL até o
 * Representante do país no Dominatium aprovar (dispara o registro no Ledger)
 * ou vetar (libera a reserva de volta ao Pote).
 */
export interface NationalMintRequest {
  id: string;
  kind?: NationalMintRequestKind;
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
  /** Só presentes quando `kind === 'marketplace_purchase'`. */
  listingId?: string;
  sellerId?: string;
  sellerName?: string;
}
