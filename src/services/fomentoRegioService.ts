import { addDoc, collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { governancePost } from './governanceApi';
import { createNotificationsForUsers } from './notificationService';
import type { MentoriaEmpresarial, ParceriaRegio, ProjectInvestment } from '../types/fomentoRegio';

// ---------- Investimento Direto (§9º) ----------

interface ProposeInvestmentInput {
  projectId: string;
  amount: number;
  justification: string;
  /** Ignorados: a API usa o Conselheiro autenticado e relê reino, líder e título do projeto. */
  countryCode?: string;
  projectTitle?: string;
  leaderUid?: string;
  leaderName?: string;
  proposedByUid?: string;
  proposedByName?: string;
}

/**
 * Investimento direto do Pote em um projeto pela TYTO.club-API (`/api/project-investments`): o Conselheiro propõe e
 * o Rex do mesmo reino aprova ou veta. Cargo, país, líder e saldo vêm do servidor; o Dracma sai do Pote pelo Ledger.
 */
export async function proposeProjectInvestment(input: ProposeInvestmentInput): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor do investimento deve ser um inteiro maior que zero.');
  if (!input.justification.trim()) throw new Error('Todo investimento direto exige justificativa.');
  const { id } = await governancePost<{ id: string }>('/api/project-investments', {
    projectId: input.projectId,
    amount: input.amount,
    justification: input.justification.trim(),
  });
  return id;
}

export async function approveProjectInvestment(investmentId: string, _rexUid?: string): Promise<void> {
  await governancePost(`/api/project-investments/${encodeURIComponent(investmentId)}/approve`, {});
}

export async function vetoProjectInvestment(investmentId: string, _rexUid: string | undefined, reason: string): Promise<void> {
  if (!reason.trim()) throw new Error('Todo veto exige justificativa.');
  await governancePost(`/api/project-investments/${encodeURIComponent(investmentId)}/veto`, { reason: reason.trim() });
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
