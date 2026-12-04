import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import type { PolisPot } from '../types/polisPot';
import type { PolisBudgetRequest } from '../types/polisBudgetRequest';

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
  justification: string;
  amount: number;
  polisName?: string;
  countryCode?: string;
  proposedByUid?: string;
  proposedByName?: string;
}

/**
 * O Tribuno propõe um aumento do orçamento da própria Polis, financiado pelo Pote Nacional do reino
 * (`docs/ADMINISTRACAO_POLIS.md` Art. 1º §3º). Propor, aprovar, vetar e aprovar por silêncio vivem na TYTO.club-API
 * (`/api/polis/budget-requests`): ela relê o reino da Pólis, o Tribuno e o cargo de quem decide, e move os Dracmas do
 * Pote para a Pólis pelo Ledger. O navegador só pede e mostra.
 */
export async function proposePolisBudgetRequest(input: ProposeInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor solicitado deve ser um inteiro maior que zero.');
  if (!input.justification.trim()) throw new Error('Toda solicitação de orçamento exige justificativa.');
  const { requestId } = await governancePost<{ requestId: string }>('/api/polis/budget-requests', {
    polisId: input.polisId,
    amount: input.amount,
    justification: input.justification.trim(),
  });
  return requestId;
}

interface DecisionResult {
  request?: PolisBudgetRequest;
  status?: string;
}

const path = (id: string, action: string) => `/api/polis/budget-requests/${encodeURIComponent(id)}/${action}`;

/** Aprovação explícita por um Conselheiro do reino da Pólis. */
export function approvePolisBudgetRequest(requestId: string, _approverUid?: string): Promise<DecisionResult> {
  return governancePost(path(requestId, 'approve'));
}

export function vetoPolisBudgetRequest(requestId: string, _approverUid: string | undefined, vetoReason: string): Promise<DecisionResult> {
  if (!vetoReason.trim()) throw new Error('Todo veto exige justificativa.');
  return governancePost(path(requestId, 'veto'), { reason: vetoReason.trim() });
}

/** Prazo vencido sem decisão aprova por silêncio (`docs/TRIBUNO.md` Art. V nota¹); idempotente, decidido no servidor. */
export async function resolvePolisBudgetRequestIfDue(requestId: string, _triggeredByUid?: string): Promise<DecisionResult | null> {
  const result = await governancePost<DecisionResult>(path(requestId, 'resolve'));
  return result.status === 'pending' ? null : result;
}
