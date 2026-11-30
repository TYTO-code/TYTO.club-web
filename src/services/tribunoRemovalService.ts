import { API_URL } from './api';
import { auth } from './firebase';
import type { TribunoRemovalBallot, TribunoRemovalGround } from '../types/tribunoRemoval';

/*
 * Destituição/não-renovação do Tribuno pelo Conselho e renúncia do próprio Tribuno
 * (`docs/TRIBUNO.md`). Toda a regra vive na TYTO.club-API (`/api/tribuno`): quem pode propor,
 * roster congelado, cédula secreta, maioria, e o efeito na Pólis e no mandato. O navegador só pede e mostra.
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

  const response = await fetch(`${API_URL}/api/tribuno${path}`, {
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

export type TribunoRemovalOutcome = { resolved: false } | { resolved: true; status: 'removed' | 'kept' | 'stale' };

export function proposeTribunoRemoval(input: {
  polisId: string;
  reason: string;
  ground: TribunoRemovalGround;
}): Promise<{ removalId: string; voters: number }> {
  return request('/removals', input);
}

export function voteTribunoRemoval(removalId: string, vote: TribunoRemovalBallot): Promise<TribunoRemovalOutcome> {
  return request(`/removals/${encodeURIComponent(removalId)}/vote`, { vote });
}

export function resolveTribunoRemovalIfDue(removalId: string): Promise<TribunoRemovalOutcome> {
  return request(`/removals/${encodeURIComponent(removalId)}/resolve`);
}

export function resignTribuno(input: { polisId: string; message: string }): Promise<{ resignationId: string }> {
  return request('/resign', input);
}
