import { API_URL } from './api';
import { auth } from './firebase';
import type { FormerLeaderFate } from '../types/projectLeaderChange';

/*
 * Substituição do líder técnico de Projeto pelo Conselho (`docs/ADMINISTRACAO_REINO.md` Art. 7º
 * §6º–§8º). Toda a regra vive na TYTO.club-API (`/api/projects/.../leader-changes`): quem pode
 * propor e votar, se o indicado é membro da TYTO, a maioria e a troca em `project_stats.members`.
 * O navegador só pede e mostra.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const response = await fetch(`${API_URL}/api/projects${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });

  let parsed: ApiResponse<T>;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !parsed.success || parsed.data === undefined) {
    throw new Error(parsed.message ?? `Erro HTTP ${response.status}.`);
  }
  return parsed.data;
}

export type LeaderChangeOutcome = { resolved: false } | { resolved: true; status: 'approved' | 'rejected' | 'stale' };

export function proposeLeaderChange(
  projectId: string,
  input: { newLeaderUid: string; reason: string; formerLeaderFate: FormerLeaderFate }
): Promise<{ changeId: string; voters: number }> {
  return request(`/${encodeURIComponent(projectId)}/leader-changes`, input);
}

export function voteLeaderChange(changeId: string, vote: 'sim' | 'nao'): Promise<LeaderChangeOutcome> {
  return request(`/leader-changes/${encodeURIComponent(changeId)}/vote`, { vote });
}

export function resolveLeaderChangeIfDue(changeId: string): Promise<LeaderChangeOutcome> {
  return request(`/leader-changes/${encodeURIComponent(changeId)}/resolve`);
}
