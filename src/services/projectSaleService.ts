import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import type { ProjectSale } from '../types/projectSale';

interface RegisterSaleInput {
  projectId: string;
  projectTitle: string;
  sellerUid: string;
  sellerName: string;
  clientName: string;
  description?: string;
  amount: number;
  rewardDracmas: number;
}

/**
 * Auto-declarado por um vendedor já aprovado (`members.{uid}=='seller'`) do
 * projeto. O valor em Dracmas é proposto pelo próprio vendedor (mesmo padrão
 * de `proposeProjectLoan`) — só é creditado de fato quando o líder do
 * projeto (ou admin) aprova via `approveSale`.
 */
export async function registerSale(input: RegisterSaleInput): Promise<string> {
  // A API relê o vendedor (papel `seller` do projeto) e aplica o teto; o navegador só pede.
  const { id } = await governancePost<{ id: string }>('/api/project-sales', {
    projectId: input.projectId,
    clientName: input.clientName,
    description: input.description,
    amount: input.amount,
    rewardDracmas: input.rewardDracmas,
  });
  return id;
}

export interface ApprovedSaleResult {
  sellerUid: string;
  projectTitle: string;
  rewardDracmas: number;
}

/**
 * Aprovação e recusa vão pela API (`POST /api/project-sales/:id/approve|reject`): ela exige administrador, confere que
 * o vendedor ainda é vendedor do projeto, aplica o teto e grava o REWARD no Ledger na mesma transação.
 */
export async function approveSale(saleId: string, _approverUid?: string): Promise<ApprovedSaleResult> {
  await governancePost(`/api/project-sales/${encodeURIComponent(saleId)}/approve`);
  const snap = await getDoc(doc(db, 'project_sales', saleId));
  const sale = snap.data() as ProjectSale | undefined;
  return { sellerUid: sale?.sellerUid ?? '', projectTitle: sale?.projectTitle ?? '', rewardDracmas: sale?.rewardDracmas ?? 0 };
}

export async function rejectSale(saleId: string, _approverUid?: string, reason?: string): Promise<void> {
  await governancePost(`/api/project-sales/${encodeURIComponent(saleId)}/reject`, { reason });
}
