import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { closeMandate, openMandate } from './mandateService';
import { createNotificationsForUsers } from './notificationService';
import type { MandateEndReason, MandateOrigin } from '../types/mandate';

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
export async function grantConselheiro(
  uid: string,
  countryCode: string,
  name: string,
  tier: string,
  origin: MandateOrigin = 'concessao_administrativa',
  electionId?: string
): Promise<void> {
  // `conselheiroSince` alimenta o desempate por "menor tempo de mandato" da
  // votação de exclusão (Carta, Art. IV) — regravado a cada concessão, mesmo
  // pra quem já foi Conselheiro antes, porque o que importa é o mandato atual.
  await updateDoc(doc(db, 'users', uid), { conselheiro: true, admin: true, countryCode, conselheiroSince: serverTimestamp() });
  await openMandate({ role: 'conselheiro', uid, name, countryCode, tierAtStart: tier, origin, electionId });
}

/**
 * Revoga a cadeira de Conselheiro. Também revoga `dominatium` — o Art. II é
 * explícito: o Representante é removido "automaticamente, se deixar de ser
 * Conselheiro" — nunca sobrevive sozinho à perda do assento que o originou.
 */
export async function revokeConselheiro(uid: string, reason: MandateEndReason = 'fim_de_mandato'): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { conselheiro: false, admin: false, dominatium: false });
  await closeMandate(uid, 'conselheiro', reason);
  await closeMandate(uid, 'rex', reason);
}

/**
 * Renúncia — o próprio Conselheiro comunica ao Conselho e ao Dominatium
 * (Carta, Art. IV, "Renúncia"), efeito imediato, sem aprovação. Mesmo efeito
 * de encerramento do impeachment/exclusão: revoga a cadeira e, se houver, o
 * Rex; a vaga resultante já aparece em `CouncilCompositionPanel.tsx`
 * ("Abrir eleição") como qualquer outra vaga.
 */
export async function renounceConselheiro(uid: string, countryCode: string, name: string): Promise<void> {
  await revokeConselheiro(uid, 'renuncia');

  const remaining = await findSittingConselheiros(countryCode);
  const rexSnap = await getDocs(query(collection(db, 'users'), where('dominatium', '==', true)));

  const audience = [...remaining, ...rexSnap.docs.map((d) => d.id)];
  if (audience.length > 0) {
    await createNotificationsForUsers(audience, {
      title: 'Renúncia de Conselheiro',
      message: `${name} renunciou à cadeira de Conselheiro do país. A vaga segue o processo normal de eleição.`,
      type: 'alert',
    });
  }
}

/** Remove o acesso de admin de uma conta que nunca foi de fato um Conselheiro
 * concedido por este fluxo (ex.: admins herdados de antes desta Carta existir). */
export async function revokeLegacyAdmin(uid: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { admin: false });
}

/** Rex em exercício de um país, se houver — usado antes de conceder um novo mandato (só um assento por país). */
export async function findSittingRex(countryCode: string): Promise<string | null> {
  const snap = await getDocs(query(collection(db, 'users'), where('dominatium', '==', true), where('countryCode', '==', countryCode)));
  return snap.docs[0]?.id ?? null;
}

/**
 * Concede o mandato de Rex no Dominatium (Carta Institucional, Art. II — o cargo é chamado "Rex"
 * na Carta; o campo `users/{uid}.dominatium` é o nome legado do dado, mantido por não valer a pena
 * uma migração de produção só por nomenclatura) a um membro — "obrigatoriamente um dos próprios
 * Conselheiros em exercício". Só um por país: revoga qualquer Rex anterior do mesmo país antes de
 * conceder, já que a Carta descreve um único assento por país, e o Firestore não valida essa
 * unicidade sozinho.
 */
export async function grantRex(
  uid: string,
  countryCode: string,
  name: string,
  tier: string,
  previousRexUid?: string,
  origin: MandateOrigin = 'concessao_administrativa',
  electionId?: string
): Promise<void> {
  if (previousRexUid && previousRexUid !== uid) {
    await updateDoc(doc(db, 'users', previousRexUid), { dominatium: false });
    await closeMandate(previousRexUid, 'rex', 'fim_de_mandato');
  }
  await updateDoc(doc(db, 'users', uid), { dominatium: true, countryCode });
  await openMandate({ role: 'rex', uid, name, countryCode, tierAtStart: tier, origin, electionId });
}

export async function revokeRex(uid: string, reason: MandateEndReason = 'fim_de_mandato'): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { dominatium: false });
  await closeMandate(uid, 'rex', reason);
}
