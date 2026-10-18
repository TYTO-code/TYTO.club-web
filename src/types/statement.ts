export type StatementVisualType = 'REWARD' | 'TRANSFER' | 'TAX' | 'BURN' | 'MINT' | 'REFUND' | 'GRANT';

export type StatementCategory = 'receita' | 'despesa' | 'investimento';

export interface StatementAuditLink {
  kind: 'mission' | 'dispute' | 'marketplace' | 'loan' | 'project_sale' | 'guarda_pretoriana' | 'member_removal';
  id: string;
  /** Usado quando o documento original (ex.: `missions/{id}`) não puder ser
   * relido ao vivo — o card já carrega o suficiente pra "auditar" sozinho. */
  fallback?: {
    title?: string;
    description?: string;
    rewardXp?: number;
    rewardDracmas?: number;
  };
}

/**
 * Formato único que tanto o extrato do backend externo (`getTransactions()`)
 * quanto o Ledger da CMT (`ledger` no Firestore) são normalizados para, já
 * do ponto de vista de um membro específico (`signedAmount` já vem com o
 * sinal certo pra aquele uid — positivo é crédito, negativo é débito).
 */
export interface StatementEntry {
  id: string;
  date: Date | null;
  visualType: StatementVisualType;
  category: StatementCategory;
  signedAmount: number;
  reason: string;
  authority: string;
  source: 'backend' | 'ledger';
  auditLink?: StatementAuditLink;
}
