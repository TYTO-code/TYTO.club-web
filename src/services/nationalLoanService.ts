import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import type { NationalLoan } from '../types/nationalLoan';

/** Já existe um Crédito de Proteção pendente ou ativo pra este membro? Evita empilhar pedidos duplicados. */
export async function hasOpenProtectionCredit(borrowerUid: string): Promise<boolean> {
  const snap = await getDocs(
    query(collection(db, 'national_loans'), where('borrowerUid', '==', borrowerUid), where('kind', '==', 'protection'))
  );
  return snap.docs.some((d) => ['pending_approval', 'active', 'defaulted'].includes(d.data().status));
}

interface ProposeProtectionInput {
  /** Ignorados: a API usa o membro autenticado e o reino dele. Mantidos para não quebrar quem chama. */
  borrowerUid?: string;
  borrowerName?: string;
  countryCode?: string;
}

/**
 * Crédito de Proteção pela TYTO.club-API (`/api/national-loans/protection`): valor, juros, prazo, tomador e
 * reino vêm do servidor, que também avisa os Conselheiros. O Pote só é tocado na aprovação do Rex.
 */
export async function proposeProtectionCredit(_input?: ProposeProtectionInput): Promise<string> {
  const { id } = await governancePost<{ id: string }>('/api/national-loans/protection', {});
  return id;
}

interface ProposeProjectLoanInput {
  projectId: string;
  principal: number;
  termMonths: number;
  justification: string;
  /** Ignorados: juros, IPT, tomador e reino são recalculados pela API. */
  countryCode?: string;
  borrowerUid?: string;
  borrowerName?: string;
  projectName?: string;
  iptScoreAtRequest?: number;
  interestRatePercent?: number;
}

/** Financiamento de Projeto pela API (`/api/national-loans/project`): só o líder do projeto pede; limite e juros saem do servidor. */
export async function proposeProjectLoan(input: ProposeProjectLoanInput): Promise<string> {
  if (!Number.isInteger(input.principal) || input.principal <= 0) {
    throw new Error('O valor solicitado deve ser um número inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Todo financiamento de projeto exige justificativa econômica.');
  }
  const { id } = await governancePost<{ id: string }>('/api/national-loans/project', {
    projectId: input.projectId,
    principal: input.principal,
    termMonths: input.termMonths,
    justification: input.justification.trim(),
  });
  return id;
}

interface LoanDecisionResult {
  loan: NationalLoan;
}

async function readLoan(loanId: string): Promise<NationalLoan> {
  const snap = await getDoc(doc(db, 'national_loans', loanId));
  return { id: snap.id, ...(snap.data() as Omit<NationalLoan, 'id'>) };
}

/** O Rex do reino aprova: Ledger, saldo do tomador e Pote mudam no servidor, numa transação. */
export async function approveLoan(loanId: string, _approverUid?: string): Promise<LoanDecisionResult> {
  await governancePost(`/api/national-loans/${encodeURIComponent(loanId)}/approve`, {});
  return { loan: await readLoan(loanId) };
}

export async function vetoLoan(loanId: string, _approverUid: string | undefined, vetoReason: string): Promise<LoanDecisionResult> {
  if (!vetoReason.trim()) {
    throw new Error('Todo veto exige justificativa.');
  }
  await governancePost(`/api/national-loans/${encodeURIComponent(loanId)}/veto`, { reason: vetoReason.trim() });
  return { loan: await readLoan(loanId) };
}

/** O tomador sinaliza "já tenho o valor" — não move nada sozinho (regra de `national_loans` só permite tocar este campo), só avisa quem pode liquidar. */
export async function requestRepayment(loanId: string): Promise<void> {
  await updateDoc(doc(db, 'national_loans', loanId), { repaymentRequestedAt: serverTimestamp() });
}

/**
 * Quitação pela TYTO.club-API (`/api/national-loans/:id/repay`, só admin): o tomador paga o total ao Pote pelo
 * Ledger e uma suspensão por inadimplência acaba ao quitar o último empréstimo inadimplente. Tudo no servidor.
 */
export async function repayLoan(loanId: string, _executorUid?: string): Promise<LoanDecisionResult> {
  await governancePost(`/api/national-loans/${encodeURIComponent(loanId)}/repay`, {});
  return { loan: await readLoan(loanId) };
}
