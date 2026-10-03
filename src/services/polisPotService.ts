import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { polisAccountId, potAccountId } from '../types/ledger';
import { addDays } from '../utils/loanEngine';
import type { PolisPot } from '../types/polisPot';
import type { PolisBudgetRequest } from '../types/polisBudgetRequest';

const REQUEST_WINDOW_DAYS = 7;

export async function getPolisPot(polisId: string): Promise<PolisPot> {
  const snap = await getDoc(doc(db, 'polis_pots', polisId));
  return {
    polisId,
    balance: (snap.data()?.balance as number | undefined) ?? 0,
    reserved: (snap.data()?.reserved as number | undefined) ?? 0,
    updatedAt: snap.data()?.updatedAt,
  };
}

export async function findConselheiroUids(countryCode: string): Promise<string[]> {
  const snap = await getDocs(
    query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode))
  );
  return snap.docs.map((d) => d.id);
}

interface ProposeInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  amount: number;
  justification: string;
}

/**
 * O Tribuno propõe um aumento do orçamento da própria Polis, financiado por
 * transferência do Pote Nacional do país (`docs/ADMINISTRACAO_POLIS.md` Art.
 * 1º §3º). Ao contrário de `proposeNationalMintRequest`, não pré-aloca uma
 * reserva no Pote Nacional no momento da proposta — isso exigiria que o
 * próprio Tribuno (não-admin) tivesse permissão de escrita no tesouro
 * nacional, uma superfície de confiança maior do que faz sentido abrir aqui.
 * A suficiência de saldo é checada de novo, atomicamente, no momento da
 * aprovação (`settleApproval`) — v1: como em qualquer sistema sem reserva
 * antecipada, propostas concorrentes que juntas excedam o saldo disponível
 * só falham na hora de aprovar a segunda, não na hora de propor.
 */
export async function proposePolisBudgetRequest(input: ProposeInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error('O valor solicitado deve ser um inteiro maior que zero.');
  }
  if (!input.justification.trim()) {
    throw new Error('Toda solicitação de orçamento exige justificativa.');
  }

  const requestRef = doc(collection(db, 'polis_budget_requests'));
  const closesAt = Timestamp.fromDate(addDays(new Date(), REQUEST_WINDOW_DAYS));

  await runTransaction(db, async (transaction) => {
    transaction.set(requestRef, {
      polisId: input.polisId,
      polisName: input.polisName,
      countryCode: input.countryCode,
      proposedByUid: input.proposedByUid,
      proposedByName: input.proposedByName,
      amount: input.amount,
      justification: input.justification,
      status: 'pending_approval',
      createdAt: serverTimestamp(),
      closesAt,
    });
  });

  const conselheiroUids = await findConselheiroUids(input.countryCode);
  if (conselheiroUids.length > 0) {
    await createNotificationsForUsers(conselheiroUids, {
      title: 'Solicitação de orçamento de Polis pendente',
      message: `${input.proposedByName} solicitou ${input.amount.toLocaleString('pt-BR')} Ð pra ${input.polisName}. Sua aprovação é necessária em até 7 dias — sem decisão, é aprovada automaticamente.`,
      type: 'alert',
    });
  }

  return requestRef.id;
}

interface DecisionResult {
  request: PolisBudgetRequest;
}

async function settleApproval(requestRef: ReturnType<typeof doc>, decidedByUid: string, autoApproved: boolean): Promise<DecisionResult> {
  return runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Solicitação não encontrada.');

    const request = { id: requestSnap.id, ...(requestSnap.data() as Omit<PolisBudgetRequest, 'id'>) };
    if (request.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    const potRef = doc(db, 'national_pots', request.countryCode);
    const potSnap = await transaction.get(potRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance - reserved < request.amount) {
      throw new Error(
        `Saldo disponível insuficiente no Pote Nacional pra transferir (disponível: ${(balance - reserved).toLocaleString('pt-BR')} Ð).`
      );
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'TRANSFER',
      origin: potAccountId(request.countryCode),
      destination: polisAccountId(request.polisId),
      amount: request.amount,
      reason: request.justification,
      authorizedBy: decidedByUid,
      sourceRef: { type: 'mission', id: request.id },
    });

    transaction.set(potRef, { balance: increment(-request.amount) }, { merge: true });

    const polisPotRef = doc(db, 'polis_pots', request.polisId);
    transaction.set(
      polisPotRef,
      { polisId: request.polisId, balance: increment(request.amount), updatedAt: serverTimestamp() },
      { merge: true }
    );

    const ledgerSequence = ledgerMeta.nextSequence;
    transaction.update(requestRef, {
      status: 'approved',
      decidedByUid,
      decidedAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerSequence).padStart(9, '0')}`,
      ...(autoApproved ? { autoApproved: true } : {}),
    });

    return { request };
  });
}

/** Aprovação explícita por um Conselheiro/admin. */
export async function approvePolisBudgetRequest(requestId: string, approverUid: string): Promise<DecisionResult> {
  const requestRef = doc(db, 'polis_budget_requests', requestId);
  const result = await settleApproval(requestRef, approverUid, false);

  await createNotificationsForUsers([result.request.proposedByUid], {
    title: 'Orçamento de Polis aprovado',
    message: `Sua solicitação de ${result.request.amount.toLocaleString('pt-BR')} Ð pra ${result.request.polisName} foi aprovada.`,
    type: 'success',
  });

  return result;
}

export async function vetoPolisBudgetRequest(
  requestId: string,
  approverUid: string,
  vetoReason: string
): Promise<DecisionResult> {
  if (!vetoReason.trim()) {
    throw new Error('Todo veto exige justificativa.');
  }

  const requestRef = doc(db, 'polis_budget_requests', requestId);

  const result = await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Solicitação não encontrada.');

    const request = { id: requestSnap.id, ...(requestSnap.data() as Omit<PolisBudgetRequest, 'id'>) };
    if (request.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    transaction.update(requestRef, {
      status: 'vetoed',
      decidedByUid: approverUid,
      decidedAt: serverTimestamp(),
      vetoReason,
    });

    return { request };
  });

  await createNotificationsForUsers([result.request.proposedByUid], {
    title: 'Orçamento de Polis vetado',
    message: `Sua solicitação de ${result.request.amount.toLocaleString('pt-BR')} Ð pra ${result.request.polisName} foi vetada: "${vetoReason}"`,
    type: 'alert',
  });

  return result;
}

/**
 * Dispara a aprovação automática por silêncio quando `closesAt` já passou
 * sem decisão (`docs/TRIBUNO.md` Art. V nota¹) — não há Cloud Functions
 * neste repo, então precisa ser chamado reativamente por quem tem permissão
 * de decidir (admin), mesmo padrão de `resolveEleicaoIfDue`. Idempotente.
 */
export async function resolvePolisBudgetRequestIfDue(requestId: string, triggeredByUid: string): Promise<DecisionResult | null> {
  const requestRef = doc(db, 'polis_budget_requests', requestId);
  const snap = await getDoc(requestRef);
  if (!snap.exists()) return null;

  const request = { id: snap.id, ...(snap.data() as Omit<PolisBudgetRequest, 'id'>) };
  if (request.status !== 'pending_approval') return null;

  const closesAt = request.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return null;

  const result = await settleApproval(requestRef, triggeredByUid, true);

  await createNotificationsForUsers([result.request.proposedByUid], {
    title: 'Orçamento de Polis aprovado automaticamente',
    message: `Sua solicitação de ${result.request.amount.toLocaleString('pt-BR')} Ð pra ${result.request.polisName} venceu o prazo de 7 dias sem decisão do Conselho e foi aprovada automaticamente.`,
    type: 'success',
  });

  return result;
}
