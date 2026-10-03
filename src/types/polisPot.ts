/** Orçamento da Polis — saldo disponível e reservado (`docs/ADMINISTRACAO_POLIS.md` Art. 1º). */
export interface PolisPot {
  polisId: string;
  balance: number;
  reserved: number;
  updatedAt?: unknown;
}
