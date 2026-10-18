/** Guarda Pretoriana — corpo técnico de cibersegurança (`docs/GUARDA_PRETORIANA.md`). */

export type GuardaMemberStatus = 'active' | 'removed';

export interface GuardaMember {
  id: string;
  uid: string;
  name: string;
  countryCode: string;
  /** Quem nomeou — desde a mudança institucional (Art. VII), sempre o Rex (Dominatium) do reino. */
  nominatedByUid: string;
  nominatedByName: string;
  status: GuardaMemberStatus;
  createdAt?: unknown;
  removedByUid?: string;
  removedAt?: unknown;
  removedReason?: string;
}

export type GuardaRequestKind = 'incidente_ativo' | 'solicitacao_padrao';
export type GuardaRequestStatus = 'pending_approval' | 'denied' | 'in_progress' | 'resolved';

export interface GuardaRequest {
  id: string;
  kind: GuardaRequestKind;
  countryCode: string;
  requestedByUid: string;
  requestedByName: string;
  scope: string;
  status: GuardaRequestStatus;
  createdAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  denyReason?: string;
  actionsTaken?: string;
  result?: string;
  resolvedAt?: unknown;
  costDracmas?: number;
}
