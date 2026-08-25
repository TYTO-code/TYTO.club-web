import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { calculateDominatiumQuorum, calculateDominatiumWeightThreshold, calculateDominatiumWeights } from '../utils/councilFormulas';
import { addDays } from '../utils/loanEngine';
import type { DominatiumCase, DominatiumCaseKind, DominatiumCaseTopic, DominatiumCaseVote } from '../types/dominatiumCase';

const AMENDMENT_WINDOW_DAYS = 30;
const CASE_WINDOW_DAYS = 7;

async function getActiveMemberCountsByCountry(): Promise<Record<string, number>> {
  const snap = await getDocs(collection(db, 'users'));
  const counts: Record<string, number> = {};
  snap.docs.forEach((d) => {
    const data = d.data();
    if (data.accountType === 'merchant' || data.suspended === true) return;
    const countryCode = typeof data.countryCode === 'string' ? data.countryCode.trim().toUpperCase() : '';
    if (!countryCode || countryCode === 'GLOBAL') return;
    counts[countryCode] = (counts[countryCode] ?? 0) + 1;
  });
  return counts;
}

interface OpenCaseInput {
  kind: DominatiumCaseKind;
  title: string;
  description: string;
  proposedByUid: string;
  proposedByName: string;
  proposedByCountryCode: string;
  sourceDisputeId?: string;
  topic?: DominatiumCaseTopic;
}

/** Efeito estrutural automático de um caso aprovado, além do registro do voto em si — hoje só a
 * ratificação da escala de Tier (`docs/EMPRESAS.md` Art. 9º §3º). Roda direto do client de quem
 * resolveu o voto (não há Cloud Functions neste repo, mesmo padrão de todo o resto do app). */
async function applyCaseResolutionSideEffects(dCase: DominatiumCase): Promise<void> {
  if (dCase.topic === 'tier_ratification' && dCase.resolution === 'aprovado') {
    await setDoc(doc(db, 'platform_config', 'company_tier'), {
      ratified: true,
      ratifiedAt: serverTimestamp(),
      ratifiedByCaseId: dCase.id,
    });
  }
}

/**
 * Abre um voto plenário — Emenda Constitucional (Art. II, 30 dias, 2/3 do peso) ou Avocação de
 * caso (Art. II, "não tem processo especial... maioria simples do peso", mesmo prazo padrão de
 * 7 dias das demais votações desta Carta). Qualquer Rex em exercício propõe; todos os Rex votam.
 */
export async function openDominatiumCase(input: OpenCaseInput): Promise<string> {
  if (!input.title.trim() || !input.description.trim()) throw new Error('Todo caso exige título e descrição.');

  const [memberCounts, rexSnap] = await Promise.all([
    getActiveMemberCountsByCountry(),
    getDocs(query(collection(db, 'users'), where('dominatium', '==', true))),
  ]);

  const countryWeightsSnapshot = calculateDominatiumWeights(memberCounts).reduce<Record<string, number>>(
    (acc, weight) => ({ ...acc, [weight.countryCode]: weight.finalWeight }),
    {}
  );

  const eligibleVoterUids = rexSnap.docs.map((d) => d.id);
  const eligibleVoterCountries = rexSnap.docs.reduce<Record<string, string>>((acc, d) => ({ ...acc, [d.id]: d.data()?.countryCode ?? '' }), {});

  if (eligibleVoterUids.length === 0) throw new Error('Nenhum Rex em exercício encontrado pra votar.');

  const windowDays = input.kind === 'constitutional_amendment' ? AMENDMENT_WINDOW_DAYS : CASE_WINDOW_DAYS;

  const docRef = await addDoc(collection(db, 'dominatium_cases'), {
    kind: input.kind,
    title: input.title.trim(),
    description: input.description.trim(),
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    proposedByCountryCode: input.proposedByCountryCode,
    ...(input.sourceDisputeId ? { sourceDisputeId: input.sourceDisputeId } : {}),
    ...(input.topic ? { topic: input.topic } : {}),
    eligibleVoterUids,
    eligibleVoterCountries,
    countryWeightsSnapshot,
    votes: {},
    status: 'voting',
    createdAt: serverTimestamp(),
    closesAt: Timestamp.fromDate(addDays(new Date(), windowDays)),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: input.kind === 'constitutional_amendment' ? 'Emenda constitucional proposta' : 'Caso avocado ao Dominatium',
    message: `${input.proposedByName} propôs: "${input.title.trim()}". Janela de ${windowDays} dias.`,
    type: 'alert',
  });

  return docRef.id;
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: 'aprovado' | 'rejeitado';
}

export async function castDominatiumCaseVote(caseId: string, voterUid: string, vote: DominatiumCaseVote): Promise<CastVoteResult> {
  const ref = doc(db, 'dominatium_cases', caseId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Caso não encontrado.');
    const dCase = snap.data() as DominatiumCase;

    if (dCase.status !== 'voting' || dCase.votes?.[voterUid]) {
      return { resolved: dCase.status !== 'voting' };
    }
    if (!dCase.eligibleVoterUids.includes(voterUid)) throw new Error('Você não integra o roster votante.');

    const updatedVotes = { ...dCase.votes, [voterUid]: vote };
    const weightOf = (uid: string) => dCase.countryWeightsSnapshot?.[dCase.eligibleVoterCountries?.[uid]] ?? 1;

    const aprovarWeight = Object.entries(updatedVotes).filter(([, v]) => v === 'aprovar').reduce((sum, [uid]) => sum + weightOf(uid), 0);
    const rejeitarWeight = Object.entries(updatedVotes).filter(([, v]) => v === 'rejeitar').reduce((sum, [uid]) => sum + weightOf(uid), 0);
    const totalWeight = dCase.eligibleVoterUids.reduce((sum, uid) => sum + weightOf(uid), 0);

    const quorum = calculateDominatiumQuorum(dCase.eligibleVoterUids.length);
    const threshold = calculateDominatiumWeightThreshold(totalWeight, dCase.kind === 'constitutional_amendment' ? 'constitucional' : 'ordinaria');
    const votesCast = Object.keys(updatedVotes).length;
    const everyoneVoted = votesCast >= dCase.eligibleVoterUids.length;

    let resolution: 'aprovado' | 'rejeitado' | null = null;
    if (votesCast >= quorum) {
      if (aprovarWeight > threshold) resolution = 'aprovado';
      else if (rejeitarWeight > threshold) resolution = 'rejeitado';
      else if (everyoneVoted) resolution = 'rejeitado'; // empate = status quo prevalece (Art. II)
    }

    if (!resolution) {
      transaction.update(ref, { votes: updatedVotes });
      return { resolved: false };
    }

    transaction.update(ref, { votes: updatedVotes, status: 'resolved', resolution, resolvedAt: serverTimestamp() });
    return { resolved: true, resolution };
  });

  if (result.resolved && (result as CastVoteResult).resolution) {
    const snap = await getDoc(ref);
    const dCase = snap.data() as DominatiumCase | undefined;
    if (dCase) {
      await applyCaseResolutionSideEffects({ ...dCase, id: caseId });
      await createNotificationsForUsers(dCase.eligibleVoterUids, {
        title: 'Voto plenário resolvido',
        message: `"${dCase.title}" foi ${dCase.resolution === 'aprovado' ? 'aprovado' : 'rejeitado'} pelo plenário do Dominatium.`,
        type: 'info',
      });
    }
  }

  return result as CastVoteResult;
}

export async function resolveDominatiumCaseIfDue(caseId: string): Promise<CastVoteResult> {
  const ref = doc(db, 'dominatium_cases', caseId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return { resolved: false };
  const dCase = snap.data() as DominatiumCase;
  if (dCase.status !== 'voting') return { resolved: false };
  const closesAt = dCase.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return { resolved: false };

  const votes = dCase.votes ?? {};
  const weightOf = (uid: string) => dCase.countryWeightsSnapshot?.[dCase.eligibleVoterCountries?.[uid]] ?? 1;
  const aprovarWeight = Object.entries(votes).filter(([, v]) => v === 'aprovar').reduce((sum, [uid]) => sum + weightOf(uid), 0);
  const rejeitarWeight = Object.entries(votes).filter(([, v]) => v === 'rejeitar').reduce((sum, [uid]) => sum + weightOf(uid), 0);
  const resolution: 'aprovado' | 'rejeitado' = aprovarWeight > rejeitarWeight ? 'aprovado' : 'rejeitado';

  await updateDoc(ref, { status: 'resolved', resolution, resolvedAt: serverTimestamp() });
  await applyCaseResolutionSideEffects({ ...dCase, id: caseId, resolution });

  return { resolved: true, resolution };
}
