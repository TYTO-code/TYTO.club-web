/**
 * Reserva de Dinheiro Real (`docs/ADMINISTRACAO_REINO.md` Art. 12º) — tesouro em moeda do mundo
 * real do reino, distinto do Pote Régio (só Dracmas). v1, por decisão explícita: só rastreio
 * (saldo, pedidos, aprovação, comprovante) — nenhuma integração de pagamento de verdade. O repasse
 * real continua acontecendo fora do app, como já acontecia antes desta feature existir.
 */
export interface ReservaDinheiroReal {
  countryCode: string;
  /** Em centavos, pra evitar erro de ponto flutuante — ver `formatReais`/`parseReaisToCents`. */
  balanceCents: number;
  updatedAt?: unknown;
  updatedByUid?: string;
}

export type ReservaRequestStatus = 'pending_approval' | 'approved' | 'denied';

export interface ReservaRequest {
  id: string;
  countryCode: string;
  polisId?: string;
  polisName?: string;
  requestedByUid: string;
  requestedByName: string;
  amountCents: number;
  justification: string;
  status: ReservaRequestStatus;
  createdAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  denyReason?: string;
  /** Comprovante de gasto — texto livre (link, descrição), registrado depois do repasse real (Art. 4º §6º, mesmo princípio da Guarda). */
  comprovante?: string;
}
