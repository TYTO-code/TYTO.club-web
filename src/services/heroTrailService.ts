import { API_URL } from './api';
import { auth } from './firebase';
import type { HeroReviewItem, HeroTrailProgress, HeroTrailPublic, HeroTrailsMine } from '../types/heroTrails';

/*
 * Trilhas do herói. Tudo na TYTO.club-API (`/api/hero-trails`): ela guarda o checklist, aceita o envio
 * da etapa e decide quem pode confirmar (Conselheiro, Rex ou admin, relido no servidor).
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
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const response = await fetch(`${API_URL}/api/hero-trails${path}`, {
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

const seg = encodeURIComponent;

export function getMyHeroTrails(): Promise<HeroTrailsMine> {
  return request('/me');
}

export function setHeroTask(trailId: string, taskId: string, done: boolean): Promise<HeroTrailProgress> {
  return request(`/me/${seg(trailId)}/tasks/${seg(taskId)}`, { method: 'PUT', body: { done } });
}

export function submitHeroStage(
  trailId: string,
  stageId: string,
  input: { evidenceUrl: string; note?: string }
): Promise<HeroTrailProgress> {
  return request(`/me/${seg(trailId)}/stages/${seg(stageId)}/submit`, { method: 'POST', body: input });
}

export function getMemberHeroTrails(uid: string): Promise<{ progress: HeroTrailPublic[] }> {
  return request(`/members/${seg(uid)}`);
}

export function listHeroReviews(): Promise<HeroReviewItem[]> {
  return request('/reviews');
}

export function reviewHeroStage(
  memberUid: string,
  trailId: string,
  decision: 'approve' | 'reject',
  reason?: string
): Promise<unknown> {
  return request(`/reviews/${seg(memberUid)}/${seg(trailId)}/${decision}`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
}
