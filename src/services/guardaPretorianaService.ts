import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import { createNotificationsForUsers } from './notificationService';
import type { GuardaMember, GuardaRequest, GuardaRequestKind } from '../types/guardaPretoriana';

// ---------- Composição (Art. 2º) ----------

/**
 * Nomeação direta pelo Rex (Dominatium) do reino (§2º). Mudança institucional: antes era indicação
 * do Conselho Régio, completa só com ratificação separada do Dominatium; agora o Rex nomeia e
 * remove sozinho, pelo seu painel na Central do Rex — sem indicação nem ratificação em duas etapas.
 */
export async function appointGuardaMember(uid: string, name: string, countryCode: string, appointedByUid: string, appointedByName: string): Promise<string> {
  const docRef = await addDoc(collection(db, 'guarda_pretoriana_members'), {
    uid,
    name,
    countryCode,
    nominatedByUid: appointedByUid,
    nominatedByName: appointedByName,
    status: 'active',
    createdAt: serverTimestamp(),
  });
  await createNotificationsForUsers([uid], {
    title: 'Nomeado para a Guarda Pretoriana',
    message: 'Você foi nomeado para a Guarda Pretoriana pelo Rex do seu reino.',
    type: 'success',
  });
  return docRef.id;
}

/** Destituição — pelo Rex que nomeou, a qualquer momento (§3º). */
export async function removeGuardaMember(memberId: string, adminUid: string, reason: string): Promise<void> {
  await updateDoc(doc(db, 'guarda_pretoriana_members', memberId), {
    status: 'removed',
    removedByUid: adminUid,
    removedAt: serverTimestamp(),
    removedReason: reason.trim() || 'Não especificado',
  });
}

export async function listActiveGuardaMembers(countryCode: string): Promise<GuardaMember[]> {
  const snap = await getDocs(
    query(collection(db, 'guarda_pretoriana_members'), where('countryCode', '==', countryCode), where('status', '==', 'active'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GuardaMember, 'id'>) }));
}

// ---------- Acionamento (Art. 4º) ----------

interface RequestGuardaInput {
  kind: GuardaRequestKind;
  countryCode: string;
  requestedByUid: string;
  requestedByName: string;
  scope: string;
}

/**
 * Abre um pedido de atuação (Art. 4º). `incidente_ativo` começa a contenção imediatamente
 * (`in_progress`, §4º) — nenhuma aprovação prévia é exigida, de quem quer que reporte.
 * `solicitacao_padrao` exige aprovação do Conselho/Dominatium antes de executar.
 */
export async function requestGuardaAction(input: RequestGuardaInput): Promise<string> {
  if (!input.scope.trim()) throw new Error('Todo pedido exige escopo — o que precisa ser feito, e por quê (§3º).');

  const docRef = await addDoc(collection(db, 'guarda_requests'), {
    kind: input.kind,
    countryCode: input.countryCode,
    requestedByUid: input.requestedByUid,
    requestedByName: input.requestedByName,
    scope: input.scope.trim(),
    status: input.kind === 'incidente_ativo' ? 'in_progress' : 'pending_approval',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function approveGuardaRequest(requestId: string, adminUid: string): Promise<void> {
  const ref = doc(db, 'guarda_requests', requestId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pedido não encontrado.');
  const request = snap.data() as GuardaRequest;
  if (request.status !== 'pending_approval') throw new Error('Este pedido já foi decidido.');
  await updateDoc(ref, { status: 'in_progress', decidedByUid: adminUid, decidedAt: serverTimestamp() });
}

export async function denyGuardaRequest(requestId: string, adminUid: string, reason: string): Promise<void> {
  const ref = doc(db, 'guarda_requests', requestId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pedido não encontrado.');
  const request = snap.data() as GuardaRequest;
  if (request.status !== 'pending_approval') throw new Error('Este pedido já foi decidido.');
  await updateDoc(ref, { status: 'denied', decidedByUid: adminUid, decidedAt: serverTimestamp(), denyReason: reason.trim() });
}

/**
 * Registro do resultado — quem autorizou, escopo, ações e resultado (§6º). Se houver custo em
 * Dracmas, ele é debitado de fato do Pote Régio: o valor é destruído (BURN), não transferido a
 * ninguém — é o custo da operação, não um pagamento a um destinatário.
 */
export async function resolveGuardaRequest(requestId: string, _resolvedByUid: string | undefined, actionsTaken: string, result: string, costDracmas?: number): Promise<void> {
  if (costDracmas && costDracmas > 0 && !Number.isInteger(costDracmas)) throw new Error('O custo em Dracmas deve ser um inteiro.');
  await governancePost(`/api/guarda/requests/${encodeURIComponent(requestId)}/resolve`, {
    actionsTaken: actionsTaken.trim(),
    result: result.trim(),
    ...(costDracmas && costDracmas > 0 ? { costDracmas } : {}),
  });
}
