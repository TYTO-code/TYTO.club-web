import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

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
