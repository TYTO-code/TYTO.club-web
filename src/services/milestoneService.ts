import { API_URL } from './api';
import { auth } from './firebase';
import { parseBoard, parseProjects, type MilestoneAction, type ProjectMilestoneBoard, type ProjectMilestones } from '../utils/projectMilestones';

/* Marcos dos projetos na TYTO.club-API, que decide quem vê, quem aceita, quem confere e o pagamento do prêmio. */
async function request(path: string, method = 'GET', payload?: unknown): Promise<unknown> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Você precisa estar autenticado.');
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await user.getIdToken()}`,
      ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  const body = (await response.json().catch(() => null)) as { success?: boolean; data?: unknown; message?: string } | null;
  if (!response.ok || !body?.success) throw new Error(body?.message ?? `Erro HTTP ${response.status}.`);
  return body.data;
}

const enc = encodeURIComponent;

export async function listMilestones(projectId: string): Promise<ProjectMilestoneBoard> {
  return parseBoard(await request(`/api/projects/${enc(projectId)}/milestones`));
}

export async function listRealmMilestones(countryCode: string): Promise<ProjectMilestones[]> {
  return parseProjects(await request(`/api/milestones?countryCode=${enc(countryCode)}`));
}

export async function runMilestoneAction(projectId: string, milestoneId: string, action: MilestoneAction, reason?: string): Promise<void> {
  await request(`/api/projects/${enc(projectId)}/milestones/${enc(milestoneId)}/${action}`, 'POST', { reason });
}

export interface MilestoneDraft {
  title: string;
  criteria: string;
  ownerUid: string;
  dueDate: string;
  reward: number;
  /** O mesmo em novas tentativas: a API nunca cria dois marcos iguais. */
  requestId: string;
}

export async function proposeMilestone(projectId: string, draft: MilestoneDraft): Promise<void> {
  await request(`/api/projects/${enc(projectId)}/milestones`, 'POST', draft);
}
