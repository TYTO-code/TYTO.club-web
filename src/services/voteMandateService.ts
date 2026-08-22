import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import type { VoteMandate } from '../types/voteMandate';

interface RecordVoteMandateInput {
  countryCode: string;
  authorUid: string;
  authorName: string;
  instruction: string;
  targetCaseId?: string;
  targetCaseTitle?: string;
}

/** Registra um Mandato de Voto — a deliberação já aconteceu fora do app; isto só grava o resultado já combinado pelo Conselho, visível só ao Rex (regra do Firestore). */
export async function recordVoteMandate(input: RecordVoteMandateInput): Promise<string> {
  if (!input.instruction.trim()) throw new Error('Toda instrução precisa de texto.');

  const docRef = await addDoc(collection(db, 'vote_mandates'), {
    countryCode: input.countryCode,
    authorUid: input.authorUid,
    authorName: input.authorName,
    instruction: input.instruction.trim(),
    ...(input.targetCaseId ? { targetCaseId: input.targetCaseId, targetCaseTitle: input.targetCaseTitle ?? '' } : {}),
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

/** Mandatos escritos pelo próprio autor — visão de registro pessoal do Conselheiro que os escreveu. */
export async function listMyVoteMandates(authorUid: string): Promise<VoteMandate[]> {
  const snap = await getDocs(query(collection(db, 'vote_mandates'), where('authorUid', '==', authorUid)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VoteMandate, 'id'>) }));
}

/** Todos os mandatos de voto do país — só o Rex de fato consegue ler isso (regra do Firestore restringe a `isDominatiumFor`). */
export async function listCountryVoteMandates(countryCode: string): Promise<VoteMandate[]> {
  const snap = await getDocs(query(collection(db, 'vote_mandates'), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VoteMandate, 'id'>) }));
}
