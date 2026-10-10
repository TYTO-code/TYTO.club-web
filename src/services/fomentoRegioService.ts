import { formatDracmas } from '../utils/dracmas';
import { addDoc, collection, doc, getDoc, getDocs, increment, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';
import { readLedgerMeta, writeLedgerEntry } from './ledgerService';
import { potAccountId } from '../types/ledger';
import type { MentoriaEmpresarial, ParceriaRegio, ProjectInvestment } from '../types/fomentoRegio';

async function findRexUids(countryCode: string): Promise<string[]> {
  const snap = await getDocs(query(collection(db, 'users'), where('dominatium', '==', true), where('countryCode', '==', countryCode)));
  return snap.docs.map((d) => d.id);
}

// ---------- Investimento Direto (§9º) ----------

interface ProposeInvestmentInput {
  countryCode: string;
  projectId: string;
  projectTitle: string;
  leaderUid: string;
  leaderName: string;
  amount: number;
  justification: string;
  proposedByUid: string;
  proposedByName: string;
}

/** Proposta do Conselho de investimento direto numa empresa/projeto — aprovado/vetado pelo Rex (§9º). */
export async function proposeProjectInvestment(input: ProposeInvestmentInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor do investimento deve ser um inteiro maior que zero.');
  if (!input.justification.trim()) throw new Error('Todo investimento direto exige justificativa.');

  const docRef = await addDoc(collection(db, 'project_investments'), {
    countryCode: input.countryCode,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    leaderUid: input.leaderUid,
    leaderName: input.leaderName,
    amount: input.amount,
    justification: input.justification.trim(),
    proposedByUid: input.proposedByUid,
    proposedByName: input.proposedByName,
    status: 'pending_approval',
    createdAt: serverTimestamp(),
  });

  const rexUids = await findRexUids(input.countryCode);
  if (rexUids.length > 0) {
    await createNotificationsForUsers(rexUids, {
      title: 'Investimento direto proposto',
      message: `${input.proposedByName} propôs investir ${formatDracmas(input.amount)} em "${input.projectTitle}".`,
      type: 'alert',
    });
  }

  return docRef.id;
}

export async function approveProjectInvestment(investmentId: string, rexUid: string): Promise<void> {
  const ref = doc(db, 'project_investments', investmentId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Investimento não encontrado.');
    const investment = { id: snap.id, ...(snap.data() as Omit<ProjectInvestment, 'id'>) };
    if (investment.status !== 'pending_approval') throw new Error('Este investimento já foi decidido.');

    const potRef = doc(db, 'national_pots', investment.countryCode);
    const potSnap = await transaction.get(potRef);
    const balance = (potSnap.data()?.balance as number | undefined) ?? 0;
    const reserved = (potSnap.data()?.reserved as number | undefined) ?? 0;
    const ledgerMeta = await readLedgerMeta(transaction);

    if (balance - reserved < investment.amount) {
      throw new Error(`Saldo disponível insuficiente no Pote Nacional (disponível: ${formatDracmas(balance - reserved)}).`);
    }

    writeLedgerEntry(transaction, ledgerMeta, {
      type: 'GRANT',
      origin: potAccountId(investment.countryCode),
      destination: investment.leaderUid,
      amount: investment.amount,
      reason: investment.justification,
      authorizedBy: rexUid,
      sourceRef: { type: 'project_sale', id: investment.projectId },
    });

    transaction.set(potRef, { balance: increment(-investment.amount) }, { merge: true });
    transaction.update(doc(db, 'users', investment.leaderUid), { dracmas: increment(investment.amount) });

    transaction.update(ref, {
      status: 'approved',
      decidedByUid: rexUid,
      decidedAt: serverTimestamp(),
      ledgerTransactionId: `LDG-${String(ledgerMeta.nextSequence).padStart(9, '0')}`,
    });
  });

  const snap = await getDoc(ref);
  const investment = snap.data() as ProjectInvestment | undefined;
  if (investment) {
    await createNotificationsForUsers([investment.leaderUid], {
      title: 'Investimento direto aprovado',
      message: `O Rex aprovou um investimento de ${formatDracmas(investment.amount)} em "${investment.projectTitle}".`,
      type: 'success',
    });
  }
}

export async function vetoProjectInvestment(investmentId: string, rexUid: string, reason: string): Promise<void> {
  if (!reason.trim()) throw new Error('Todo veto exige justificativa.');
  const ref = doc(db, 'project_investments', investmentId);
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Investimento não encontrado.');
    const investment = snap.data() as ProjectInvestment;
    if (investment.status !== 'pending_approval') throw new Error('Este investimento já foi decidido.');
    transaction.update(ref, { status: 'vetoed', decidedByUid: rexUid, decidedAt: serverTimestamp(), vetoReason: reason.trim() });
  });
}

export async function listPendingProjectInvestments(countryCode: string): Promise<ProjectInvestment[]> {
  const snap = await getDocs(
    query(collection(db, 'project_investments'), where('countryCode', '==', countryCode), where('status', '==', 'pending_approval'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectInvestment, 'id'>) }));
}

// ---------- Mentoria Empresarial (§10º) ----------

const MAX_CONCURRENT_MENTORIAS = 3;

interface DesignateMentorInput {
  countryCode: string;
  projectId: string;
  projectTitle: string;
  mentorUid: string;
  mentorName: string;
  leaderUid: string;
  designatedByUid: string;
  designatedByName: string;
}

export async function designateMentorEmpresarial(input: DesignateMentorInput): Promise<string> {
  const activeSnap = await getDocs(
    query(collection(db, 'mentorias_empresariais'), where('mentorUid', '==', input.mentorUid), where('status', '==', 'active'))
  );
  if (activeSnap.size >= MAX_CONCURRENT_MENTORIAS) {
    throw new Error(`Limite de ${MAX_CONCURRENT_MENTORIAS} mentorias empresariais simultâneas atingido (§10º).`);
  }

  const docRef = await addDoc(collection(db, 'mentorias_empresariais'), {
    countryCode: input.countryCode,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    mentorUid: input.mentorUid,
    mentorName: input.mentorName,
    leaderUid: input.leaderUid,
    designatedByUid: input.designatedByUid,
    designatedByName: input.designatedByName,
    status: 'pending_consent',
    createdAt: serverTimestamp(),
  });

  await createNotificationsForUsers([input.leaderUid], {
    title: 'Mentor Empresarial proposto',
    message: `${input.designatedByName} propôs ${input.mentorName} como Mentor Empresarial de "${input.projectTitle}" — exige seu consentimento.`,
    type: 'info',
  });

  return docRef.id;
}

export async function respondMentoriaConsent(mentoriaId: string, leaderUid: string, accept: boolean): Promise<void> {
  const ref = doc(db, 'mentorias_empresariais', mentoriaId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Mentoria não encontrada.');
  const mentoria = snap.data() as MentoriaEmpresarial;
  if (mentoria.leaderUid !== leaderUid) throw new Error('Só o líder técnico do projeto pode responder.');
  if (mentoria.status !== 'pending_consent') throw new Error('Esta mentoria já foi decidida.');

  await updateDoc(ref, { status: accept ? 'active' : 'declined', decidedAt: serverTimestamp() });
}

export async function endMentoriaEmpresarial(mentoriaId: string): Promise<void> {
  await updateDoc(doc(db, 'mentorias_empresariais', mentoriaId), { status: 'ended', decidedAt: serverTimestamp() });
}

// ---------- Destaque Régio (§11º) ----------

interface GrantDestaqueInput {
  countryCode: string;
  projectId: string;
  projectTitle: string;
  justification: string;
  grantedByUid: string;
  grantedByName: string;
}

export async function grantDestaqueRegio(input: GrantDestaqueInput): Promise<string> {
  if (!input.justification.trim()) throw new Error('Todo Destaque Régio exige justificativa.');
  const docRef = await addDoc(collection(db, 'destaques_regio'), {
    countryCode: input.countryCode,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    justification: input.justification.trim(),
    grantedByUid: input.grantedByUid,
    grantedByName: input.grantedByName,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// ---------- Parceria Reconhecida (§12º) ----------

interface ProposeParceriaInput {
  countryCode: string;
  projectAId: string;
  projectATitle: string;
  projectALeaderUid: string;
  projectBId: string;
  projectBTitle: string;
  projectBLeaderUid: string;
  proposedByUid: string;
  proposedByName: string;
}

export async function proposeParceriaRegio(input: ProposeParceriaInput): Promise<string> {
  const docRef = await addDoc(collection(db, 'parcerias_regio'), {
    countryCode: input.countryCode,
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
    title: 'Parceria Reconhecida proposta',
    message: `${input.proposedByName} propôs reconhecer uma parceria entre "${input.projectATitle}" e "${input.projectBTitle}" — exige consentimento dos dois líderes.`,
    type: 'info',
  });

  return docRef.id;
}

export async function respondParceriaConsent(parceriaId: string, leaderUid: string, accept: boolean): Promise<void> {
  const ref = doc(db, 'parcerias_regio', parceriaId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Parceria não encontrada.');
    const parceria = snap.data() as ParceriaRegio;
    if (parceria.status !== 'pending_consent') throw new Error('Esta parceria já foi decidida.');

    if (!accept) {
      transaction.update(ref, { status: 'declined' });
      return;
    }

    if (parceria.projectALeaderUid === leaderUid) {
      const bothConsent = parceria.consentB;
      transaction.update(ref, { consentA: true, status: bothConsent ? 'active' : 'pending_consent' });
    } else if (parceria.projectBLeaderUid === leaderUid) {
      const bothConsent = parceria.consentA;
      transaction.update(ref, { consentB: true, status: bothConsent ? 'active' : 'pending_consent' });
    } else {
      throw new Error('Só os líderes técnicos dos projetos envolvidos podem responder.');
    }
  });
}
