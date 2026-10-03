import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, Timestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { closeMandate } from './mandateService';
import { addDays } from '../utils/loanEngine';
import type { ConselhoImpeachment, ImpeachmentResolution, ImpeachmentVote } from '../types/conselhoImpeachment';

const VOTE_WINDOW_DAYS = 7;
const ABUSE_WINDOW_MONTHS = 5;
const ABUSE_STREAK_THRESHOLD = 3;

/** Um impeachment contra `targetUid` está sob análise do Rex (sinalizado, sem decisão) — bloqueia novas propostas (§ Contenção de abuso, item 1). */
export async function isTargetUnderAbuseReview(targetUid: string): Promise<boolean> {
  const snap = await getDocs(
    query(collection(db, 'conselho_impeachments'), where('targetUid', '==', targetUid), where('abuseFlagged', '==', true))
  );
  return snap.docs.some((d) => !d.data().abuseResolution);
}

interface ProposeImpeachmentInput {
  targetUid: string;
  targetName: string;
  countryCode: string;
  proposedByUid: string;
  proposedByName: string;
  justification: string;
}

/** Propõe o impeachment — qualquer Conselheiro, a qualquer momento, com justificativa (item 1). */
export async function proposeImpeachment(input: ProposeImpeachmentInput): Promise<string> {
  if (!input.justification.trim()) {
    throw new Error('Todo impeachment exige justificativa por escrito.');
  }
  if (await isTargetUnderAbuseReview(input.targetUid)) {
    throw new Error('Este alvo está sob análise do Rex por possível abuso da via de impeachment — nenhuma nova proposta pode ser aberta até a decisão.');
  }

  const rosterSnap = await getDocs(query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', input.countryCode)));
  // Impedimento (item 3): o alvo não integra o roster votante.
  const eligibleVoterUids = rosterSnap.docs.map((d) => d.id).filter((uid) => uid !== input.targetUid);
  const eligibleVoterNames = rosterSnap.docs.reduce<Record<string, string>>((acc, d) => {
    if (d.id === input.targetUid) return acc;
    return { ...acc, [d.id]: (d.data().name as string | undefined) ?? 'Conselheiro' };
  }, {});

  if (eligibleVoterUids.length === 0) {
    throw new Error('Não há Conselheiros votantes disponíveis (fora o alvo) pra abrir este impeachment.');
  }

  const docRef = await addDoc(collection(db, 'conselho_impeachments'), {
    targetUid: input.targetUid,
    targetName: input.targetName,
    countryCode: input.countryCode,
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    justification: input.justification.trim(),
    eligibleVoterUids,
    eligibleVoterNames,
    votes: {},
    status: 'voting',
    createdAt: serverTimestamp(),
    closesAt: Timestamp.fromDate(addDays(new Date(), VOTE_WINDOW_DAYS)),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Impeachment proposto',
    message: `${input.proposedByName} propôs o impeachment de ${input.targetName}: "${input.justification.trim()}". Vote em até 7 dias.`,
    type: 'alert',
  });
  await createNotificationsForUsers([input.targetUid], {
    title: 'Impeachment aberto contra você',
    message: `${input.proposedByName} propôs seu impeachment: "${input.justification.trim()}".`,
    type: 'critical',
  });

  return docRef.id;
}

interface SettleOutcome {
  resolved: boolean;
  resolution?: ImpeachmentResolution;
  abuseFlagged?: boolean;
}

async function checkAbuseStreak(targetUid: string, countryCode: string, resolvedImpeachmentId: string): Promise<boolean> {
  const snap = await getDocs(query(collection(db, 'conselho_impeachments'), where('targetUid', '==', targetUid), where('status', '==', 'resolved')));
  const resolved = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ConselhoImpeachment, 'id'>) }))
    .filter((imp) => imp.resolvedAt)
    .sort((a, b) => ((b.resolvedAt as Timestamp).toMillis() - (a.resolvedAt as Timestamp).toMillis()));

  const lastN = resolved.slice(0, ABUSE_STREAK_THRESHOLD);
  if (lastN.length < ABUSE_STREAK_THRESHOLD) return false;
  if (!lastN.every((imp) => imp.resolution === 'mantido')) return false;

  const newestMs = (lastN[0].resolvedAt as Timestamp).toMillis();
  const oldestMs = (lastN[lastN.length - 1].resolvedAt as Timestamp).toMillis();
  const windowMs = ABUSE_WINDOW_MONTHS * 30 * 24 * 60 * 60 * 1000;
  if (newestMs - oldestMs > windowMs) return false;

  void countryCode;
  void resolvedImpeachmentId;
  return true;
}

async function settleImpeachment(impeachmentId: string): Promise<SettleOutcome> {
  const ref = doc(db, 'conselho_impeachments', impeachmentId);

  const outcome = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Impeachment não encontrado.');
    const imp = { id: snap.id, ...(snap.data() as Omit<ConselhoImpeachment, 'id'>) };
    if (imp.status !== 'voting') return { resolved: false };

    const votes = imp.votes ?? {};
    const rosterSize = imp.eligibleVoterUids.length;
    const removerCount = Object.values(votes).filter((v) => v === 'remover').length;
    const manterCount = Object.values(votes).filter((v) => v === 'manter').length;
    const votesCast = Object.keys(votes).length;
    const everyoneVoted = votesCast >= rosterSize;
    const closesAt = imp.closesAt as Timestamp | undefined;
    const isPastDeadline = !!closesAt && Timestamp.now().toMillis() >= closesAt.toMillis();

    // Resolução (item 5): >50% do ROSTER inteiro (não só votos lançados) decide assim que cruzado.
    let resolution: ImpeachmentResolution | null = null;
    if (removerCount > rosterSize / 2) resolution = 'removido';
    else if (manterCount > rosterSize / 2) resolution = 'mantido';
    else if (everyoneVoted || isPastDeadline) {
      resolution = removerCount > manterCount ? 'removido' : 'mantido'; // empate exato mantém
    }

    if (!resolution) return { resolved: false };

    transaction.update(ref, { status: 'resolved', resolution, resolvedAt: serverTimestamp() });

    if (resolution === 'removido') {
      transaction.update(doc(db, 'users', imp.targetUid), { conselheiro: false, admin: false, dominatium: false });
    }

    return { resolved: true, resolution, targetUid: imp.targetUid, countryCode: imp.countryCode, targetName: imp.targetName, eligibleVoterUids: imp.eligibleVoterUids };
  });

  if (!outcome.resolved) return outcome;

  const full = outcome as SettleOutcome & { targetUid: string; countryCode: string; targetName: string; eligibleVoterUids: string[] };

  if (full.resolution === 'removido') {
    await closeMandate(full.targetUid, 'conselheiro', 'impeachment');
    await closeMandate(full.targetUid, 'rex', 'impeachment');
  }

  await createNotificationsForUsers([...full.eligibleVoterUids, full.targetUid], {
    title: 'Impeachment resolvido',
    message: full.resolution === 'removido'
      ? `${full.targetName} foi removido do Conselho por impeachment.`
      : `${full.targetName} foi mantido no Conselho — impeachment rejeitado.`,
    type: 'info',
  });

  let abuseFlagged = false;
  if (full.resolution === 'mantido') {
    abuseFlagged = await checkAbuseStreak(full.targetUid, full.countryCode, impeachmentId);
    if (abuseFlagged) {
      await updateDoc(doc(db, 'conselho_impeachments', impeachmentId), { abuseFlagged: true, abuseFlaggedAt: serverTimestamp() });

      const rexSnap = await getDocs(query(collection(db, 'users'), where('dominatium', '==', true), where('countryCode', '==', full.countryCode)));
      const rexUids = rexSnap.docs.map((d) => d.id);
      if (rexUids.length > 0) {
        await createNotificationsForUsers(rexUids, {
          title: 'Possível abuso da via de impeachment',
          message: `${full.targetName} teve 3 impeachments seguidos mantidos em até 5 meses — sinal de uso vexatório. Nenhum novo impeachment contra ele(a) pode abrir até sua decisão.`,
          type: 'critical',
        });
      }
    }
  }

  return { resolved: true, resolution: full.resolution, abuseFlagged };
}

export async function castImpeachmentVote(impeachmentId: string, voterUid: string, vote: ImpeachmentVote): Promise<SettleOutcome> {
  const ref = doc(db, 'conselho_impeachments', impeachmentId);
  let shouldSettle = false;

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Impeachment não encontrado.');
    const imp = { id: snap.id, ...(snap.data() as Omit<ConselhoImpeachment, 'id'>) };

    if (imp.status !== 'voting') throw new Error('Este impeachment já foi resolvido.');
    if (!imp.eligibleVoterUids.includes(voterUid)) throw new Error('Você não integra o roster votante — pode ser o próprio alvo (impedimento).');
    if (imp.votes?.[voterUid]) throw new Error('Você já votou.');

    transaction.update(ref, { votes: { ...imp.votes, [voterUid]: vote } });
    shouldSettle = true;
  });

  return shouldSettle ? settleImpeachment(impeachmentId) : { resolved: false };
}

export async function resolveImpeachmentIfDue(impeachmentId: string): Promise<SettleOutcome> {
  const snap = await getDoc(doc(db, 'conselho_impeachments', impeachmentId));
  if (!snap.exists()) return { resolved: false };
  const imp = snap.data() as ConselhoImpeachment;
  if (imp.status !== 'voting') return { resolved: false };
  const closesAt = imp.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return { resolved: false };
  return settleImpeachment(impeachmentId);
}

/**
 * Decisão do Rex sobre a sinalização de abuso (§ item 2) — v1 cobre 2 das 5 saídas previstas na
 * Carta (arquivar / avocar ao Dominatium). Advertência formal, suspensão de 3 meses do direito de
 * propor, e remoção do proponente (sujeita a ratificação do Dominatium) ficam pendentes — exigiriam
 * rastrear penalidades por membro, fora do escopo desta rodada.
 */
export async function resolveAbuseFlag(
  impeachmentId: string,
  rexUid: string,
  decision: 'arquivado' | 'avocado_dominatium',
  note: string
): Promise<void> {
  await updateDoc(doc(db, 'conselho_impeachments', impeachmentId), {
    abuseResolution: decision,
    abuseResolvedByUid: rexUid,
    abuseResolvedAt: serverTimestamp(),
    abuseResolutionNote: note.trim(),
  });
}
