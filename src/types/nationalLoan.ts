export type LoanKind = 'protection' | 'project';
/**
 * `defaulted`: venceu sem saldo para a cobrança automática do backend
 * (docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md) — continua sendo cobrado quando
 * houver saldo, e a conta do tomador fica suspensa até a quitação.
 */
export type LoanStatus = 'pending_approval' | 'active' | 'repaid' | 'vetoed' | 'defaulted';

/**
 * `users/{uid}.suspendedReason` gravado pelo backend quando um empréstimo
 * fica inadimplente — a conta fica suspensa até a quitação (automática ou
 * pela fila "Repagamentos a Confirmar"), e só esse motivo é reativado sozinho.
 */
export const LOAN_DEFAULT_SUSPENSION_REASON = 'loan_default';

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
  /** Uid de quem liquidou, ou `SYSTEM:LOAN_AUTOCOLLECT` na cobrança automática. */
  repaidByUid?: string;
  ledgerRepaymentTransactionId?: string;
  /** `true` quando quitado pela cobrança automática do backend na Data Acordada. */
  autoCollected?: boolean;
  defaultedAt?: unknown;
}
