/** Guarda Pretoriana — corpo técnico de cibersegurança (`docs/GUARDA_PRETORIANA.md`). */

export type GuardaMemberStatus = 'pending_ratification' | 'active' | 'removed';

export interface GuardaMember {
  id: string;
  uid: string;
  name: string;
  countryCode: string;
  nominatedByUid: string;
  nominatedByName: string;
  status: GuardaMemberStatus;
  createdAt?: unknown;
  ratifiedByUid?: string;
  ratifiedAt?: unknown;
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
