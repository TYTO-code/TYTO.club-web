import { addDoc, collection, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import type { ReservaDinheiroReal, ReservaRequest } from '../types/reservaDinheiroReal';

export function formatReais(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Converte um valor digitado em reais (string, aceita vírgula) pra centavos inteiros. */
export function parseReaisToCents(value: string): number {
  const normalized = value.replace(/\./g, '').replace(',', '.');
  const reais = Number(normalized);
  if (!Number.isFinite(reais)) return NaN;
  return Math.round(reais * 100);
}

export async function getReservaDinheiroReal(countryCode: string): Promise<ReservaDinheiroReal> {
  const snap = await getDoc(doc(db, 'reserva_dinheiro_real', countryCode));
  return {
    countryCode,
    balanceCents: (snap.data()?.balanceCents as number | undefined) ?? 0,
    updatedAt: snap.data()?.updatedAt,
    updatedByUid: snap.data()?.updatedByUid,
  };
}

/**
 * Ajuste manual do saldo — decisão explícita de v1: sem alimentação automática (não há integração
 * com a Holding/gateway de pagamento), então um admin registra o valor já repassado por fora.
 */
export async function setReservaBalance(countryCode: string, balanceCents: number, adminUid: string): Promise<void> {
  await setDoc(doc(db, 'reserva_dinheiro_real', countryCode), { balanceCents, updatedAt: serverTimestamp(), updatedByUid: adminUid }, { merge: true });
}

interface RequestReservaInput {
  countryCode: string;
  polisId?: string;
  polisName?: string;
  requestedByUid: string;
  requestedByName: string;
  amountCents: number;
  justification: string;
}

/** Pedido ao Conselho — mesmo pedido tanto pra atividade de integração da Polis (Art. 8º §3º) quanto pra uso direto do reino. */
export async function requestReserva(input: RequestReservaInput): Promise<string> {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error('O valor deve ser maior que zero.');
  if (!input.justification.trim()) throw new Error('Todo pedido exige justificativa.');

  const docRef = await addDoc(collection(db, 'reserva_requests'), {
    countryCode: input.countryCode,
    ...(input.polisId ? { polisId: input.polisId } : {}),
    ...(input.polisName ? { polisName: input.polisName } : {}),
    requestedByUid: input.requestedByUid,
    requestedByName: input.requestedByName,
    amountCents: input.amountCents,
    justification: input.justification.trim(),
    status: 'pending_approval',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function approveReservaRequest(requestId: string, adminUid: string): Promise<void> {
  const ref = doc(db, 'reserva_requests', requestId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pedido não encontrado.');
  const request = snap.data() as ReservaRequest;
  if (request.status !== 'pending_approval') throw new Error('Este pedido já foi decidido.');

  await updateDoc(ref, { status: 'approved', decidedByUid: adminUid, decidedAt: serverTimestamp() });
  await setDoc(
    doc(db, 'reserva_dinheiro_real', request.countryCode),
    { balanceCents: increment(-request.amountCents), updatedAt: serverTimestamp(), updatedByUid: adminUid },
    { merge: true }
  );
  await createNotificationsForUsers([request.requestedByUid], {
    title: 'Pedido à Reserva de Dinheiro Real aprovado',
    message: `Seu pedido de ${(request.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} foi aprovado.`,
    type: 'success',
  });
}

export async function denyReservaRequest(requestId: string, adminUid: string, reason: string): Promise<void> {
  const ref = doc(db, 'reserva_requests', requestId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pedido não encontrado.');
  const request = snap.data() as ReservaRequest;
  if (request.status !== 'pending_approval') throw new Error('Este pedido já foi decidido.');
  await updateDoc(ref, { status: 'denied', decidedByUid: adminUid, decidedAt: serverTimestamp(), denyReason: reason.trim() });
}

/** Comprovante de gasto — registrado depois do repasse real acontecer fora do app. */
export async function registerReservaComprovante(requestId: string, comprovante: string): Promise<void> {
  await updateDoc(doc(db, 'reserva_requests', requestId), { comprovante: comprovante.trim() });
}

export async function listReservaRequests(countryCode: string): Promise<ReservaRequest[]> {
  const snap = await getDocs(query(collection(db, 'reserva_requests'), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReservaRequest, 'id'>) }));
}
