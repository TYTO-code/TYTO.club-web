export type LoanKind = 'protection' | 'project';
export type LoanStatus = 'pending_approval' | 'active' | 'repaid' | 'vetoed';

/**
 * Empréstimo do Pote Nacional (credor exclusivo) — Crédito de Proteção
 * (isento de juros, cobre a taxa mensal) ou Financiamento de Projeto (com
 * juros, limite calculado por IPT+XP). Ver docs/CREDITO_NACIONAL.md.
 * Diferente de `NationalMintRequest`: quem propõe aqui é o próprio membro
 * (não-admin) — a proposta não toca no Pote, só a aprovação (sempre admin).
 */
export interface NationalLoan {
  id: string;
  kind: LoanKind;
  countryCode: string;
  borrowerUid: string;
  borrowerName: string;
  principal: number;
  /** % ao snapshot do momento da concessão — mudanças futuras na constante não afetam empréstimos já ativos. */
  interestRatePercent: number;
  interestAmount: number;
  totalDue: number;
  dueDate?: unknown;
  status: LoanStatus;
  justification: string;
  /** Só presentes quando `kind === 'project'`. */
  projectId?: string;
  projectName?: string;
  iptScoreAtRequest?: number;
  requestedAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  vetoReason?: string;
  ledgerGrantTransactionId?: string;
  /** O tomador sinaliza "já tenho o valor" — não move nada sozinho, só notifica quem pode liquidar. */
  repaymentRequestedAt?: unknown;
  repaidAt?: unknown;
  repaidByUid?: string;
  ledgerRepaymentTransactionId?: string;
}
