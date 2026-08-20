import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { findConselheiroUids } from './polisPotService';
import type { PolisMediation } from '../types/polisMediation';

interface RecordMediationInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  tribunoUid: string;
  tribunoName: string;
  parties: { uid: string; name: string }[];
  summary: string;
  resolution: string;
}

/** Registra uma mediação já conduzida — poder exclusivo do Tribuno (Art. 4º §1º-§2º). */
export async function recordPolisMediation(input: RecordMediationInput): Promise<string> {
  if (input.parties.length === 0) {
    throw new Error('Informe ao menos uma parte envolvida.');
  }
  if (!input.summary.trim() || !input.resolution.trim()) {
    throw new Error('Resumo e resolução são obrigatórios.');
  }

  const docRef = await addDoc(collection(db, 'polis_mediations'), {
    polisId: input.polisId,
    polisName: input.polisName,
    countryCode: input.countryCode,
    tribunoUid: input.tribunoUid,
    tribunoName: input.tribunoName,
    partiesUids: input.parties.map((p) => p.uid),
    partiesNames: input.parties.map((p) => p.name),
    summary: input.summary.trim(),
    resolution: input.resolution.trim(),
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

/**
 * Contestação por qualquer parte envolvida (Art. 4º §4º) — mesmo espírito do
 * mecanismo de disputa já existente na plataforma (`disputeService.ts`),
 * simplificado aqui pra uma única contestação por mediação (a mediação já é
 * um registro fechado, não uma votação em aberto).
 */
export async function contestPolisMediation(
  mediationId: string,
  contestedByUid: string,
  contestedByName: string,
  reason: string
): Promise<void> {
  if (!reason.trim()) {
    throw new Error('Toda contestação exige justificativa.');
  }

  const mediationRef = doc(db, 'polis_mediations', mediationId);
  await updateDoc(mediationRef, {
    contested: true,
    contestedByUid,
    contestedByName,
    contestReason: reason.trim(),
    contestedAt: serverTimestamp(),
  });

  const mediationSnap = await getDoc(mediationRef);
  const mediation = mediationSnap.data() as PolisMediation | undefined;
  if (mediation) {
    const conselheiroUids = await findConselheiroUids(mediation.countryCode);
    if (conselheiroUids.length > 0) {
      await createNotificationsForUsers(conselheiroUids, {
        title: 'Mediação de Polis contestada',
        message: `${contestedByName} contestou uma mediação de ${mediation.tribunoName} em ${mediation.polisName}.`,
        type: 'alert',
      });
    }
  }
}

/** Decisão do Conselho/admin sobre a contestação (Art. 4º §4º-§5º). */
export async function decidePolisMediationContest(
  mediationId: string,
  decidedByUid: string,
  decision: 'upheld' | 'overturned',
  note: string
): Promise<void> {
  const mediationRef = doc(db, 'polis_mediations', mediationId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(mediationRef);
    if (!snap.exists()) throw new Error('Mediação não encontrada.');
    const mediation = { id: snap.id, ...(snap.data() as Omit<PolisMediation, 'id'>) };
    if (!mediation.contested || mediation.contestDecision) {
      throw new Error('Esta mediação não tem contestação pendente.');
    }

    let flaggedForAudit = false;
    if (decision === 'overturned') {
      const priorOverturnedSnap = await getDocs(
        query(
          collection(db, 'polis_mediations'),
          where('tribunoUid', '==', mediation.tribunoUid),
          where('contestDecision', '==', 'overturned')
        )
      );
      flaggedForAudit = priorOverturnedSnap.size > 0;
    }

    transaction.update(mediationRef, {
      contestDecision: decision,
      contestDecidedByUid: decidedByUid,
      contestDecidedAt: serverTimestamp(),
      contestDecisionNote: note.trim(),
      ...(flaggedForAudit ? { flaggedForAudit: true } : {}),
    });
  });
}
