import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export async function createPolis(name: string, countryCode: string): Promise<void> {
  await addDoc(collection(db, 'polis'), {
    name,
    countryCode,
    tribunoUid: null,
    createdAt: serverTimestamp(),
  });
}
