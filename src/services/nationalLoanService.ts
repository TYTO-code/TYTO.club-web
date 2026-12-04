import { formatDracmas } from '../utils/dracmas';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId } from '../types/ledger';
import { LOAN_DEFAULT_SUSPENSION_REASON, type NationalLoan } from '../types/nationalLoan';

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
 * Liquida o empréstimo — sempre admin (mesma restrição de `national_pots`).
 * O principal volta ao Pote e os juros ficam como ganho líquido: o total
 * (principal+juros) sai do tomador e entra inteiro no Pote na mesma
 * transação. Também aceita `defaulted` (vencido sem saldo) — a cobrança
 * automática na Data Acordada roda no backend, ver
 * docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md.
 */
export async function repayLoan(loanId: string, executorUid: string): Promise<LoanDecisionResult> {
  const loanRef = doc(db, 'national_loans', loanId);
  const loanPreview = await getDoc(loanRef);
  const borrowerUidPreview = loanPreview.data()?.borrowerUid as string | undefined;

  // O SDK web não lê queries dentro de transação — os outros empréstimos
  // inadimplentes do tomador são lidos antes, só pra decidir a reativação.
  const otherDefaultedLoanIds = borrowerUidPreview
    ? (
        await getDocs(
          query(
            collection(db, 'national_loans'),
            where('borrowerUid', '==', borrowerUidPreview),
            where('status', '==', 'defaulted')
          )
        )
      ).docs
        .map((d) => d.id)
        .filter((id) => id !== loanId)
    : [];

  const result = await runTransaction(db, async (transaction) => {
    const loanSnap = await transaction.get(loanRef);
    if (!loanSnap.exists()) throw new Error('Empréstimo não encontrado.');

    const loan = { id: loanSnap.id, ...(loanSnap.data() as Omit<NationalLoan, 'id'>) };
    if (loan.status !== 'active' && loan.status !== 'defaulted') {
      throw new Error('Este empréstimo não está ativo.');
    }

    const borrowerRef = doc(db, 'users', loan.borrowerUid);
    const borrowerSnap = await transaction.get(borrowerRef);
    const borrowerBalance = (borrowerSnap.data()?.dracmas as number | undefined) ?? 0;

    if (borrowerBalance < loan.totalDue) {
      throw new Error(
        `Saldo insuficiente do tomador para quitar (saldo: ${formatDracmas(borrowerBalance)}, devido: ${formatDracmas(loan.totalDue)}).`
      );
    }

    const ledgerMeta = await readLedgerMeta(transaction);
    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'TRANSFER',
      origin: loan.borrowerUid,
      destination: potAccountId(loan.countryCode),
      amount: loan.totalDue,
      reason: `Repagamento do empréstimo: ${loan.justification}`,
      authorizedBy: executorUid,
      sourceRef: { type: 'loan', id: loanId },
    });

    // Suspensão por inadimplência (backend, `suspendedReason: 'loan_default'`)
    // termina ao quitar o último empréstimo inadimplente; outras suspensões ficam.
    const borrowerData = borrowerSnap.data();
    const reactivate =
      borrowerData?.suspended === true &&
      borrowerData?.suspendedReason === LOAN_DEFAULT_SUSPENSION_REASON &&
      otherDefaultedLoanIds.length === 0;

    transaction.update(borrowerRef, {
      dracmas: increment(-loan.totalDue),
      ...(reactivate
        ? {
            suspended: false,
            suspendedAt: null,
            suspendedReason: null,
            reactivatedAt: new Date().toISOString(),
            reactivatedBy: executorUid,
          }
        : {}),
    });
    transaction.set(doc(db, 'national_pots', loan.countryCode), { balance: increment(loan.totalDue) }, { merge: true });

    const ledgerSequence = ledgerMeta.nextSequence;
    transaction.update(loanRef, {
      status: 'repaid',
      repaidAt: serverTimestamp(),
      repaidByUid: executorUid,
      ledgerRepaymentTransactionId: `LDG-${String(ledgerSequence).padStart(9, '0')}`,
    });

    return { loan: { ...loan, status: 'repaid' as const } };
  });

  await createNotificationsForUsers([result.loan.borrowerUid], {
    title: 'Empréstimo quitado',
    message: `Seu empréstimo de ${formatDracmas(result.loan.principal)} foi quitado — ${formatDracmas(result.loan.totalDue)} devolvidos ao Pote Nacional.`,
    type: 'success',
  });

  return result;
}
