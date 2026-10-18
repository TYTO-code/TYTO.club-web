import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';

/**
 * Concede a condição de Dux Vecturium (Carta Institucional, Art. VI). Mudança institucional: antes
 * concedida pelo Conselho Régio (qualquer admin, pelos cards de membros); agora só o Rex
 * (Dominatium) do reino do membro concede, pelo seu painel na Central do Rex — `firestore.rules`
 * exige `isDominatiumFor(countryCode)` e que a escrita toque só este campo.
 */
export async function grantDux(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { duxVecturium: true });
  await createNotificationsForUsers([uid], {
    title: 'Nomeado Dux Vecturium',
    message: 'Você foi nomeado Dux Vecturium pelo Rex do seu reino (Art. VI).',
    type: 'success',
  });
}

/** Revoga a condição de Dux Vecturium — pelo Rex, a qualquer momento (Art. VI). */
export async function revokeDux(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { duxVecturium: false });
}
