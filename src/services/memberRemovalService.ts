import { addDoc, collection, doc, getDoc, getDocs, increment, query, runTransaction, serverTimestamp, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { closeMandate } from './mandateService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId } from '../types/ledger';
import { addDays } from '../utils/loanEngine';
import { formatDracmas } from '../utils/dracmas';
import { executeMemberRemovalPurge } from './memberRemovalApi';
import type { MemberRemovalRequest, MemberRemovalResolution, MemberRemovalVote } from '../types/memberRemovalRequest';

const VOTE_WINDOW_DAYS = 7;

interface RequestRemovalInput {
  targetUid: string;
  targetName: string;
  countryCode: string;
  reason: string;
  requestedByUid: string;
  requestedByName: string;
}

/**
 * O Rex propõe a remoção de uma conta do próprio reino — só propõe, quem decide é o Conselho, por
 * maioria do roster inteiro (mesmo padrão de resolução do impeachment de Conselheiro, `
 * conselhoImpeachmentService.ts`). Roster votante: Conselheiros em exercício do reino, menos o
 * próprio alvo se ele também for Conselheiro (impedimento).
 */
export async function requestMemberRemoval(input: RequestRemovalInput): Promise<string> {
  if (!input.reason.trim()) {
    throw new Error('Toda solicitação de remoção exige justificativa.');
  }
  if (input.targetUid === input.requestedByUid) {
    throw new Error('Você não pode solicitar a remoção da própria conta por aqui.');
  }

  const rosterSnap = await getDocs(query(collection(db, 'users'), where('conselheiro', '==', true), where('countryCode', '==', input.countryCode)));
  const eligibleVoterUids = rosterSnap.docs.map((d) => d.id).filter((uid) => uid !== input.targetUid);
  const eligibleVoterNames = rosterSnap.docs.reduce<Record<string, string>>((acc, d) => {
    if (d.id === input.targetUid) return acc;
    return { ...acc, [d.id]: (d.data().name as string | undefined) ?? 'Conselheiro' };
  }, {});

  if (eligibleVoterUids.length === 0) {
    throw new Error('Não há Conselheiros votantes disponíveis (fora o alvo) neste reino pra abrir esta solicitação.');
  }

  const docRef = await addDoc(collection(db, 'member_removal_requests'), {
    targetUid: input.targetUid,
    targetName: input.targetName,
    countryCode: input.countryCode,
    reason: input.reason.trim(),
    requestedByUid: input.requestedByUid,
    requestedByName: input.requestedByName,
    eligibleVoterUids,
    eligibleVoterNames,
    votes: {},
    status: 'voting',
    createdAt: serverTimestamp(),
    closesAt: Timestamp.fromDate(addDays(new Date(), VOTE_WINDOW_DAYS)),
  });

  await createNotificationsForUsers(eligibleVoterUids, {
    title: 'Solicitação de remoção de conta',
    message: `${input.requestedByName} (Rex) propôs a remoção de ${input.targetName}: "${input.reason.trim()}". Vote em até 7 dias.`,
    type: 'alert',
  });

  return docRef.id;
}

interface SettleOutcome {
  resolved: boolean;
  resolution?: MemberRemovalResolution;
}

async function settleMemberRemoval(requestId: string, triggeredByUid?: string): Promise<SettleOutcome> {
  const ref = doc(db, 'member_removal_requests', requestId);

  const outcome = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Solicitação não encontrada.');
    const request = { id: snap.id, ...(snap.data() as Omit<MemberRemovalRequest, 'id'>) };
    if (request.status !== 'voting') return { resolved: false };

    const votes = request.votes ?? {};
    const rosterSize = request.eligibleVoterUids.length;
    const removerCount = Object.values(votes).filter((v) => v === 'remover').length;
    const manterCount = Object.values(votes).filter((v) => v === 'manter').length;
    const votesCast = Object.keys(votes).length;
    const everyoneVoted = votesCast >= rosterSize;
    const closesAt = request.closesAt as Timestamp | undefined;
    const isPastDeadline = !!closesAt && Timestamp.now().toMillis() >= closesAt.toMillis();

    // Maioria do roster inteiro decide assim que cruzado; sem isso, todo mundo votar ou vencer o
    // prazo resolve por maioria simples dos votos lançados (empate exato mantém, status quo).
    let resolution: MemberRemovalResolution | null = null;
    if (removerCount > rosterSize / 2) resolution = 'removido';
    else if (manterCount > rosterSize / 2) resolution = 'mantido';
    else if (everyoneVoted || isPastDeadline) {
      resolution = removerCount > manterCount ? 'removido' : 'mantido';
    }

    if (!resolution) return { resolved: false };

    // Dracmas da conta removida não somem nem ficam retidos — vão pro Pote Régio do mesmo reino
    // que decidiu a remoção, mesmo destino que o principal de um empréstimo quitado
    // (`nationalLoanService.ts`).
    let transferredDracmas = 0;
    if (resolution === 'removido') {
      const targetRef = doc(db, 'users', request.targetUid);
      const targetPublicRef = doc(db, 'public_users', request.targetUid);
      const [targetSnap, targetPublicSnap] = await Promise.all([transaction.get(targetRef), transaction.get(targetPublicRef)]);
      const targetBalance = (targetSnap.data()?.dracmas as number | undefined) ?? 0;

      if (targetBalance > 0) {
        transferredDracmas = targetBalance;
        const ledgerMeta = await readLedgerMeta(transaction);
        writeLedgerEntry(transaction, ledgerMeta, {
          type: 'TRANSFER',
          origin: request.targetUid,
          destination: potAccountId(request.countryCode),
          amount: targetBalance,
          reason: `Remoção de conta decidida pelo Conselho: ${request.reason}`,
          authorizedBy: triggeredByUid ?? request.requestedByUid,
          sourceRef: { type: 'member_removal', id: requestId },
        });
        transaction.set(
          doc(db, 'national_pots', request.countryCode),
          { countryCode: request.countryCode, balance: increment(targetBalance), updatedAt: serverTimestamp() },
          { merge: true }
        );
      }

      // Conta já sem documento (apagada antes): só fecha a solicitação; a API conclui o resto.
      if (targetSnap.exists()) transaction.update(targetRef, {
        suspended: true,
        suspendedAt: serverTimestamp(),
        suspendedReason: 'remocao_conselho',
        conselheiro: false,
        admin: false,
        dominatium: false,
        ...(transferredDracmas > 0 ? { dracmas: increment(-transferredDracmas) } : {}),
      });
      // Espelho público acompanha o saldo (senão o auditor do Ledger acusa divergência enquanto a
      // conta estiver só suspensa, antes da exclusão).
      if (transferredDracmas > 0 && targetPublicSnap.exists()) {
        transaction.update(targetPublicRef, { dracmas: increment(-transferredDracmas) });
      }
    }

    transaction.update(ref, { status: 'resolved', resolution, resolvedAt: serverTimestamp() });

    return {
      resolved: true,
      resolution,
      targetUid: request.targetUid,
      targetName: request.targetName,
      eligibleVoterUids: request.eligibleVoterUids,
      transferredDracmas,
    };
  });

  if (!outcome.resolved) return outcome;
  const full = outcome as SettleOutcome & {
    targetUid: string;
    targetName: string;
    eligibleVoterUids: string[];
    transferredDracmas: number;
  };

  let purged = false;
  if (full.resolution === 'removido') {
    await closeMandate(full.targetUid, 'conselheiro', 'exclusao');
    await closeMandate(full.targetUid, 'rex', 'exclusao');

    // A transação acima só suspende (o navegador não apaga ninguém do Firebase Auth). Quem apaga login,
    // perfil e dados pessoais é a TYTO.club-API. Se ela falhar, a conta fica suspensa e o painel do
    // Conselheiro mostra "Concluir remoção" para tentar de novo — nunca some sem registro.
    try {
      purged = (await executeMemberRemovalPurge(requestId)).executed;
    } catch (error) {
      console.error('Remoção aprovada, mas a API não apagou a conta (fica suspensa):', error);
    }
  }

  await createNotificationsForUsers(purged ? full.eligibleVoterUids : [...full.eligibleVoterUids, full.targetUid], {
    title: 'Solicitação de remoção resolvida',
    message:
      full.resolution === 'removido'
        ? `${full.targetName} teve a conta ${purged ? 'apagada' : 'suspensa (exclusão pendente)'} por decisão do Conselho.${
            full.transferredDracmas > 0 ? ` ${formatDracmas(full.transferredDracmas)} foram repassados ao Pote Régio.` : ''
          }`
        : `A remoção de ${full.targetName} foi rejeitada pelo Conselho — a conta continua ativa.`,
    type: full.resolution === 'removido' ? 'critical' : 'info',
  });

  return { resolved: true, resolution: full.resolution };
}

export async function castMemberRemovalVote(requestId: string, voterUid: string, vote: MemberRemovalVote): Promise<SettleOutcome> {
  const ref = doc(db, 'member_removal_requests', requestId);
  let shouldSettle = false;

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Solicitação não encontrada.');
    const request = { id: snap.id, ...(snap.data() as Omit<MemberRemovalRequest, 'id'>) };

    if (request.status !== 'voting') throw new Error('Esta solicitação já foi resolvida.');
    if (!request.eligibleVoterUids.includes(voterUid)) throw new Error('Você não integra o roster votante desta solicitação.');
    if (request.votes?.[voterUid]) throw new Error('Você já votou nesta solicitação.');

    transaction.update(ref, { votes: { ...request.votes, [voterUid]: vote } });
    shouldSettle = true;
  });

  return shouldSettle ? settleMemberRemoval(requestId, voterUid) : { resolved: false };
}

export async function resolveMemberRemovalIfDue(requestId: string): Promise<SettleOutcome> {
  const snap = await getDoc(doc(db, 'member_removal_requests', requestId));
  if (!snap.exists()) return { resolved: false };
  const request = snap.data() as MemberRemovalRequest;
  if (request.status !== 'voting') return { resolved: false };
  const closesAt = request.closesAt as Timestamp | undefined;
  if (!closesAt || Timestamp.now().toMillis() < closesAt.toMillis()) return { resolved: false };
  return settleMemberRemoval(requestId);
}
