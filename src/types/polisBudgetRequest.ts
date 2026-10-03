export type PolisBudgetRequestStatus = 'pending_approval' | 'approved' | 'vetoed';

/**
 * Solicitação do Tribuno de aumento do orçamento da Polis, financiada por
 * transferência do Pote Nacional do próprio país (`docs/ADMINISTRACAO_POLIS.md`
 * Art. 1º §3º). Fica em `pending_approval` até um Conselheiro/admin decidir,
 * ou até `closesAt` passar sem nenhuma decisão — caso em que é aprovada
 * automaticamente por silêncio (Art. 1º nota¹ de `docs/TRIBUNO.md`).
 */
export interface PolisBudgetRequest {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  amount: number;
  justification: string;
  status: PolisBudgetRequestStatus;
  createdAt?: unknown;
  closesAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  vetoReason?: string;
  ledgerTransactionId?: string;
  autoApproved?: boolean;
}
