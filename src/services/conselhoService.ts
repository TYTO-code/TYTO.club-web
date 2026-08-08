import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Concede a cadeira de Conselheiro (Carta Institucional, Art. III) a um membro.
 * Torná-lo admin é um EFEITO desse ato, não uma ação separada — "apenas os
 * Conselheiros estejam como admin". As regras reais do Firestore checam admin
 * via `users/{uid}.admin == true` diretamente (não existe coleção `admins`
 * separada) — então uma única escrita já basta e nunca fica fora de sincronia.
 */
export async function grantConselheiro(uid: string, countryCode: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { conselheiro: true, admin: true, countryCode });
}

export async function revokeConselheiro(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { conselheiro: false, admin: false });
}

/** Remove o acesso de admin de uma conta que nunca foi de fato um Conselheiro
 * concedido por este fluxo (ex.: admins herdados de antes desta Carta existir). */
export async function revokeLegacyAdmin(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { admin: false });
}
