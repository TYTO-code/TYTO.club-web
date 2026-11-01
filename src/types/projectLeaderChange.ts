/**
 * Substituição do líder técnico de Projeto pelo Conselho (`docs/ADMINISTRACAO_REINO.md` Art. 7º
 * §6º–§8º). Gravado só pela TYTO.club-API (`project_leader_changes`), que valida tudo: quem propõe,
 * quem vota, se o indicado é membro da TYTO. O documento é o registro auditável da troca.
 */
export type FormerLeaderFate = 'partner' | 'contributor' | 'removed';

export interface ProjectLeaderChange {
  id: string;
  projectId: string;
  projectTitle: string;
  realm: string;
  reason: string;
  newLeaderUid: string;
  newLeaderName: string;
  newLeaderPreviousRole: string | null;
  previousLeaderUids: string[];
  previousLeaderNames: Record<string, string>;
  formerLeaderFate: FormerLeaderFate;
  eligibleVoterUids: string[];
  eligibleVoterNames: Record<string, string>;
  votes: Record<string, 'sim' | 'nao'>;
  status: 'voting' | 'approved' | 'rejected' | 'stale';
  staleReason?: string;
  proposedByUid: string;
  proposedByName: string;
  createdAt?: unknown;
  closesAt?: unknown;
  resolvedAt?: unknown;
  appliedAt?: unknown;
}
