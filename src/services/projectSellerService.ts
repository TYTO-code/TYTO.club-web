import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import type { ProjectSellerRequest } from '../types/projectSellerRequest';

function leaderUidsFromMembers(members: Record<string, string>): string[] {
  return Object.entries(members)
    .filter(([, role]) => role === 'leader')
    .map(([uid]) => uid);
}

async function getProjectMembers(projectId: string): Promise<Record<string, string>> {
  const snap = await getDoc(doc(db, 'project_stats', projectId));
  if (!snap.exists()) throw new Error('Projeto não encontrado.');
  return (snap.data()?.members as Record<string, string> | undefined) ?? {};
}

export async function hasOpenSellerRequest(projectId: string, sellerUid: string): Promise<boolean> {
  const snap = await getDocs(
    query(
      collection(db, 'project_seller_requests'),
      where('projectId', '==', projectId),
      where('sellerUid', '==', sellerUid)
    )
  );
  return snap.docs.some((d) => d.data().status === 'pending_approval');
}

interface RequestSellerLinkInput {
  projectId: string;
  projectTitle: string;
  sellerUid: string;
  sellerName: string;
  message?: string;
}

/**
 * Self-service: qualquer membro autenticado propõe se vincular a um projeto
 * como vendedor. Não credita nada — só o líder do projeto (ou admin) decide,
 * via `approveSellerRequest`, que é quem de fato grava `members.{uid}='seller'`.
 */
export async function requestSellerLink(input: RequestSellerLinkInput): Promise<string> {
  const members = await getProjectMembers(input.projectId);

  if (members[input.sellerUid]) {
    throw new Error('Você já faz parte deste projeto.');
  }

  if (await hasOpenSellerRequest(input.projectId, input.sellerUid)) {
    throw new Error('Você já tem uma solicitação pendente para este projeto.');
  }

  const requestRef = doc(collection(db, 'project_seller_requests'));
  await setDoc(requestRef, {
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    sellerUid: input.sellerUid,
    sellerName: input.sellerName,
    message: input.message?.trim() || '',
    status: 'pending_approval',
    requestedAt: serverTimestamp(),
  });

  const leaderUids = leaderUidsFromMembers(members);
  if (leaderUids.length > 0) {
    await createNotificationsForUsers(leaderUids, {
      title: 'Nova solicitação de vendedor',
      message: `${input.sellerName} quer se vincular a "${input.projectTitle}" como vendedor.`,
      type: 'info',
    });
  }

  return requestRef.id;
}

/** Grava `members.{sellerUid}='seller'` no projeto e marca a solicitação como aprovada, na mesma transação. */
export async function approveSellerRequest(requestId: string, approverUid: string): Promise<ProjectSellerRequest> {
  const requestRef = doc(db, 'project_seller_requests', requestId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(requestRef);
    if (!snap.exists()) throw new Error('Solicitação não encontrada.');

    const request = { id: snap.id, ...(snap.data() as Omit<ProjectSellerRequest, 'id'>) };
    if (request.status !== 'pending_approval') {
      throw new Error('Esta solicitação já foi decidida.');
    }

    const projectRef = doc(db, 'project_stats', request.projectId);
    const projectSnap = await transaction.get(projectRef);
    if (!projectSnap.exists()) throw new Error('Projeto não encontrado.');

    transaction.update(projectRef, { [`members.${request.sellerUid}`]: 'seller' });
    transaction.update(requestRef, {
      status: 'approved',
      decidedByUid: approverUid,
      decidedAt: serverTimestamp(),
    });

    return { ...request, status: 'approved' as const };
  });

  await createNotificationsForUsers([result.sellerUid], {
    title: 'Vínculo de vendedor aprovado',
    message: `Você agora é vendedor de "${result.projectTitle}". Registre vendas para ganhar Dracmas.`,
    type: 'success',
  });

  return result;
}

export async function rejectSellerRequest(
  requestId: string,
  approverUid: string,
  reason?: string
): Promise<ProjectSellerRequest> {
  const requestRef = doc(db, 'project_seller_requests', requestId);
  const snap = await getDoc(requestRef);
  if (!snap.exists()) throw new Error('Solicitação não encontrada.');

  const request = { id: snap.id, ...(snap.data() as Omit<ProjectSellerRequest, 'id'>) };
  if (request.status !== 'pending_approval') {
    throw new Error('Esta solicitação já foi decidida.');
  }

  await updateDoc(requestRef, {
    status: 'rejected',
    decidedByUid: approverUid,
    decidedAt: serverTimestamp(),
    rejectionReason: reason?.trim() || '',
  });

  await createNotificationsForUsers([request.sellerUid], {
    title: 'Vínculo de vendedor recusado',
    message: `Sua solicitação para "${request.projectTitle}" foi recusada${reason ? `: ${reason}` : '.'}`,
    type: 'alert',
  });

  return { ...request, status: 'rejected' };
}
