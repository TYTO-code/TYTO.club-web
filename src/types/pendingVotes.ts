/**
 * Caixa de pendências de voto (`GET /api/pending-votes` da TYTO.club-API): o que o Conselheiro
 * (e, em separado, o Rex) ainda precisa votar ou decidir. Espelha `src/domain/pendingVotes.ts` da API.
 */
export type PendingVoteRole = 'conselho' | 'rex';

export type PendingVoteKind =
  | 'project_leader_change'
  | 'project_closure'
  | 'mission_dispute'
  | 'conselho_impeachment'
  | 'conselho_exclusion'
  | 'member_removal'
  | 'tribuno_removal'
  | 'challenge_approval'
  | 'challenge_contest'
  | 'eleicao_rex'
  | 'eleicao_api'
  | 'dominatium_case'
  | 'economic_dispute'
  | 'mint_request'
  | 'loan_request'
  | 'impeachment_abuse_flag'
  | 'community_mission_review'
  | 'project_milestone';

export interface PendingVote {
  kind: PendingVoteKind;
  role: PendingVoteRole;
  id: string;
  title: string;
  detail: string | null;
  countryCode: string | null;
  createdAt: string | null;
  closesAt: string | null;
}

export interface PendingVotes {
  conselho: PendingVote[];
  rex: PendingVote[];
  total: number;
}
