import { collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';

/** Conselheiros de fato de um país — mesma query já usada em `disputeService.ts`/`nationalLoanService.ts`. */
export async function findSittingConselheiros(countryCode: string): Promise<string[]> {
  const snap = await getDocs(query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => d.id);
}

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

/**
 * Revoga a cadeira de Conselheiro. Também revoga `dominatium` — o Art. II é
 * explícito: o Representante é removido "automaticamente, se deixar de ser
 * Conselheiro" — nunca sobrevive sozinho à perda do assento que o originou.
 */
export async function revokeConselheiro(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { conselheiro: false, admin: false, dominatium: false });
}

/** Remove o acesso de admin de uma conta que nunca foi de fato um Conselheiro
 * concedido por este fluxo (ex.: admins herdados de antes desta Carta existir). */
export async function revokeLegacyAdmin(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { admin: false });
}

/**
 * Concede o mandato de Representante no Dominatium (Art. II) — "obrigatoriamente
 * um dos próprios Conselheiros em exercício". Só um por país: revoga qualquer
 * outro Representante do mesmo país antes de conceder, já que a Carta descreve
 * um único assento por país, e o Firestore não valida essa unicidade sozinho.
 */
export async function grantDominatium(uid: string, countryCode: string, previousRepresentativeUid?: string): Promise<void> {
  if (previousRepresentativeUid && previousRepresentativeUid !== uid) {
    await updateDoc(doc(db, 'users', previousRepresentativeUid), { dominatium: false });
  }
  await updateDoc(doc(db, 'users', uid), { dominatium: true, countryCode });
}

export async function revokeDominatium(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { dominatium: false });
}
