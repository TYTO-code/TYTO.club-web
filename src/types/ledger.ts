export type LedgerEntryType = 'MINT' | 'BURN' | 'TRANSFER' | 'REWARD' | 'TAX' | 'REFUND' | 'GRANT';

/** Sentinela de origem: a entrada cria Dracmas novos (aumenta a oferta total). */
export const SYSTEM_MINT = 'SYSTEM:MINT';
/** Sentinela de destino: a entrada destrói Dracmas (reduz a oferta total). */
export const SYSTEM_BURN = 'SYSTEM:BURN';

/** Prefixo de destino/origem para o tesouro institucional de um país (Pote Nacional). */
export function potAccountId(countryCode: string): string {
  return `POT:${countryCode}`;
}

/** Prefixo de destino/origem para o orçamento de uma Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 1º). */
export function polisAccountId(polisId: string): string {
  return `POLIS:${polisId}`;
}

/** Aponta de volta pro registro que originou a entrada — usado pelo "clique
 * para auditar" do Extrato do membro. Opcional: nem toda entrada tem uma
 * origem auditável (ex.: doações não apontam pra nada além de si mesmas). */
export interface LedgerSourceRef {
  type:
    | 'mission'
    | 'dispute'
    | 'marketplace'
    | 'loan'
    | 'project_sale'
    | 'guarda_pretoriana'
    | 'member_removal'
    // Gravados pela TYTO.club-API (ver `TYTO.club-API/src/types/ledger.ts`).
    | 'transfer'
    | 'purchase'
    | 'monthly_fee'
    | 'duel'
    | 'signup'
    | 'community_migration'
    | 'pot_donation'
    | 'polis_investment'
    | 'project_milestone'
    | 'office_prize';
  id: string;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  sequence: number;
  timestamp?: unknown;
  origin: string;
  destination: string;
  amount: number;
  type: LedgerEntryType;
  reason: string;
  authorizedBy: string;
  refundOf?: string;
  sourceRef?: LedgerSourceRef;
}

export interface LedgerSupplySnapshot {
  totalIssued: number;
  cap: number;
  updatedAt?: unknown;
}
