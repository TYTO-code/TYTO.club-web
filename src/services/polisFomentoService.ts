import { addDoc, collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { API_URL } from './api';
import { createNotificationsForUsers } from './notificationService';
import { waitForAuthUser } from '../utils/waitForUser';
import type { ParceriaLocal } from '../types/fomentoLocal';

// ---------- Investimento Local (§2º) ----------

interface InvestLocalInput {
  polisId: string;
  projectId: string;
  amount: number;
  justification: string;
}

interface InvestLocalResult {
  investmentId: string;
  duplicate: boolean;
  amount: number;
  leaderUid: string;
  ledgerTransactionId: string;
}

/**
 * Investimento Local — poder exclusivo do Tribuno dentro do orçamento já concedido (§2º), sem
 * aprovação do Conselho. Quem grava é a TYTO.club-API (`POST /api/polis/:polisId/investments`): ela
 * confere que quem chama é o Tribuno, deduz o líder do Projeto e a Pólis dele, e faz débito do
 * orçamento, crédito, Ledger e aviso ao líder na mesma transação. `requestId` torna o clique
 * idempotente (dois cliques = um investimento).
 */
export async function investLocal(input: InvestLocalInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor do investimento deve ser um inteiro maior que zero.');
  if (!input.justification.trim()) throw new Error('Todo investimento local exige justificativa.');

  const user = await waitForAuthUser();
  const response = await fetch(`${API_URL}/api/polis/${encodeURIComponent(input.polisId)}/investments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
    body: JSON.stringify({
      projectId: input.projectId,
      amount: input.amount,
      justification: input.justification.trim(),
      requestId: crypto.randomUUID(),
    }),
  });

  const text = await response.text();
  let body: { success?: boolean; data?: InvestLocalResult; message?: string } | null = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`A API retornou uma resposta inválida (${response.status}).`);
  }
  if (!response.ok || !body?.data) throw new Error(body?.message ?? `Erro na requisição (${response.status}).`);
  return body.data.investmentId;
}

// ---------- Destaque Local (§3º) ----------

interface GrantDestaqueLocalInput {
  polisId: string;
  projectId: string;
  projectTitle: string;
  justification: string;
  grantedByUid: string;
  grantedByName: string;
}

export async function grantDestaqueLocal(input: GrantDestaqueLocalInput): Promise<string> {
  if (!input.justification.trim()) throw new Error('Todo Destaque Local exige justificativa.');
  const docRef = await addDoc(collection(db, 'destaques_locais'), {
    polisId: input.polisId,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    justification: input.justification.trim(),
    grantedByUid: input.grantedByUid,
    grantedByName: input.grantedByName,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// ---------- Parceria Local (§4º) ----------

interface ProposeParceriaLocalInput {
  polisId: string;
  projectAId: string;
  projectATitle: string;
  projectALeaderUid: string;
  projectBId: string;
  projectBTitle: string;
  projectBLeaderUid: string;
  proposedByUid: string;
  proposedByName: string;
}

export async function proposeParceriaLocal(input: ProposeParceriaLocalInput): Promise<string> {
  const docRef = await addDoc(collection(db, 'parcerias_locais'), {
    polisId: input.polisId,
    projectAId: input.projectAId,
    projectATitle: input.projectATitle,
    projectALeaderUid: input.projectALeaderUid,
    projectBId: input.projectBId,
    projectBTitle: input.projectBTitle,
    projectBLeaderUid: input.projectBLeaderUid,
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    consentA: false,
    consentB: false,
    status: 'pending_consent',
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers([input.projectALeaderUid, input.projectBLeaderUid], {
    title: 'Parceria Local proposta',
    message: `${input.proposedByName} propôs reconhecer uma parceria entre "${input.projectATitle}" e "${input.projectBTitle}" — exige consentimento dos dois líderes.`,
    type: 'info',
  });

  return docRef.id;
}

export async function respondParceriaLocalConsent(parceriaId: string, leaderUid: string, accept: boolean): Promise<void> {
  const ref = doc(db, 'parcerias_locais', parceriaId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Parceria não encontrada.');
    const parceria = snap.data() as ParceriaLocal;
    if (parceria.status !== 'pending_consent') throw new Error('Esta parceria já foi decidida.');

    if (!accept) {
      transaction.update(ref, { status: 'declined' });
      return;
    }

    if (parceria.projectALeaderUid === leaderUid) {
      transaction.update(ref, { consentA: true, status: parceria.consentB ? 'active' : 'pending_consent' });
    } else if (parceria.projectBLeaderUid === leaderUid) {
      transaction.update(ref, { consentB: true, status: parceria.consentA ? 'active' : 'pending_consent' });
    } else {
      throw new Error('Só os líderes técnicos dos projetos envolvidos podem responder.');
    }
  });
}
