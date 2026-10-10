import { formatDracmas } from '../utils/dracmas';
import { addDoc, collection, doc, getDocs, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { calculateDominatiumQuorum, calculateDominatiumWeightThreshold, calculateDominatiumWeights } from '../utils/councilFormulas';
import type { LedgerEntry } from '../types/ledger';
import type { EconomicDispute, EconomicDisputeVote } from '../types/economicDispute';

/** Extrai o país "dono" de uma entrada do Ledger, se houver — origem OU
 * destino no formato `POT:{countryCode}` (mint pro Pote, ou gasto do Pote). */
export function extractPotCountryCode(entry: Pick<LedgerEntry, 'origin' | 'destination'>): string | null {
  if (entry.origin.startsWith('POT:')) return entry.origin.slice(4);
  if (entry.destination.startsWith('POT:')) return entry.destination.slice(4);
  return null;
}

async function getActiveMemberCountsByCountry(): Promise<Record<string, number>> {
  const snap = await getDocs(collection(db, 'users'));
  const counts: Record<string, number> = {};

  snap.docs.forEach((docSnap) => {
    const data = docSnap.data();
    if (data.accountType === 'merchant' || data.suspended === true) return;
    const countryCode = typeof data.countryCode === 'string' ? data.countryCode.trim().toUpperCase() : '';
    if (!countryCode || countryCode === 'GLOBAL') return;
    counts[countryCode] = (counts[countryCode] ?? 0) + 1;
  });

  return counts;
}

interface RaisedBy {
  uid: string;
  name: string;
  countryCode: string;
}

/**
 * Abre uma disputa econômica (Art. II, "equilíbrio de poderes") contra uma
 * emissão de OUTRO país — encaminha ao plenário do Dominatium. O país-alvo
 * (impedimento) e quem abriu a disputa não integram o corpo votante.
 */
export async function openEconomicDispute(
  targetEntry: LedgerEntry,
  raisedBy: RaisedBy,
  disputeReason: string
): Promise<string> {
  const targetCountryCode = extractPotCountryCode(targetEntry);
  if (!targetCountryCode) {
    throw new Error('Esta entrada do Ledger não está associada a um Pote Nacional e não pode ser contestada por este mecanismo.');
  }
  if (targetCountryCode === raisedBy.countryCode) {
    throw new Error('Você não pode contestar uma emissão do seu próprio país.');
  }
  if (!disputeReason.trim()) {
    throw new Error('Toda disputa econômica exige uma justificativa.');
  }

  const [memberCounts, representativesSnap] = await Promise.all([
    getActiveMemberCountsByCountry(),
    getDocs(query(collection(db, 'users'), where('dominatium', '==', true))),
  ]);

  const countryWeightsSnapshot = calculateDominatiumWeights(memberCounts).reduce<Record<string, number>>(
    (acc, weight) => ({ ...acc, [weight.countryCode]: weight.finalWeight }),
    {}
  );

  const eligible = representativesSnap.docs.filter(
    (d) => d.id !== raisedBy.uid && d.data()?.countryCode !== targetCountryCode
  );
  const notifiedRepresentativeUids = eligible.map((d) => d.id);
  const notifiedRepresentativeCountries = eligible.reduce<Record<string, string>>(
    (acc, d) => ({ ...acc, [d.id]: d.data()?.countryCode ?? '' }),
    {}
  );

  if (notifiedRepresentativeUids.length === 0) {
    throw new Error('Nenhum outro Representante do Dominatium está disponível para julgar esta disputa no momento.');
  }

  const disputeData: Omit<EconomicDispute, 'id'> = {
    targetCountryCode,
    targetTransactionId: targetEntry.transactionId,
    targetAmount: targetEntry.amount,
    targetReason: targetEntry.reason,
    raisedByUid: raisedBy.uid,
    raisedByName: raisedBy.name,
    raisedByCountryCode: raisedBy.countryCode,
    disputeReason,
    kind: 'ordinaria',
    status: 'pending',
    notifiedRepresentativeUids,
    notifiedRepresentativeCountries,
    countryWeightsSnapshot,
    votes: {},
  };

  const disputeRef = await addDoc(collection(db, 'economic_disputes'), {
    ...disputeData,
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers(notifiedRepresentativeUids, {
    title: 'Convocação de Voto — Disputa Econômica',
    message: `${raisedBy.name} (${raisedBy.countryCode}) contestou uma emissão de ${targetCountryCode} (${formatDracmas(targetEntry.amount)}). Decisão ordinária — maioria simples do peso votante.`,
    type: 'alert',
  });

  return disputeRef.id;
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: EconomicDisputeVote;
}

export async function castEconomicDisputeVote(
  disputeId: string,
  voterUid: string,
  vote: EconomicDisputeVote
): Promise<CastVoteResult> {
  const disputeRef = doc(db, 'economic_disputes', disputeId);

  const result = await runTransaction(db, async (transaction) => {
    const disputeSnap = await transaction.get(disputeRef);
    if (!disputeSnap.exists()) throw new Error('Disputa não encontrada.');

    const dispute = disputeSnap.data() as EconomicDispute;
    if (dispute.status !== 'pending' || dispute.votes?.[voterUid]) {
      return { resolved: dispute.status !== 'pending', resolution: dispute.resolution };
    }

    const notified = dispute.notifiedRepresentativeUids ?? [];
    const updatedVotes: Record<string, EconomicDisputeVote> = { ...dispute.votes, [voterUid]: vote };

    const weightOf = (uid: string): number => {
      const countryCode = dispute.notifiedRepresentativeCountries?.[uid];
      return countryCode ? dispute.countryWeightsSnapshot?.[countryCode] ?? 1 : 1;
    };

    const upheldWeight = Object.entries(updatedVotes)
      .filter(([, v]) => v === 'uphold')
      .reduce((sum, [uid]) => sum + weightOf(uid), 0);
    const dismissedWeight = Object.entries(updatedVotes)
      .filter(([, v]) => v === 'dismiss')
      .reduce((sum, [uid]) => sum + weightOf(uid), 0);
    const totalEligibleWeight = notified.reduce((sum, uid) => sum + weightOf(uid), 0);

    const quorum = calculateDominatiumQuorum(notified.length);
    const majorityThreshold = calculateDominatiumWeightThreshold(totalEligibleWeight, dispute.kind);
    const votesCast = Object.keys(updatedVotes).length;
    const everyoneVoted = votesCast >= notified.length;

    let resolution: EconomicDisputeVote | null = null;
    if (votesCast >= quorum) {
      if (upheldWeight > majorityThreshold) resolution = 'uphold';
      else if (dismissedWeight > majorityThreshold) resolution = 'dismiss';
      else if (everyoneVoted) resolution = 'dismiss'; // empate = status quo prevalece (Art. II)
    }

    if (!resolution) {
      transaction.update(disputeRef, { votes: updatedVotes });
      return { resolved: false };
    }

    transaction.update(disputeRef, {
      votes: updatedVotes,
      status: resolution === 'uphold' ? 'resolved_uphold' : 'resolved_dismiss',
      resolution,
      resolvedAt: serverTimestamp(),
    });

    return { resolved: true, resolution };
  });

  if (result.resolved) {
    const disputeSnap = await getDocs(query(collection(db, 'economic_disputes'), where('__name__', '==', disputeId)));
    const dispute = disputeSnap.docs[0]?.data() as EconomicDispute | undefined;
    if (dispute) {
      const audience = [dispute.raisedByUid, ...dispute.notifiedRepresentativeUids];
      await createNotificationsForUsers(audience, {
        title: 'Disputa Econômica resolvida',
        message:
          dispute.resolution === 'uphold'
            ? `O plenário confirmou a contestação contra ${dispute.targetCountryCode} — a emissão foi sinalizada como problemática.`
            : `O plenário rejeitou a contestação contra ${dispute.targetCountryCode} — a emissão foi mantida.`,
        type: 'info',
      });
    }
  }

  return result;
}
