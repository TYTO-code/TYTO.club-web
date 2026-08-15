import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { listAvailableMissions } from './missionService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { SYSTEM_MINT } from '../types/ledger';
import type { Mission } from '../types/mission';
import type { DuxMentoria } from '../types/duxMentoria';

const MAX_CONCURRENT_MENTORIAS = 3;
const DUX_BONUS_RATE = 0.4; // Art. VI da Carta Institucional: +40% XP e +40% Dracmas

interface PersonRef {
  uid: string;
  name: string;
}

function buildMentoriaId(missionId: string, mentoradoUid: string): string {
  return `${missionId}__${mentoradoUid}`;
}

function isMissionOpen(mission: Mission): boolean {
  return mission.status !== 'completed' && !mission.completedBy;
}

export async function registerMentoria(dux: PersonRef, mentee: PersonRef, mission: Mission): Promise<void> {
  if (dux.uid === mentee.uid) {
    throw new Error('Você não pode registrar uma mentoria para si mesmo.');
  }

  if (!isMissionOpen(mission)) {
    throw new Error('Esta missão já foi concluída — o registro precisa acontecer antes da conclusão.');
  }

  const activeMentorshipsSnap = await getDocs(query(collection(db, 'dux_mentorias'), where('duxUid', '==', dux.uid)));
  const activeCount = activeMentorshipsSnap.docs.filter((docSnap) => {
    const status = docSnap.data()?.status;
    return status === 'pendente_confirmacao' || status === 'confirmada';
  }).length;

  if (activeCount >= MAX_CONCURRENT_MENTORIAS) {
    throw new Error(`Você já atingiu o limite de ${MAX_CONCURRENT_MENTORIAS} mentorias simultâneas.`);
  }

  const mentoriaRef = doc(db, 'dux_mentorias', buildMentoriaId(mission.id, mentee.uid));
  const existing = await getDoc(mentoriaRef);
  if (existing.exists() && ['confirmada', 'concluida'].includes(existing.data()?.status)) {
    throw new Error('Já existe uma mentoria ativa para esta missão e este membro.');
  }

  const missionTitle = mission.title ?? 'Missão sem título';

  await setDoc(mentoriaRef, {
    duxUid: dux.uid,
    duxName: dux.name,
    mentoradoUid: mentee.uid,
    mentoradoName: mentee.name,
    missionId: mission.id,
    missionTitle,
    rewardXp: mission.rewardXp ?? 0,
    rewardDracmas: mission.rewardDracmas ?? 0,
    status: 'pendente_confirmacao',
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers([mentee.uid], {
    title: 'Pedido de mentoria',
    message: `${dux.name} quer te ajudar na missão "${missionTitle}" como Dux Vecturium. Confirme para que a mentoria valha.`,
    type: 'info',
  });
}

export async function confirmMentoria(mentoriaId: string, menteeUid: string): Promise<void> {
  const ref = doc(db, 'dux_mentorias', mentoriaId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Mentoria não encontrada.');

  const data = snap.data();
  if (data.mentoradoUid !== menteeUid) throw new Error('Você não pode confirmar esta mentoria.');
  if (data.status !== 'pendente_confirmacao') throw new Error('Esta mentoria já foi respondida.');

  await updateDoc(ref, { status: 'confirmada', confirmedAt: serverTimestamp() });
}

export async function declineMentoria(mentoriaId: string, actingUid: string): Promise<void> {
  const ref = doc(db, 'dux_mentorias', mentoriaId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Mentoria não encontrada.');

  const data = snap.data();
  if (data.mentoradoUid !== actingUid && data.duxUid !== actingUid) {
    throw new Error('Você não faz parte desta mentoria.');
  }
  if (data.status === 'concluida') throw new Error('Esta mentoria já foi concluída.');

  await updateDoc(ref, { status: 'cancelada' });
}

/**
 * Chamado reativamente quando o próprio mentorado observa uma nova missão em
 * `completedMissions` (Art. VI). Só marca a mentoria como aguardando
 * pagamento — não credita nada diretamente: nas regras reais do Firestore,
 * `users.dracmas` só pode ser alterado por um admin (nem o próprio dono pode).
 * O crédito de fato acontece em `approveMentoriaPayout`, quando um admin/CMT
 * aprova a fila de pagamentos pendentes. Idempotente — seguro pra ser chamado
 * mais de uma vez para a mesma missão.
 */
export async function markMentoriaAwaitingPayout(mentoradoUid: string, missionId: string): Promise<void> {
  const ref = doc(db, 'dux_mentorias', buildMentoriaId(missionId, mentoradoUid));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const data = snap.data() as DuxMentoria;
  if (data.status !== 'confirmada') return;

  await updateDoc(ref, { status: 'concluida_pendente_pagamento', completedAt: serverTimestamp() });
}

export interface ApprovedMentoriaPayout {
  duxUid: string;
  missionTitle: string;
  bonusXp: number;
  bonusDracmas: number;
}

/**
 * Aprova o pagamento de uma mentoria "aguardando pagamento" — só um admin
 * de fato consegue completar isto, porque as regras do Firestore exigem
 * admin pra tocar em `users.dracmas`. Credita o bônus ao Dux e registra a
 * entrada REWARD correspondente no Ledger da CMT, com `authorizedBy` sendo
 * o admin que aprovou.
 */
export async function approveMentoriaPayout(
  mentoriaId: string,
  adminUid: string
): Promise<ApprovedMentoriaPayout | null> {
  const ref = doc(db, 'dux_mentorias', mentoriaId);

  const result = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) return null;

    const data = snap.data() as DuxMentoria;
    if (data.status !== 'concluida_pendente_pagamento') return null;

    const duxRef = doc(db, 'users', data.duxUid);
    const duxSnap = await transaction.get(duxRef);
    const ledgerMeta = await readLedgerMeta(transaction);

    const bonusXp = Math.round((data.rewardXp ?? 0) * DUX_BONUS_RATE);
    const bonusDracmas = Math.round((data.rewardDracmas ?? 0) * DUX_BONUS_RATE);

    if (duxSnap.exists()) {
      transaction.update(duxRef, {
        xp: increment(bonusXp),
        dracmas: increment(bonusDracmas),
      });
    }

    if (bonusDracmas > 0) {
      writeLedgerEntry(transaction, ledgerMeta, {
        type: 'REWARD',
        origin: SYSTEM_MINT,
        destination: data.duxUid,
        amount: bonusDracmas,
        reason: `Bônus Dux Vecturium — missão "${data.missionTitle}"`,
        authorizedBy: adminUid,
        sourceRef: { type: 'mission', id: data.missionId },
      });
    }

    transaction.update(ref, { status: 'concluida', completedAt: serverTimestamp() });

    return { duxUid: data.duxUid, missionTitle: data.missionTitle, bonusXp, bonusDracmas };
  });

  if (result) {
    await createNotificationsForUsers([result.duxUid], {
      title: 'Mentoria concluída',
      message: `A missão "${result.missionTitle}" que você mentorou foi concluída. Você recebeu +${result.bonusXp} XP e +${result.bonusDracmas} Dracmas.`,
      type: 'success',
    });
  }

  return result;
}

export async function getMemberEnrolledOpenMissions(memberUid: string): Promise<Mission[]> {
  const watchersSnap = await getDocs(query(collection(db, 'missionWatchers'), where('uids', 'array-contains', memberUid)));
  const enrolledIds = new Set(watchersSnap.docs.map((docSnap) => docSnap.id));

  if (enrolledIds.size === 0) return [];

  const allMissions = await listAvailableMissions();
  return allMissions.filter((mission) => enrolledIds.has(mission.id) && isMissionOpen(mission));
}
