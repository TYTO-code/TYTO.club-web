import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { addDays } from '../utils/loanEngine';
import type { ProjectClosureVote } from '../types/projectClosureVote';

const VOTE_WINDOW_DAYS = 7;

/**
 * Abre a votação de encerramento de um Projeto por decisão do Conselho (`docs/EMPRESAS.md` Art.
 * 11º §1º-b) — exige unanimidade. O roster votante é o de Conselheiros em exercício do reino do
 * líder técnico, MENOS quem tem participação pessoal no Projeto (líder, sócio ou contribuidor),
 * impedido de votar (mesmo princípio de `docs/ADMINISTRACAO_REINO.md` Art. 7º §4º) — congelado no
 * momento da abertura, como toda votação desta Carta (não há Cloud Functions neste repo).
 */
export async function openProjectClosureVote(
  project: { id: string; title: string; members?: Record<string, string> },
  countryCode: string,
  reason: string,
  openedByUid: string,
  openedByName: string
): Promise<string> {
  if (!reason.trim()) {
    throw new Error('O encerramento exige justificativa — desempenho insustentável ou violação da Carta (Art. 11º §1º-b).');
  }

  const votersSnap = await getDocs(
    query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', countryCode))
  );
  const projectMemberUids = new Set(Object.keys(project.members ?? {}));
  const eligibleDocs = votersSnap.docs.filter((d) => !projectMemberUids.has(d.id));

  if (eligibleDocs.length === 0) {
    throw new Error('Nenhum Conselheiro deste reino está livre de participação pessoal no Projeto — sem roster votante possível.');
  }

  const eligibleVoterUids = eligibleDocs.map((d) => d.id);
  const eligibleVoterNames = eligibleDocs.reduce<Record<string, string>>(
    (acc, d) => ({ ...acc, [d.id]: (d.data().name as string | undefined) ?? 'Conselheiro' }),
    {}
  );

  const docRef = await addDoc(collection(db, 'project_closure_votes'), {
    projectId: project.id,
    projectTitle: project.title,
    countryCode,
    reason: reason.trim(),
    eligibleVoterUids,
    eligibleVoterNames,
    votes: {},
    status: 'voting',
    openedByUid,
    openedByName,
    createdAt: serverTimestamp(),
    closesAt: Timestamp.fromDate(addDays(new Date(), VOTE_WINDOW_DAYS)),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Votação de encerramento de Projeto aberta',
    message: `${openedByName} propôs encerrar "${project.title}" — unanimidade exigida, em até 7 dias (Art. 11º §1º-b).`,
    type: 'alert',
  });

  return docRef.id;
}

interface ResolveOutcome {
  resolved: boolean;
  approved?: boolean;
}

async function settleProjectClosureVote(voteId: string): Promise<ResolveOutcome> {
  const voteRef = doc(db, 'project_closure_votes', voteId);

  const outcome = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(voteRef);
    if (!snap.exists()) throw new Error('Votação não encontrada.');
    const vote = { id: snap.id, ...(snap.data() as Omit<ProjectClosureVote, 'id'>) };
    if (vote.status !== 'voting') return { resolved: false };

    const votesCast = vote.votes ?? {};
    const hasNo = Object.values(votesCast).some((v) => v === 'nao');
    const everyoneVotedYes =
      vote.eligibleVoterUids.length > 0 && vote.eligibleVoterUids.every((uid) => votesCast[uid] === 'sim');

    if (!hasNo && !everyoneVotedYes) return { resolved: false };

    const approved = everyoneVotedYes && !hasNo;
    transaction.update(voteRef, { status: approved ? 'approved' : 'rejected', resolvedAt: serverTimestamp() });
    if (approved) {
      transaction.delete(doc(db, 'project_stats', vote.projectId));
    }

    return { resolved: true, approved };
  });

  if (outcome.resolved) {
    const voteSnap = await getDoc(voteRef);
    const vote = voteSnap.data() as ProjectClosureVote | undefined;
    if (vote) {
      await createNotificationsForUsers(vote.eligibleVoterUids, {
        title: outcome.approved ? 'Projeto encerrado' : 'Encerramento de Projeto rejeitado',
        message: outcome.approved
          ? `"${vote.projectTitle}" foi encerrado por unanimidade do Conselho (Art. 11º §1º-b).`
          : `O encerramento de "${vote.projectTitle}" não reuniu unanimidade e foi rejeitado.`,
        type: outcome.approved ? 'info' : 'alert',
      });
    }
  }

  return outcome;
}

/**
 * Registra o voto; um único "não" já rejeita de imediato (não há por que esperar os demais quando
 * a unanimidade já ficou impossível). Resolve pra aprovação, e encerra o Projeto de fato (apaga
 * `project_stats`), assim que o último "sim" fechar o roster inteiro — na mesma transação.
 */
export async function castProjectClosureVote(voteId: string, voterUid: string, vote: 'sim' | 'nao'): Promise<ResolveOutcome> {
  const voteRef = doc(db, 'project_closure_votes', voteId);
  let shouldSettle = false;

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(voteRef);
    if (!snap.exists()) throw new Error('Votação não encontrada.');
    const data = { id: snap.id, ...(snap.data() as Omit<ProjectClosureVote, 'id'>) };

    if (data.status !== 'voting') throw new Error('Esta votação já foi resolvida.');
    if (!data.eligibleVoterUids.includes(voterUid)) throw new Error('Você não integra o roster votante deste encerramento.');
    if (data.votes?.[voterUid]) throw new Error('Você já votou neste encerramento.');

    const updatedVotes = { ...data.votes, [voterUid]: vote };
    transaction.update(voteRef, { votes: updatedVotes });
    shouldSettle = vote === 'nao' || data.eligibleVoterUids.every((uid) => updatedVotes[uid] === 'sim');
  });

  if (shouldSettle) {
    return settleProjectClosureVote(voteId);
  }
  return { resolved: false };
}

/** Resolução automática por prazo (7 dias) — sem unanimidade completa no prazo, rejeita (status quo prevalece). */
export async function resolveProjectClosureVoteIfDue(voteId: string): Promise<ResolveOutcome> {
  const voteRef = doc(db, 'project_closure_votes', voteId);
  const snap = await getDoc(voteRef);
  if (!snap.exists()) return { resolved: false };

  const vote = { id: snap.id, ...(snap.data() as Omit<ProjectClosureVote, 'id'>) };
  if (vote.status !== 'voting') return { resolved: false };

  const closesAt = vote.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return { resolved: false };

  const everyoneVotedYes = vote.eligibleVoterUids.every((uid) => vote.votes?.[uid] === 'sim');
  if (everyoneVotedYes) return settleProjectClosureVote(voteId);

  await runTransaction(db, async (transaction) => {
    const freshSnap = await transaction.get(voteRef);
    if (!freshSnap.exists() || freshSnap.data()?.status !== 'voting') return;
    transaction.update(voteRef, { status: 'rejected', resolvedAt: serverTimestamp() });
  });
  return { resolved: true, approved: false };
}
