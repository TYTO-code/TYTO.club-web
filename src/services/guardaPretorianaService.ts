import { formatDracmas } from '../utils/dracmas';
import { addDoc, collection, doc, getDoc, getDocs, increment, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId, SYSTEM_BURN } from '../types/ledger';
import type { GuardaMember, GuardaRequest, GuardaRequestKind } from '../types/guardaPretoriana';

// ---------- Composição (Art. 2º) ----------

/** Indicação pelo Conselho Régio — completa-se só com ratificação do Dominatium (§2º). */
export async function nominateGuardaMember(uid: string, name: string, countryCode: string, nominatedByUid: string, nominatedByName: string): Promise<string> {
  const docRef = await addDoc(collection(db, 'guarda_pretoriana_members'), {
    uid,
    name,
    countryCode,
    nominatedByUid,
    nominatedByName,
    status: 'pending_ratification',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

/** Ratificação — ato administrativo de registro do Dominatium, não votação (§2º). */
export async function ratifyGuardaMember(memberId: string, adminUid: string): Promise<void> {
  const ref = doc(db, 'guarda_pretoriana_members', memberId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Membro não encontrado.');
  const member = snap.data() as GuardaMember;
  if (member.status !== 'pending_ratification') throw new Error('Este membro já foi decidido.');

  await updateDoc(ref, { status: 'active', ratifiedByUid: adminUid, ratifiedAt: serverTimestamp() });
  await createNotificationsForUsers([member.uid], {
    title: 'Ratificado na Guarda Pretoriana',
    message: 'Sua nomeação pra Guarda Pretoriana foi ratificada pelo Dominatium.',
    type: 'success',
  });
}

/** Destituição — pelo Conselho que nomeou, ou pelo Dominatium por avocação (§3º). */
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
    query(collection(db, 'guarda_pretoriana_members'), where('countryCode', '==', countryCode), where('status', 'in', ['pending_ratification', 'active']))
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
export async function resolveGuardaRequest(requestId: string, resolvedByUid: string, actionsTaken: string, result: string, costDracmas?: number): Promise<void> {
  const ref = doc(db, 'guarda_requests', requestId);

  if (costDracmas && costDracmas > 0) {
    if (!Number.isInteger(costDracmas)) throw new Error('O custo em Dracmas deve ser um inteiro.');

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(ref);
      if (!snap.exists()) throw new Error('Pedido não encontrado.');
      const request = snap.data() as GuardaRequest;
      if (request.status !== 'in_progress') throw new Error('Este pedido não está em andamento.');

      const potRef = doc(db, 'national_pots', request.countryCode);
      const potSnap = await transaction.get(potRef);
      const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
      const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
      if (balance - reserved < costDracmas) {
        throw new Error(`Saldo disponível insuficiente no Pote Régio (disponível: ${formatDracmas(balance - reserved)}).`);
      }

      const ledgerMeta = await readLedgerMeta(transaction);
      writeLedgerEntry(transaction, ledgerMeta, {
        type: 'BURN',
        origin: potAccountId(request.countryCode),
        destination: SYSTEM_BURN,
        amount: costDracmas,
        reason: `Guarda Pretoriana — ${request.scope}`,
        authorizedBy: resolvedByUid,
        sourceRef: { type: 'guarda_pretoriana', id: requestId },
      });
      transaction.set(potRef, { balance: increment(-costDracmas) }, { merge: true });

      transaction.update(ref, {
        status: 'resolved',
        actionsTaken: actionsTaken.trim(),
        result: result.trim(),
        resolvedAt: serverTimestamp(),
        costDracmas,
      });
    });
    return;
  }

  await updateDoc(ref, {
    status: 'resolved',
    actionsTaken: actionsTaken.trim(),
    result: result.trim(),
    resolvedAt: serverTimestamp(),
  });
}
