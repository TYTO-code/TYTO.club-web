import { API_URL } from './api';
import { auth } from './firebase';
import type { StudyLink, StudyLinkVisibility } from '../utils/studyLinks';

/*
 * Links de notas de estudo (GitHub, Notion, Obsidian…). Tudo na TYTO.club-API (`/api/study-links`):
 * ela valida a URL, deduz a plataforma, normaliza as tags e só devolve ao dono (ou as públicas).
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

  const response = await fetch(`${API_URL}/api/study-links${path}`, {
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

export interface StudyLinkInput {
  title: string;
  url: string;
  tags: string[];
  visibility: StudyLinkVisibility;
}

export function listMyStudyLinks(): Promise<StudyLink[]> {
  return request<StudyLink[]>('');
}

/** Só os links públicos de outro membro. */
export function listPublicStudyLinks(uid: string): Promise<StudyLink[]> {
  return request<StudyLink[]>(`/users/${encodeURIComponent(uid)}`);
}

export function createStudyLink(input: StudyLinkInput): Promise<StudyLink> {
  return request<StudyLink>('', { method: 'POST', body: input });
}

export function updateStudyLink(id: string, input: Partial<StudyLinkInput>): Promise<StudyLink> {
  return request<StudyLink>(`/${encodeURIComponent(id)}`, { method: 'PATCH', body: input });
}

export function deleteStudyLink(id: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
