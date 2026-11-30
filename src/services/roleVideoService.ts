import { API_URL } from './api';
import { auth } from './firebase';
import { parseRoleVideoList, type RoleVideo, type RoleVideoList, type VideoAudience } from '../utils/roleVideos';

/*
 * Vídeos por cargo. Tudo na TYTO.club-API (`/api/videos`): ela relê o cargo do membro e só devolve os
 * vídeos (e os links) que ele pode ver; cadastrar e definir o público é só para Conselheiros.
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

  const response = await fetch(`${API_URL}/api/videos${path}`, {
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

export interface RoleVideoInput {
  title: string;
  description: string;
  url: string;
  audience: VideoAudience;
}

export async function listRoleVideos(): Promise<RoleVideoList> {
  return parseRoleVideoList(await request<unknown>(''));
}

export function createRoleVideo(input: RoleVideoInput): Promise<RoleVideo> {
  return request<RoleVideo>('', { method: 'POST', body: input });
}

export function updateRoleVideo(id: string, input: Partial<RoleVideoInput>): Promise<RoleVideo> {
  return request<RoleVideo>(`/${encodeURIComponent(id)}`, { method: 'PATCH', body: input });
}

export function deleteRoleVideo(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
