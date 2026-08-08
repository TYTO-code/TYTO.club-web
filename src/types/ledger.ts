export type LedgerEntryType = 'MINT' | 'BURN' | 'TRANSFER' | 'REWARD' | 'TAX' | 'REFUND';

/** Sentinela de origem: a entrada cria Dracmas novos (aumenta a oferta total). */
export const SYSTEM_MINT = 'SYSTEM:MINT';
/** Sentinela de destino: a entrada destrói Dracmas (reduz a oferta total). */
export const SYSTEM_BURN = 'SYSTEM:BURN';

/** Prefixo de destino/origem para o tesouro institucional de um país (Pote Nacional). */
export function potAccountId(countryCode: string): string {
  return `POT:${countryCode}`;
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
}

export interface LedgerSupplySnapshot {
  totalIssued: number;
  cap: number;
  updatedAt?: unknown;
}
