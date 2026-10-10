import { formatDracmas } from '../utils/dracmas';
import { addDoc, collection, doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { polisAccountId } from '../types/ledger';
import type { ParceriaLocal } from '../types/fomentoLocal';

// ---------- Investimento Local (§2º) ----------

interface InvestLocalInput {
  polisId: string;
  projectId: string;
  projectTitle: string;
  leaderUid: string;
  leaderName: string;
  amount: number;
  justification: string;
  tribunoUid: string;
  tribunoName: string;
}

/** Investimento Local — poder exclusivo do Tribuno dentro do orçamento já concedido (§2º), sem aprovação do Conselho. */
export async function investLocal(input: InvestLocalInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor do investimento deve ser um inteiro maior que zero.');
  if (!input.justification.trim()) throw new Error('Todo investimento local exige justificativa.');

  const polisPotRef = doc(db, 'polis_pots', input.polisId);
  const recordRef = doc(collection(db, 'polis_investments'));

  await runTransaction(db, async (transaction) => {
    const potSnap = await transaction.get(polisPotRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance - reserved < input.amount) {
      throw new Error(`Saldo disponível insuficiente no orçamento da Polis (disponível: ${formatDracmas(balance - reserved)}).`);
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'GRANT',
      origin: polisAccountId(input.polisId),
      destination: input.leaderUid,
      amount: input.amount,
      reason: input.justification,
      authorizedBy: input.tribunoUid,
      sourceRef: { type: 'project_sale', id: input.projectId },
    });

    transaction.set(polisPotRef, { balance: increment(-input.amount) }, { merge: true });
    transaction.update(doc(db, 'users', input.leaderUid), { dracmas: increment(input.amount) });

    transaction.set(recordRef, {
      polisId: input.polisId,
      projectId: input.projectId,
      projectTitle: input.projectTitle,
      leaderUid: input.leaderUid,
      leaderName: input.leaderName,
      amount: input.amount,
      justification: input.justification.trim(),
      tribunoUid: input.tribunoUid,
      tribunoName: input.tribunoName,
      createdAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerMeta.nextSequence).padStart(9, '0')}`,
    });
  });

  await createNotificationsForUsers([input.leaderUid], {
    title: 'Investimento local recebido',
    message: `O Tribuno investiu ${formatDracmas(input.amount)} em "${input.projectTitle}".`,
    type: 'success',
  });

  return recordRef.id;
}

// ---------- Destaque Local (§3º) ----------

interface GrantDestaqueLocalInput {
  polisId: string;
  projectId: string;
  projectTitle: string;
  justification: string;
  grantedByUid: string;
  grantedByName: string;
}

export async function grantDestaqueLocal(input: GrantDestaqueLocalInput): Promise<string> {
  if (!input.justification.trim()) throw new Error('Todo Destaque Local exige justificativa.');
  const docRef = await addDoc(collection(db, 'destaques_locais'), {
    polisId: input.polisId,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    justification: input.justification.trim(),
    grantedByUid: input.grantedByUid,
    grantedByName: input.grantedByName,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// ---------- Parceria Local (§4º) ----------

interface ProposeParceriaLocalInput {
  polisId: string;
  projectAId: string;
  projectATitle: string;
  projectALeaderUid: string;
  projectBId: string;
  projectBTitle: string;
  projectBLeaderUid: string;
  proposedByUid: string;
  proposedByName: string;
}

export async function proposeParceriaLocal(input: ProposeParceriaLocalInput): Promise<string> {
  const docRef = await addDoc(collection(db, 'parcerias_locais'), {
    polisId: input.polisId,
    projectAId: input.projectAId,
    projectATitle: input.projectATitle,
    projectALeaderUid: input.projectALeaderUid,
    projectBId: input.projectBId,
    projectBTitle: input.projectBTitle,
    projectBLeaderUid: input.projectBLeaderUid,
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    consentA: false,
    consentB: false,
    status: 'pending_consent',
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers([input.projectALeaderUid, input.projectBLeaderUid], {
    title: 'Parceria Local proposta',
    message: `${input.proposedByName} propôs reconhecer uma parceria entre "${input.projectATitle}" e "${input.projectBTitle}" — exige consentimento dos dois líderes.`,
    type: 'info',
  });

  return docRef.id;
}

export async function respondParceriaLocalConsent(parceriaId: string, leaderUid: string, accept: boolean): Promise<void> {
  const ref = doc(db, 'parcerias_locais', parceriaId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Parceria não encontrada.');
    const parceria = snap.data() as ParceriaLocal;
    if (parceria.status !== 'pending_consent') throw new Error('Esta parceria já foi decidida.');

    if (!accept) {
      transaction.update(ref, { status: 'declined' });
      return;
    }

    if (parceria.projectALeaderUid === leaderUid) {
      transaction.update(ref, { consentA: true, status: parceria.consentB ? 'active' : 'pending_consent' });
    } else if (parceria.projectBLeaderUid === leaderUid) {
      transaction.update(ref, { consentB: true, status: parceria.consentA ? 'active' : 'pending_consent' });
    } else {
      throw new Error('Só os líderes técnicos dos projetos envolvidos podem responder.');
    }
  });
}
