export type DisputeVote = 'uphold' | 'dismiss';

export type DisputeStatus = 'pending' | 'resolved_uphold' | 'resolved_dismiss';

export interface Dispute {
  id: string;
  missionId: string;
  missionPath: string;
  missionTitle: string;
  rewardXp: number;
  rewardDracmas: number;
  targetCountries: string[];
  scope?: string;
  projectId?: string | null;
  /** Primeiro acusado (compatibilidade); use `accusedUids`/`accusedNames` quando houver. */
  accusedUid: string;
  accusedName: string;
  /** Todos que constam como concluintes (missão de tasks pode ter vários). */
  accusedUids?: string[];
  accusedNames?: string[];
  raisedByUid: string;
  raisedByName: string;
  reason: string;
  status: DisputeStatus;
  /** Quem vota: Conselheiros do país da missão + o Tribuno da Polis de quem contestou. */
  notifiedCouncilorUids: string[];
  tribunoUid?: string | null;
  raisedByPolisId?: string | null;
  votes: Record<string, DisputeVote>;
  createdAt?: unknown;
  resolution?: DisputeVote;
  resolvedAt?: unknown;
}
