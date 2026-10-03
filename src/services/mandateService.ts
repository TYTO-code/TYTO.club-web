import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import type { Mandate, MandateEndReason, MandateOrigin, MandateRole } from '../types/mandate';

interface OpenMandateInput {
  role: MandateRole;
  uid: string;
  name: string;
  countryCode: string;
  polisId?: string;
  polisName?: string;
  tierAtStart: string;
  origin: MandateOrigin;
  electionId?: string;
}

/** Abre um registro de mandato (`docs/REGISTRO_CONSELHEIROS.md` / `docs/REGISTRO_REX.md` Art. 3º §1º). */
export async function openMandate(input: OpenMandateInput): Promise<string> {
  const docRef = await addDoc(collection(db, 'mandates'), {
    role: input.role,
    uid: input.uid,
    name: input.name,
    countryCode: input.countryCode,
    ...(input.polisId ? { polisId: input.polisId } : {}),
    ...(input.polisName ? { polisName: input.polisName } : {}),
    tierAtStart: input.tierAtStart,
    origin: input.origin,
    ...(input.electionId ? { electionId: input.electionId } : {}),
    startedAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Encerra o mandato em curso de `uid` pro `role` dado (Art. 3º §4º). Sem
 * `runTransaction`: o volume esperado (no máx. 1 mandato em aberto por
 * uid+role) torna a corrida improvável, e todo caller já é admin.
 */
export async function closeMandate(uid: string, role: MandateRole, reason: MandateEndReason): Promise<void> {
  // `endedAt` nunca é gravado como `null` explicitamente (só ausente) — Firestore não bate `==`
  // contra campo ausente, então filtra no cliente por quem realmente não tem o campo.
  const openSnap = await getDocs(query(collection(db, 'mandates'), where('uid', '==', uid), where('role', '==', role)));
  const openMandateDoc = openSnap.docs.find((d) => !d.data().endedAt);

  if (!openMandateDoc) return;

  await updateDoc(doc(db, 'mandates', openMandateDoc.id), {
    endedAt: serverTimestamp(),
    endReason: reason,
  });
}

/**
 * O Conselho decide manter o Rex atual em vez de abrir nova eleição ao completar o prazo de 1 ano
 * (Art. II, "Duração do mandato") — reinicia o aviso por mais 1 ano. Ver nota no tipo `Mandate`.
 */
export async function acknowledgeMandateDuration(mandateId: string): Promise<void> {
  await updateDoc(doc(db, 'mandates', mandateId), { durationWarningAcknowledgedAt: serverTimestamp() });
}

export async function listMandates(uid: string): Promise<Mandate[]> {
  const snap = await getDocs(query(collection(db, 'mandates'), where('uid', '==', uid)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Mandate, 'id'>) }));
}

export async function listCountryMandates(countryCode: string): Promise<Mandate[]> {
  const snap = await getDocs(query(collection(db, 'mandates'), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Mandate, 'id'>) }));
}

export async function getUserTier(uid: string): Promise<string> {
  const snap = await getDoc(doc(db, 'users', uid));
  return (snap.data()?.tier as string | undefined) ?? '';
}
