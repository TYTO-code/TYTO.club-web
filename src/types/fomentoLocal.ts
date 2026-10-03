/** Ferramentas de Fomento à Prosperidade Empresarial da Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 11º). */

export interface PolisInvestment {
  id: string;
  polisId: string;
  projectId: string;
  projectTitle: string;
  leaderUid: string;
  leaderName: string;
  amount: number;
  justification: string;
  tribunoUid: string;
  tribunoName: string;
  createdAt?: unknown;
  ledgerTransactionId?: string;
}

export interface DestaqueLocal {
  id: string;
  polisId: string;
  projectId: string;
  projectTitle: string;
  justification: string;
  grantedByUid: string;
  grantedByName: string;
  createdAt?: unknown;
}

export type ParceriaLocalStatus = 'pending_consent' | 'active' | 'declined';

export interface ParceriaLocal {
  id: string;
  polisId: string;
  projectAId: string;
  projectATitle: string;
  projectALeaderUid: string;
  projectBId: string;
  projectBTitle: string;
  projectBLeaderUid: string;
  proposedByUid: string;
  proposedByName: string;
  consentA: boolean;
  consentB: boolean;
  status: ParceriaLocalStatus;
  createdAt?: unknown;
}
