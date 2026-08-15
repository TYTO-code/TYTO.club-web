import {
  addDoc,
  collection,
  deleteField,
  doc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { SYSTEM_BURN } from '../types/ledger';
import type { Mission } from '../types/mission';
import type { Dispute, DisputeVote } from '../types/dispute';

const MIN_COUNCILORS_PER_COUNTRY = 3;
const PENALTY_XP = 1000;

interface RaisedBy {
  uid: string;
  name: string;
}

function resolveMissionPath(mission: Mission): string {
  // `missions` é sempre uma coleção plana — mesmo missões de projeto guardam
  // `projectId` como campo, não como uma subcoleção `projects/{id}/missions`.
  return `missions/${mission.id}`;
}

/**
 * Conselheiros de fato (Carta Institucional, Art. III/IV) — não "qualquer admin
 * com país". A fonte de verdade é `users/{uid}.conselheiro == true` (que também
 * é o que concede acesso de admin, ver `conselhoService.ts`), não a coleção
 * `admins` diretamente. Busca todos de uma vez e agrupa por país no cliente —
 * evita depender de índice composto, e o total de Conselheiros da comunidade
 * inteira é sempre pequeno (assentos = ⌈membros ÷ 10⌉ por país).
 */
async function findCouncilorUids(targetCountries: string[]): Promise<string[]> {
  const snapshot = await getDocs(query(collection(db, 'users'), where('conselheiro', '==', true)));

  const byCountry = new Map<string, string[]>();
  snapshot.docs.forEach((docSnap) => {
    const countryCode = docSnap.data()?.countryCode as string | undefined;
    if (!countryCode) return;
    const list = byCountry.get(countryCode) ?? [];
    list.push(docSnap.id);
    byCountry.set(countryCode, list);
  });

  const specificCountryUids = targetCountries.flatMap((country) => byCountry.get(country) ?? []);
  const globalUids = byCountry.get('GLOBAL') ?? [];

  // Reforço de quórum: se poucos Conselheiros cobrem especificamente o país da
  // missão, os Conselheiros 'GLOBAL' entram como reforço para evitar travar a
  // disputa ou deixá-la nas mãos de uma única pessoa.
  const combined = new Set(specificCountryUids);
  if (specificCountryUids.length < MIN_COUNCILORS_PER_COUNTRY) {
    globalUids.forEach((uid) => combined.add(uid));
  }

  if (combined.size > 0) {
    return Array.from(combined);
  }

  // Nenhum Conselheiro cobre esse país nem 'GLOBAL' ainda. Cai para todos os
  // Conselheiros existentes em vez de travar a contestação.
  return snapshot.docs.map((docSnap) => docSnap.id);
}

export async function createDispute(mission: Mission, reason: string, raisedBy: RaisedBy): Promise<void> {
  const accusedUid = mission.completedBy?.uid;
  if (!accusedUid) {
    throw new Error('Esta missão não possui um responsável pela conclusão a ser contestado.');
  }

  if (accusedUid === raisedBy.uid) {
    throw new Error('Você não pode contestar a própria conclusão de missão.');
  }

  const targetCountries = mission.targetCountries ?? ['GLOBAL'];
  const councilorUids = (await findCouncilorUids(targetCountries)).filter(
    (uid) => uid !== accusedUid && uid !== raisedBy.uid
  );

  if (councilorUids.length === 0) {
    throw new Error('Nenhum Conselheiro está disponível para revisar esta contestação no momento.');
  }

  const disputeData: Omit<Dispute, 'id'> = {
    missionId: mission.id,
    missionPath: resolveMissionPath(mission),
    missionTitle: mission.title ?? 'Missão sem título',
    rewardXp: mission.rewardXp ?? 0,
    rewardDracmas: mission.rewardDracmas ?? 0,
    targetCountries,
    scope: mission.scope,
    projectId: mission.projectId ?? null,
    accusedUid,
    accusedName: mission.completedBy?.name ?? 'Membro desconhecido',
    raisedByUid: raisedBy.uid,
    raisedByName: raisedBy.name,
    reason,
    status: 'pending',
    notifiedCouncilorUids: councilorUids,
    votes: {},
  };

  await addDoc(collection(db, 'disputes'), {
    ...disputeData,
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers(councilorUids, {
    title: 'Contestação de missão',
    message: `A conclusão da missão "${disputeData.missionTitle}" por ${disputeData.accusedName} foi contestada e precisa do seu voto.`,
    type: 'alert',
  });
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: DisputeVote;
}

export async function castDisputeVote(
  disputeId: string,
  voterUid: string,
  vote: DisputeVote
): Promise<CastVoteResult> {
  const disputeRef = doc(db, 'disputes', disputeId);

  const result = await runTransaction(db, async (transaction) => {
    const disputeSnap = await transaction.get(disputeRef);
    if (!disputeSnap.exists()) {
      throw new Error('Disputa não encontrada.');
    }

    const dispute = disputeSnap.data() as Dispute;

    if (dispute.status !== 'pending' || dispute.votes?.[voterUid]) {
      return { resolved: dispute.status !== 'pending', resolution: dispute.resolution };
    }

    const notified = dispute.notifiedCouncilorUids ?? [];
    const updatedVotes: Record<string, DisputeVote> = { ...dispute.votes, [voterUid]: vote };

    const upholdCount = Object.values(updatedVotes).filter((v) => v === 'uphold').length;
    const dismissCount = Object.values(updatedVotes).filter((v) => v === 'dismiss').length;
    const majority = Math.floor(notified.length / 2) + 1;
    const everyoneVoted = Object.keys(updatedVotes).length >= notified.length;

    let resolution: DisputeVote | null = null;
    if (upholdCount >= majority) resolution = 'uphold';
    else if (dismissCount >= majority) resolution = 'dismiss';
    else if (everyoneVoted) resolution = 'dismiss'; // empate = rejeita a contestação

    if (!resolution) {
      transaction.update(disputeRef, { votes: updatedVotes });
      return { resolved: false };
    }

    if (resolution === 'uphold') {
      // Firestore exige que todas as leituras de uma transação aconteçam
      // antes de qualquer escrita — por isso os dois `transaction.get`
      // (usuário acusado + missão) vêm primeiro, e só depois as escritas.
      const accusedRef = doc(db, 'users', dispute.accusedUid);
      const accusedSnap = await transaction.get(accusedRef);

      const missionRef = doc(db, dispute.missionPath);
      let missionExists = false;
      let missionData: Record<string, unknown> | undefined;
      try {
        const missionSnap = await transaction.get(missionRef);
        missionExists = missionSnap.exists();
        missionData = missionSnap.data();
      } catch (missionReadError) {
        console.error('Não foi possível ler o documento da missão contestada:', missionReadError);
      }

      // Leitura do Ledger precisa acontecer aqui, antes de qualquer escrita —
      // o Firestore exige que todas as leituras de uma transação venham primeiro.
      const rewardDracmas = dispute.rewardDracmas ?? 0;
      const ledgerMeta = rewardDracmas > 0 ? await readLedgerMeta(transaction) : null;

      // A penalidade (Dracmas ganhos com a missão + o XP da missão + os 1000
      // XP de penalidade) é aplicada sempre que a contestação é aceita — ela
      // NÃO depende de também conseguirmos reverter o documento da missão,
      // já que missões públicas podem não ter um espelho gravável/legível no
      // Firestore (o backend externo é quem controla o estado real delas).
      if (accusedSnap.exists()) {
        transaction.update(accusedRef, {
          dracmas: increment(-rewardDracmas),
          xp: increment(-(dispute.rewardXp ?? 0) - PENALTY_XP),
        });
      }

      // Registro imutável no Ledger da CMT (Casa da Moeda) — a penalidade é
      // uma destruição de Dracmas (BURN), não uma transferência: o valor havia
      // sido creditado indevidamente e deixa de existir, não vai pra ninguém.
      if (ledgerMeta) {
        writeLedgerEntry(transaction, ledgerMeta, {
          type: 'BURN',
          origin: dispute.accusedUid,
          destination: SYSTEM_BURN,
          amount: rewardDracmas,
          reason: `Penalidade de disputa — missão "${dispute.missionTitle}"`,
          authorizedBy: voterUid,
          sourceRef: { type: 'dispute', id: disputeId },
        });
      }

      // Reverter a missão para "disponível" é best-effort.
      const completedBy = missionData?.completedBy as { uid?: string } | undefined;
      if (missionExists && completedBy?.uid === dispute.accusedUid) {
        transaction.update(missionRef, { completedBy: deleteField(), status: 'available' });
      }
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
    const disputeSnap = await getDocs(query(collection(db, 'disputes'), where('__name__', '==', disputeId)));
    const dispute = disputeSnap.docs[0]?.data() as Dispute | undefined;
    if (dispute) {
      await createNotificationsForUsers([dispute.accusedUid, dispute.raisedByUid], {
        title: 'Contestação de missão resolvida',
        message:
          result.resolution === 'uphold'
            ? `A contestação sobre "${dispute.missionTitle}" foi aceita pelo Conselho. A missão voltou a ficar disponível.`
            : `A contestação sobre "${dispute.missionTitle}" foi rejeitada pelo Conselho. A conclusão foi mantida.`,
        type: 'info',
      });
    }
  }

  return result;
}
