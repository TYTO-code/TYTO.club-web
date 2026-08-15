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
  accusedUid: string;
  accusedName: string;
  raisedByUid: string;
  raisedByName: string;
  reason: string;
  status: DisputeStatus;
  notifiedCouncilorUids: string[];
  votes: Record<string, DisputeVote>;
  createdAt?: unknown;
  resolution?: DisputeVote;
  resolvedAt?: unknown;
}
