import { API_URL } from './api';
import { auth } from './firebase';
import type { ProjectClient, ProjectClientInput, ClientInteraction, ClientInteractionInput, LegacyClient } from '../utils/projectClients';
import { parseRetrato, type Retrato } from '../utils/projectRetrato';

/*
 * Página de projetos (`/project-dashboard`) na TYTO.club-API:
 * - retrato do projeto (`/api/gerente/projetos/:id/retrato`): a API decide o que cada papel vê;
 * - clientes do projeto (`/api/projects/:id/clients`): membros veem, o líder (ou admin) grava e o Conselheiro do reino traz os dele.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }
  return body.data;
}

const enc = encodeURIComponent;

export async function getRetrato(projectId: string): Promise<Retrato> {
  return parseRetrato(await request<unknown>(`/api/gerente/projetos/${enc(projectId)}/retrato`));
}

export function listProjectClients(projectId: string): Promise<{ clients: ProjectClient[]; legacy: LegacyClient[]; canManage: boolean; canCreate?: boolean }> {
  return request(`/api/projects/${enc(projectId)}/clients`);
}

export function createProjectClient(projectId: string, input: ProjectClientInput): Promise<ProjectClient> {
  return request(`/api/projects/${enc(projectId)}/clients`, { method: 'POST', body: input });
}

export function updateProjectClient(projectId: string, clientId: string, input: Partial<ProjectClientInput>): Promise<ProjectClient> {
  return request(`/api/projects/${enc(projectId)}/clients/${enc(clientId)}`, { method: 'PATCH', body: input });
}

export function deleteProjectClient(projectId: string, clientId: string): Promise<{ id: string }> {
  return request(`/api/projects/${enc(projectId)}/clients/${enc(clientId)}`, { method: 'DELETE' });
}

export function removeLegacyClient(projectId: string, legacy: LegacyClient): Promise<{ removed: boolean }> {
  return request(`/api/projects/${enc(projectId)}/clients/legacy/remove`, {
    method: 'POST',
    body: { index: legacy.index, name: legacy.name },
  });
}

export function listClientInteractions(projectId: string, clientId: string): Promise<ClientInteraction[]> {
  return request(`/api/projects/${enc(projectId)}/clients/${enc(clientId)}/interactions`);
}

export function addClientInteraction(projectId: string, clientId: string, input: ClientInteractionInput): Promise<{ id: string }> {
  return request(`/api/projects/${enc(projectId)}/clients/${enc(clientId)}/interactions`, { method: 'POST', body: input });
}

export function deleteClientInteraction(projectId: string, clientId: string, id: string): Promise<{ id: string }> {
  return request(`/api/projects/${enc(projectId)}/clients/${enc(clientId)}/interactions/${enc(id)}`, { method: 'DELETE' });
}

export interface ProposedTask {
  id: string;
  name: string;
  url: string;
  status: string;
  weight: number;
}

export interface MissionProposal {
  id: string;
  title: string;
  description: string;
  /** Quem deu o título: a IA (se o líder ligou e o Rex mantém ligada) ou a regra. */
  titleSource?: 'ai' | 'rule';
  totalWeight: number;
  tasks: ProposedTask[];
}

export interface MissionProposalList {
  connected: boolean;
  proposals: MissionProposal[];
  loose: ProposedTask[];
  truncated: boolean;
}

export function listMissionProposals(projectId: string): Promise<MissionProposalList> {
  return request(`/api/gerente/projetos/${enc(projectId)}/propostas`);
}

export function approveMissionProposal(
  projectId: string,
  input: { title: string; description: string; category: string; minTier: string; rewardDracmas: number; taskIds: string[] }
): Promise<{ missionId: string }> {
  return request(`/api/gerente/projetos/${enc(projectId)}/propostas/aprovar`, { method: 'POST', body: input });
}

export interface AutoMissionState {
  aiNaming: boolean;
  autoCreate: boolean;
  potPerMission: number;
  category: string;
  minTier: string;
  privacyAccepted: boolean;
  llmOn: boolean;
  feeDracmas: number;
  perDay: number;
  perWeek: number;
  createdToday: number;
  createdThisWeek: number;
  minPot: number;
  maxPot: number;
}

export type AutoMissionInput = Partial<
  Pick<AutoMissionState, 'aiNaming' | 'autoCreate' | 'potPerMission' | 'category' | 'minTier' | 'privacyAccepted'>
>;

export function getAutoMissions(projectId: string): Promise<AutoMissionState> {
  return request(`/api/gerente/projetos/${enc(projectId)}/missoes-automaticas`);
}

export function saveAutoMissions(projectId: string, input: AutoMissionInput): Promise<AutoMissionState> {
  return request(`/api/gerente/projetos/${enc(projectId)}/missoes-automaticas`, { method: 'PUT', body: input });
}
