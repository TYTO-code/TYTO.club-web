import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId } from '../types/ledger';
import { addDays, addMonths, calculateLoanTotals } from '../utils/loanEngine';
import {
  PROTECTION_CREDIT_AMOUNT,
  PROTECTION_CREDIT_INTEREST_RATE_PERCENT,
  PROTECTION_CREDIT_TERM_DAYS,
} from '../constants/economy';
import { LOAN_DEFAULT_SUSPENSION_REASON, type NationalLoan } from '../types/nationalLoan';

async function findConselheiroUids(countryCode: string): Promise<string[]> {
  const snap = await getDocs(
    query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode))
  );
  return snap.docs.map((d) => d.id);
}

async function findDominatiumUid(countryCode: string): Promise<string[]> {
  const snap = await getDocs(
    query(collection(db, 'users'), where('dominatium', '==', true), where('countryCode', '==', countryCode))
  );
  return snap.docs.map((d) => d.id);
}

function formatDueDate(dueDate: unknown): string {
  if (dueDate && typeof dueDate === 'object' && 'toDate' in dueDate && typeof (dueDate as { toDate: unknown }).toDate === 'function') {
    return (dueDate as { toDate: () => Date }).toDate().toLocaleDateString('pt-BR');
  }
  return '—';
}

/** Já existe um Crédito de Proteção pendente ou ativo pra este membro? Evita empilhar pedidos duplicados. */
export async function hasOpenProtectionCredit(borrowerUid: string): Promise<boolean> {
  const snap = await getDocs(
    query(collection(db, 'national_loans'), where('borrowerUid', '==', borrowerUid), where('kind', '==', 'protection'))
  );
  return snap.docs.some((d) => ['pending_approval', 'active', 'defaulted'].includes(d.data().status));
}

interface ProposeProtectionInput {
  borrowerUid: string;
  borrowerName: string;
  countryCode: string;
}

/**
 * Crédito de Proteção — self-service (o próprio membro propõe, sem tocar no
 * Pote; ver regra de `national_loans` em `firestore.rules`). Isento de
 * juros, sempre cobre exatamente `PROTECTION_CREDIT_AMOUNT`. Notifica TODOS
 * os Conselheiros do país (não só o Representante) com severidade crítica,
 * pra minimizar o tempo até a suspensão automática.
 */
export async function proposeProtectionCredit(input: ProposeProtectionInput): Promise<string> {
  if (await hasOpenProtectionCredit(input.borrowerUid)) {
    throw new Error('Você já tem um Crédito de Proteção pendente ou ativo.');
  }

  const totals = calculateLoanTotals(PROTECTION_CREDIT_AMOUNT, PROTECTION_CREDIT_INTEREST_RATE_PERCENT);
  const loanRef = doc(collection(db, 'national_loans'));

  await setDoc(loanRef, {
    kind: 'protection',
    countryCode: input.countryCode,
    borrowerUid: input.borrowerUid,
    borrowerName: input.borrowerName,
    principal: totals.principal,
    interestRatePercent: totals.interestRatePercent,
    interestAmount: totals.interestAmount,
    totalDue: totals.totalDue,
    dueDate: Timestamp.fromDate(addDays(new Date(), PROTECTION_CREDIT_TERM_DAYS)),
    status: 'pending_approval',
    justification: 'Crédito de Proteção — cobrir a taxa mensal e evitar a suspensão automática por saldo negativo.',
    requestedAt: serverTimestamp(),
  });

  const conselheiroUids = await findConselheiroUids(input.countryCode);
  if (conselheiroUids.length > 0) {
    await createNotificationsForUsers(conselheiroUids, {
      title: 'Crédito de Proteção urgente',
      message: `${input.borrowerName} está prestes a ser suspenso por saldo insuficiente e solicitou Crédito de Proteção (${PROTECTION_CREDIT_AMOUNT.toLocaleString('pt-BR')} Ð do Pote).`,
      type: 'critical',
    });
  }

  return loanRef.id;
}

interface ProposeProjectLoanInput {
  countryCode: string;
  borrowerUid: string;
  borrowerName: string;
  projectId: string;
  projectName: string;
  iptScoreAtRequest: number;
  principal: number;
  interestRatePercent: number;
  termMonths: number;
  justification: string;
}

/** Financiamento de Projeto — self-service, notifica o(s) Representante(s) do Dominatium (soma maior, mesmo nível institucional que já aprova Mint Nacional/compras via Pote). */
export async function proposeProjectLoan(input: ProposeProjectLoanInput): Promise<string> {
  if (!Number.isInteger(input.principal) || input.principal <= 0) {
    throw new Error('O valor solicitado deve ser um número inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Todo financiamento de projeto exige justificativa econômica.');
  }

  const totals = calculateLoanTotals(input.principal, input.interestRatePercent);
  const loanRef = doc(collection(db, 'national_loans'));

  await setDoc(loanRef, {
    kind: 'project',
    countryCode: input.countryCode,
    borrowerUid: input.borrowerUid,
    borrowerName: input.borrowerName,
    principal: totals.principal,
    interestRatePercent: totals.interestRatePercent,
    interestAmount: totals.interestAmount,
    totalDue: totals.totalDue,
    dueDate: Timestamp.fromDate(addMonths(new Date(), input.termMonths)),
    status: 'pending_approval',
    justification: input.justification.trim(),
    projectId: input.projectId,
    projectName: input.projectName,
    iptScoreAtRequest: input.iptScoreAtRequest,
    requestedAt: serverTimestamp(),
  });

  const representativeUids = await findDominatiumUid(input.countryCode);
  if (representativeUids.length > 0) {
    await createNotificationsForUsers(representativeUids, {
      title: 'Solicitação de Financiamento de Projeto',
      message: `${input.borrowerName} propôs financiar "${input.projectName}" com ${totals.principal.toLocaleString('pt-BR')} Ð do Pote (+${totals.interestAmount.toLocaleString('pt-BR')} Ð de juros). Sua aprovação é necessária.`,
      type: 'alert',
    });
  }

  return loanRef.id;
}

interface LoanDecisionResult {
  loan: NationalLoan;
}

/**
 * Aprova qualquer um dos dois tipos de empréstimo — a transação é idêntica
 * (o doc já carrega principal/juros/total corretos), só a notificação final
 * muda de texto por `kind`. Grava `GRANT` no Ledger (Pote → tomador) e
 * credita `users/{borrowerUid}.dracmas` na mesma transação — mesmo padrão
 * de `disputeService.ts`/`duxMentoriaService.ts` sob autoridade de admin.
 */
export async function approveLoan(loanId: string, approverUid: string): Promise<LoanDecisionResult> {
  const loanRef = doc(db, 'national_loans', loanId);

  const result = await runTransaction(db, async (transaction) => {
    const loanSnap = await transaction.get(loanRef);
    if (!loanSnap.exists()) throw new Error('Solicitação não encontrada.');

    const loan = { id: loanSnap.id, ...(loanSnap.data() as Omit<NationalLoan, 'id'>) };
    if (loan.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    const potRef = doc(db, 'national_pots', loan.countryCode);
    const potSnap = await transaction.get(potRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance - reserved < loan.principal) {
      throw new Error(
        `Saldo disponível insuficiente no Pote Nacional (disponível: ${(balance - reserved).toLocaleString('pt-BR')} Ð).`
      );
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'GRANT',
      origin: potAccountId(loan.countryCode),
      destination: loan.borrowerUid,
      amount: loan.principal,
      reason: loan.justification,
      authorizedBy: approverUid,
      sourceRef: { type: 'loan', id: loanId },
    });

    transaction.update(doc(db, 'users', loan.borrowerUid), { dracmas: increment(loan.principal) });
    transaction.set(potRef, { balance: increment(-loan.principal) }, { merge: true });

    const ledgerSequence = ledgerMeta.nextSequence;
    transaction.update(loanRef, {
      status: 'active',
      decidedByUid: approverUid,
      decidedAt: serverTimestamp(),
      ledgerGrantTransactionId: `LDG-${String(ledgerSequence).padStart(9, '0')}`,
    });

    return { loan: { ...loan, status: 'active' as const } };
  });

  await createNotificationsForUsers([result.loan.borrowerUid], {
    title: result.loan.kind === 'protection' ? 'Crédito de Proteção ativado' : 'Financiamento de Projeto aprovado',
    message: `${result.loan.principal.toLocaleString('pt-BR')} Ð creditados. Total a devolver ao Pote: ${result.loan.totalDue.toLocaleString('pt-BR')} Ð — Data Acordada: ${formatDueDate(result.loan.dueDate)}.`,
    type: 'success',
  });

  return result;
}

export async function vetoLoan(loanId: string, approverUid: string, vetoReason: string): Promise<LoanDecisionResult> {
  if (!vetoReason.trim()) {
    throw new Error('Todo veto exige justificativa.');
  }

  const loanRef = doc(db, 'national_loans', loanId);

  const result = await runTransaction(db, async (transaction) => {
    const loanSnap = await transaction.get(loanRef);
    if (!loanSnap.exists()) throw new Error('Solicitação não encontrada.');

    const loan = { id: loanSnap.id, ...(loanSnap.data() as Omit<NationalLoan, 'id'>) };
    if (loan.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    transaction.update(loanRef, {
      status: 'vetoed',
      decidedByUid: approverUid,
      decidedAt: serverTimestamp(),
      vetoReason,
    });

    return { loan: { ...loan, status: 'vetoed' as const } };
  });

  await createNotificationsForUsers([result.loan.borrowerUid], {
    title: 'Solicitação de crédito vetada',
    message: `Sua solicitação foi vetada: "${vetoReason}"`,
    type: 'alert',
  });

  return result;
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
        `Saldo insuficiente do tomador para quitar (saldo: ${borrowerBalance.toLocaleString('pt-BR')} Ð, devido: ${loan.totalDue.toLocaleString('pt-BR')} Ð).`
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
    message: `Seu empréstimo de ${result.loan.principal.toLocaleString('pt-BR')} Ð foi quitado — ${result.loan.totalDue.toLocaleString('pt-BR')} Ð devolvidos ao Pote Nacional.`,
    type: 'success',
  });

  return result;
}
