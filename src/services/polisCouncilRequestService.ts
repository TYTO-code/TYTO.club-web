import { addDoc, collection, doc, getDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { findConselheiroUids } from './polisPotService';
import { addDays } from '../utils/loanEngine';
import type { PolisCouncilRequest, PolisCouncilRequestKind } from '../types/polisCouncilRequest';

const REQUEST_WINDOW_DAYS = 7;

interface ProposeInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  kind: PolisCouncilRequestKind;
  proposedByUid: string;
  proposedByName: string;
  description: string;
}

/**
 * O Tribuno submete uma solicitação ao Conselho Régio (`docs/ADMINISTRACAO_POLIS.md`
 * Art. 5º) — só `estrutura_administrativa` ganha `closesAt`, porque é a única
 * das três instâncias com aprovação automática por silêncio (§4º); as outras
 * duas (`afeta_outra_polis`, `aciona_guarda`) exigem decisão ativa (§5º).
 */
export async function proposePolisCouncilRequest(input: ProposeInput): Promise<string> {
  if (!input.description.trim()) {
    throw new Error('Toda solicitação ao Conselho exige uma descrição.');
  }

  const docRef = await addDoc(collection(db, 'polis_council_requests'), {
    polisId: input.polisId,
    polisName: input.polisName,
    countryCode: input.countryCode,
    kind: input.kind,
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    description: input.description.trim(),
    status: 'pending_approval',
    createdAt: serverTimestamp(),
    ...(input.kind === 'estrutura_administrativa'
      ? { closesAt: Timestamp.fromDate(addDays(new Date(), REQUEST_WINDOW_DAYS)) }
      : {}),
  });

  const conselheiroUids = await findConselheiroUids(input.countryCode);
  if (conselheiroUids.length > 0) {
    await createNotificationsForUsers(conselheiroUids, {
      title: 'Solicitação de Polis ao Conselho',
      message: `${input.proposedByName} (${input.polisName}) abriu uma solicitação: "${input.description}".`,
      type: 'alert',
    });
  }

  return docRef.id;
}

export async function decidePolisCouncilRequest(
  requestId: string,
  decidedByUid: string,
  decision: 'approved' | 'denied',
  note: string,
  autoApproved = false
): Promise<PolisCouncilRequest> {
  const requestRef = doc(db, 'polis_council_requests', requestId);
  const snap = await getDoc(requestRef);
  if (!snap.exists()) throw new Error('Solicitação não encontrada.');

  const request = { id: snap.id, ...(snap.data() as Omit<PolisCouncilRequest, 'id'>) };
  if (request.status !== 'pending_approval') {
    throw new Error('Esta solicitação já foi decidida.');
  }

  await updateDoc(requestRef, {
    status: decision,
    decidedByUid,
    decidedAt: serverTimestamp(),
    decisionNote: note.trim(),
    ...(autoApproved ? { autoApproved: true } : {}),
  });

  await createNotificationsForUsers([request.proposedByUid], {
    title: decision === 'approved' ? 'Solicitação ao Conselho aprovada' : 'Solicitação ao Conselho negada',
    message: `Sua solicitação "${request.description}" pra ${request.polisName} foi ${decision === 'approved' ? 'aprovada' : 'negada'}${note.trim() ? `: "${note.trim()}"` : '.'}`,
    type: decision === 'approved' ? 'success' : 'alert',
  });

  return { ...request, status: decision };
}

/**
 * Aprovação automática por silêncio (Art. 5º §4º) — só se aplica a
 * `estrutura_administrativa`; reativa, mesmo padrão de `resolveEleicaoIfDue`.
 */
export async function resolvePolisCouncilRequestIfDue(requestId: string, triggeredByUid: string): Promise<void> {
  const requestRef = doc(db, 'polis_council_requests', requestId);
  const snap = await getDoc(requestRef);
  if (!snap.exists()) return;

  const request = { id: snap.id, ...(snap.data() as Omit<PolisCouncilRequest, 'id'>) };
  if (request.status !== 'pending_approval' || request.kind !== 'estrutura_administrativa') return;

  const closesAt = request.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return;

  await decidePolisCouncilRequest(requestId, triggeredByUid, 'approved', 'Aprovada automaticamente — prazo de 7 dias sem decisão.', true);
}
