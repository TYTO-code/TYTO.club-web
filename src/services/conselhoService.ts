import { doc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Concede a cadeira de Conselheiro (Carta Institucional, Art. III) a um membro.
 * Torná-lo admin é um EFEITO desse ato, não uma ação separada — "apenas os
 * Conselheiros estejam como admin". As duas escritas acontecem no mesmo batch
 * para nunca deixar `users/{uid}.conselheiro` e `admins/{uid}` fora de sincronia.
 */
export async function grantConselheiro(uid: string, countryCode: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { conselheiro: true });
  batch.set(doc(db, 'admins', uid), { countryCode }, { merge: true });
  await batch.commit();
}

export async function revokeConselheiro(uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { conselheiro: false });
  batch.delete(doc(db, 'admins', uid));
  await batch.commit();
}

/** Remove o acesso de admin de uma conta que nunca foi de fato um Conselheiro
 * concedido por este fluxo (ex.: admins herdados de antes desta Carta existir). */
export async function revokeLegacyAdmin(uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'admins', uid));
  await batch.commit();
}
