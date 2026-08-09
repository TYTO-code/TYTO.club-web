export interface NationalPot {
  countryCode: string;
  balance: number;
  /** Soma de solicitações de mint em PENDING_APPROVAL — "saldo disponível"
   * pro Representante aprovar mais coisa é `balance - reserved`. */
  reserved: number;
  updatedAt?: unknown;
}
