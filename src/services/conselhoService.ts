import { doc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Concede a cadeira de Conselheiro (Carta Institucional, Art. III) a um membro.
 * Torná-lo admin é um EFEITO desse ato, não uma ação separada — "apenas os
 * Conselheiros estejam como admin". Três escritas no mesmo batch, pra nunca
 * ficarem fora de sincronia:
 *  - `users/{uid}.conselheiro`   — fonte de verdade institucional (Art. III);
 *  - `admins/{uid}`              — o que as regras do Firestore checam via
 *                                   `isGlobalAdmin()` pra liberar escrita real;
 *  - `users/{uid}.admin`         — flag separada que a própria UI (Dashboard,
 *                                   ProjectDashboard, Members) usa só pra decidir
 *                                   se mostra o Painel do Conselheiro/controles
 *                                   de admin. Sem isso, a pessoa ganharia acesso
 *                                   de verdade mas o app nunca mostraria o botão.
 */
export async function grantConselheiro(uid: string, countryCode: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { conselheiro: true, admin: true });
  batch.set(doc(db, 'admins', uid), { countryCode }, { merge: true });
  await batch.commit();
}

export async function revokeConselheiro(uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { conselheiro: false, admin: false });
  batch.delete(doc(db, 'admins', uid));
  await batch.commit();
}

/** Remove o acesso de admin de uma conta que nunca foi de fato um Conselheiro
 * concedido por este fluxo (ex.: admins herdados de antes desta Carta existir). */
export async function revokeLegacyAdmin(uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), { admin: false });
  batch.delete(doc(db, 'admins', uid));
  await batch.commit();
}
