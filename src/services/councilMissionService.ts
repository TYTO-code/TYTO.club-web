import { API_URL } from './api';
import { auth } from './firebase';
import { parseCouncilBoard, parseProjectCouncilMissions, type CouncilBoard, type ProjectCouncilMissions } from '../utils/councilMissions';

/* Missões do Conselho na TYTO.club-API (`/api/council-missions`), que decide a lista, quem pode agir e o XP. */
async function request(path: string, method = 'GET', payload?: unknown): Promise<unknown> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Você precisa estar autenticado.');
  const response = await fetch(`${API_URL}/api/council-missions${path}`, {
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

export async function loadCouncilBoard(countryCode: string): Promise<CouncilBoard> {
  return parseCouncilBoard(await request(`?countryCode=${enc(countryCode)}`));
}

export async function loadProjectCouncilMissions(projectId: string): Promise<ProjectCouncilMissions> {
  return parseProjectCouncilMissions(await request(`/project/${enc(projectId)}`));
}

export interface MissionDraft {
  projectId: string;
  title: string;
  detail: string;
  urgent: boolean;
  /** O mesmo em novas tentativas: a API nunca cria duas iguais. */
  requestId: string;
}

export const writeCouncilMission = (draft: MissionDraft) => request('', 'POST', draft);
/** Também vale como "ainda estou nisso": renova o prazo de quem já está na missão. */
export const joinCouncilMission = (id: string, countryCode: string) => request(`/${enc(id)}/join`, 'POST', { countryCode });
export const leaveCouncilMission = (id: string) => request(`/${enc(id)}/leave`, 'POST', {});
export const finishCouncilMission = (id: string, result: string) => request(`/${enc(id)}/finish`, 'POST', { result });
export const confirmCouncilMission = (id: string) => request(`/${enc(id)}/confirm`, 'POST', {});
export const returnCouncilMission = (id: string, reason: string) => request(`/${enc(id)}/return`, 'POST', { reason });
export const removeCouncilMission = (id: string) => request(`/${enc(id)}`, 'DELETE');
