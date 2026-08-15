export type ProjectSaleStatus = 'pending_approval' | 'approved' | 'rejected';

export interface ProjectSale {
  id: string;
  projectId: string;
  projectTitle: string;
  sellerUid: string;
  sellerName: string;
  clientName: string;
  description?: string;
  amount: number;
  currency?: string;
  /** Dracmas propostos pelo vendedor para esta venda — só creditados quando o líder do projeto (ou admin) aprova. */
  rewardDracmas: number;
  status: ProjectSaleStatus;
  createdAt?: unknown;
  decidedByUid?: string;
  decidedAt?: unknown;
  rejectionReason?: string;
  ledgerTransactionId?: string;
}
