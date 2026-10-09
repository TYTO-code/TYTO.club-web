import { API_URL } from './api';
import { auth } from './firebase';
import type { Mission } from '../types/mission';
import type { DisputeVote } from '../types/dispute';

/*
 * Contestação da conclusão de uma missão. Toda a regra (limite de 3 por mês, quem vota, e-mail,
 * estorno dos Dracmas) vive na TYTO.club-API (`/api/disputes`, ver docs/MISSOES_EDICAO_E_CONTESTACAO.md
 * lá): o navegador só pede e mostra o resultado. O XP nunca é removido (docs/XP.md Art. 1º §1º).
 */

export const MAX_DISPUTES_PER_MONTH = 3;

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
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const response = await fetch(`${API_URL}/api/disputes${path}`, {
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

export interface DisputeQuota {
  used: number;
  limit: number;
}

/** Contestações que o membro já abriu neste mês. */
export function getDisputeQuota(): Promise<DisputeQuota> {
  return request('/quota');
}

export function createDispute(
  mission: Pick<Mission, 'id'>,
  reason: string
): Promise<{ disputeId: string; voters: number; usedThisMonth: number }> {
  return request('', { method: 'POST', body: { missionId: mission.id, reason } });
}

export function castDisputeVote(
  disputeId: string,
  vote: DisputeVote
): Promise<{ resolved: boolean; resolution?: DisputeVote }> {
  return request(`/${encodeURIComponent(disputeId)}/vote`, { method: 'POST', body: { vote } });
}
