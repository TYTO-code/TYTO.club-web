import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { closeMandate } from './mandateService';
import { calculateDominatiumQuorum } from '../utils/councilFormulas';
import { addDays } from '../utils/loanEngine';
import type { ConselhoExclusionVote } from '../types/conselhoExclusionVote';

const VOTE_WINDOW_DAYS = 7;

/**
 * Abre a votação secreta-na-interface de exclusão (`CARTA_INSTITUCIONAL.md`
 * Art. IV, "Quando o reino encolhe") — disparada reativamente quando o
 * quadro de assentos mostra Conselheiros em excesso (não há Cloud Functions
 * neste repo). O roster votante é o de Conselheiros em exercício no momento
 * da abertura, congelado como em toda votação desta Carta.
 */
export async function openConselhoExclusionVote(countryCode: string, openedByUid: string, openedByName: string): Promise<string> {
  const votersSnap = await getDocs(
    query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode))
  );
  const eligibleVoterUids = votersSnap.docs.map((d) => d.id);
  const eligibleVoterNames = votersSnap.docs.reduce<Record<string, string>>(
    (acc, d) => ({ ...acc, [d.id]: (d.data().name as string | undefined) ?? 'Conselheiro' }),
    {}
  );

  if (eligibleVoterUids.length < 2) {
    throw new Error('É preciso ao menos 2 Conselheiros em exercício pra abrir uma votação de exclusão.');
  }

  const docRef = await addDoc(collection(db, 'conselho_exclusion_votes'), {
    countryCode,
    eligibleVoterUids,
    eligibleVoterNames,
    votes: {},
    status: 'voting',
    createdAt: serverTimestamp(),
    closesAt: Timestamp.fromDate(addDays(new Date(), VOTE_WINDOW_DAYS)),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Votação de exclusão de Conselheiro aberta',
    message: `${openedByName} abriu a votação de exclusão — o reino encolheu e há Conselheiros em excesso. Vote em até 7 dias (Art. IV).`,
    type: 'alert',
  });

  return docRef.id;
}

interface ResolveOutcome {
  resolved: boolean;
  excludedUid?: string;
}

async function settleExclusionVote(voteId: string): Promise<ResolveOutcome> {
  const voteRef = doc(db, 'conselho_exclusion_votes', voteId);

  const outcome = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(voteRef);
    if (!snap.exists()) throw new Error('Votação não encontrada.');
    const vote = { id: snap.id, ...(snap.data() as Omit<ConselhoExclusionVote, 'id'>) };
    if (vote.status !== 'voting') return { resolved: false };

    const votesCast = Object.keys(vote.votes ?? {}).length;
    const quorum = calculateDominatiumQuorum(vote.eligibleVoterUids.length);
    if (votesCast < quorum) return { resolved: false };

    const tally = new Map<string, number>();
    Object.values(vote.votes ?? {}).forEach((targetUid) => tally.set(targetUid, (tally.get(targetUid) ?? 0) + 1));

    const maxVotes = Math.max(...Array.from(tally.values()));
    const topCandidates = Array.from(tally.entries()).filter(([, count]) => count === maxVotes).map(([uid]) => uid);

    let excludedUid = topCandidates[0];
    let tieBrokenByTenure = false;

    if (topCandidates.length > 1) {
      tieBrokenByTenure = true;
      const candidateSnaps = await Promise.all(topCandidates.map((uid) => transaction.get(doc(db, 'users', uid))));
      // Quem chegou por último (maior `conselheiroSince`, i.e. mandato mais recente) deixa a cadeira.
      // Sem o campo (mandato anterior a esta feature), trata como o mais antigo possível — não penaliza por falta de dado.
      let latestSinceMs = -1;
      candidateSnaps.forEach((candidateSnap, index) => {
        const since = candidateSnap.data()?.conselheiroSince as Timestamp | undefined;
        const sinceMs = since?.toMillis() ?? 0;
        if (sinceMs > latestSinceMs) {
          latestSinceMs = sinceMs;
          excludedUid = topCandidates[index];
        }
      });
    }

    const excludedName = vote.eligibleVoterNames?.[excludedUid] ?? 'Conselheiro';

    transaction.update(voteRef, {
      status: 'resolved',
      resolvedAt: serverTimestamp(),
      excludedUid,
      excludedName,
      tieBrokenByTenure,
    });

    transaction.update(doc(db, 'users', excludedUid), { conselheiro: false, admin: false, dominatium: false });

    return { resolved: true, excludedUid };
  });

  if (outcome.resolved && outcome.excludedUid) {
    await closeMandate(outcome.excludedUid, 'conselheiro', 'exclusao');
    await closeMandate(outcome.excludedUid, 'rex', 'exclusao');

    const voteSnap = await getDoc(voteRef);
    const vote = voteSnap.data() as ConselhoExclusionVote | undefined;
    if (vote) {
      await createNotificationsForUsers(vote.eligibleVoterUids, {
        title: 'Votação de exclusão resolvida',
        message: `${vote.excludedName ?? 'Um Conselheiro'} deixou a cadeira — votação de exclusão por redimensionamento (Art. IV).`,
        type: 'info',
      });
    }
  }

  return outcome;
}

/** Registra o voto secreto-na-interface; resolve de imediato se todo o roster já votou. */
export async function castExclusionVote(voteId: string, voterUid: string, targetUid: string): Promise<ResolveOutcome> {
  if (targetUid === voterUid) {
    throw new Error('Você não pode votar na própria exclusão (impedimento, Art. IV).');
  }

  const voteRef = doc(db, 'conselho_exclusion_votes', voteId);
  let everyoneVoted = false;

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(voteRef);
    if (!snap.exists()) throw new Error('Votação não encontrada.');
    const vote = { id: snap.id, ...(snap.data() as Omit<ConselhoExclusionVote, 'id'>) };

    if (vote.status !== 'voting') throw new Error('Esta votação já foi resolvida.');
    if (!vote.eligibleVoterUids.includes(voterUid)) throw new Error('Você não integra o roster votante desta exclusão.');
    if (!vote.eligibleVoterUids.includes(targetUid)) throw new Error('Alvo inválido — fora do roster votante.');
    if (vote.votes?.[voterUid]) throw new Error('Você já votou nesta exclusão.');

    const updatedVotes = { ...vote.votes, [voterUid]: targetUid };
    everyoneVoted = Object.keys(updatedVotes).length >= vote.eligibleVoterUids.length;
    transaction.update(voteRef, { votes: updatedVotes });
  });

  if (everyoneVoted) {
    return settleExclusionVote(voteId);
  }
  return { resolved: false };
}

/** Resolução automática por prazo (7 dias) — reativa, mesmo padrão de `resolveEleicaoIfDue`. */
export async function resolveConselhoExclusionVoteIfDue(voteId: string): Promise<ResolveOutcome> {
  const voteRef = doc(db, 'conselho_exclusion_votes', voteId);
  const snap = await getDoc(voteRef);
  if (!snap.exists()) return { resolved: false };

  const vote = { id: snap.id, ...(snap.data() as Omit<ConselhoExclusionVote, 'id'>) };
  if (vote.status !== 'voting') return { resolved: false };

  const closesAt = vote.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return { resolved: false };

  return settleExclusionVote(voteId);
}
