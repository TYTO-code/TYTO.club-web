/** Ferramentas de Fomento à Prosperidade Empresarial do reino (`docs/ADMINISTRACAO_REINO.md` Art. 7º §9º-§13º). */

export type ProjectInvestmentStatus = 'pending_approval' | 'approved' | 'vetoed';

export interface ProjectInvestment {
  id: string;
  countryCode: string;
  projectId: string;
  projectTitle: string;
  leaderUid: string;
  leaderName: string;
  amount: number;
  justification: string;
  proposedByUid: string;
  proposedByName: string;
  status: ProjectInvestmentStatus;
  createdAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  vetoReason?: string;
  ledgerTransactionId?: string;
}

export type MentoriaEmpresarialStatus = 'pending_consent' | 'active' | 'declined' | 'ended';

export interface MentoriaEmpresarial {
  id: string;
  countryCode: string;
  projectId: string;
  projectTitle: string;
  mentorUid: string;
  mentorName: string;
  leaderUid: string;
  designatedByUid: string;
  designatedByName: string;
  status: MentoriaEmpresarialStatus;
  createdAt?: unknown;
  decidedAt?: unknown;
}

export interface DestaqueRegio {
  id: string;
  countryCode: string;
  projectId: string;
  projectTitle: string;
  justification: string;
  grantedByUid: string;
  grantedByName: string;
  createdAt?: unknown;
  /** Elegibilidade automática pelo Bônus de Desempenho de Caixa (§14º-a) — não implementado ainda (IPT/ARR sem histórico consumido). */
  automatic?: boolean;
}

export type ParceriaRegioStatus = 'pending_consent' | 'active' | 'declined';

export interface ParceriaRegio {
  id: string;
  countryCode: string;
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
  status: ParceriaRegioStatus;
  createdAt?: unknown;
}
