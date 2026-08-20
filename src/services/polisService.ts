import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { PolisOperationalRole } from '../types/polis';

export async function createPolis(name: string, countryCode: string): Promise<void> {
  await addDoc(collection(db, 'polis'), {
    name,
    countryCode,
    tribunoUid: null,
    createdAt: serverTimestamp(),
  });
}

/** Aplica o vencedor de uma eleição de Tribuno (Carta Institucional, Art. V) — ver `electionService.ts`. */
export async function assignTribuno(polisId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, 'polis', polisId), { tribunoUid: uid });
}

/**
 * Nomeação de responsável operacional local — poder exclusivo do Tribuno
 * (`docs/ADMINISTRACAO_POLIS.md` Art. 2º §2º-§3º). Recebe a lista atual (já
 * carregada pela página) e grava a lista completa de volta, já que é um
 * array de objetos — não dá pra usar arrayUnion/arrayRemove por igualdade.
 */
export async function nominateOperationalRole(
  polisId: string,
  currentRoles: PolisOperationalRole[],
  nomination: { uid: string; name: string; role: string }
): Promise<void> {
  const nextRoles: PolisOperationalRole[] = [
    ...currentRoles,
    { ...nomination, nominatedAt: new Date().toISOString() },
  ];
  await updateDoc(doc(db, 'polis', polisId), { operationalRoles: nextRoles });
}

export async function removeOperationalRole(
  polisId: string,
  currentRoles: PolisOperationalRole[],
  uid: string
): Promise<void> {
  const nextRoles = currentRoles.filter((entry) => entry.uid !== uid);
  await updateDoc(doc(db, 'polis', polisId), { operationalRoles: nextRoles });
}
