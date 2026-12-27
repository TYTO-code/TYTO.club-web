import { API_URL } from './api';
import { auth } from './firebase';
import { readAssistants, type AssistantScope, type MemberAssistant } from '../utils/assistants';

/*
 * Assistentes virtuais do membro. Tudo na TYTO.club-API (`/api/assistants`, ID token): ela gera o
 * token (mostrado uma vez), guarda só o hash e decide o que a ponte entrega. Nada vai ao Firestore daqui.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/assistants${path}`, {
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

export interface IssuedAssistant {
  assistant: MemberAssistant;
  token: string;
}

function readIssued(raw: unknown): IssuedAssistant {
  const data = (raw ?? {}) as { assistant?: unknown; token?: unknown };
  const assistant = readAssistants([data.assistant])[0];
  if (!assistant || typeof data.token !== 'string') throw new Error('A API retornou uma resposta inválida.');
  return { assistant, token: data.token };
}

export async function listMyAssistants(): Promise<MemberAssistant[]> {
  return readAssistants(await request<unknown>(''));
}

export async function createAssistant(input: { name: string; scopes: AssistantScope[]; ttlDays: number }): Promise<IssuedAssistant> {
  return readIssued(await request<unknown>('', { method: 'POST', body: input }));
}

export async function rotateAssistant(id: string, ttlDays: number): Promise<IssuedAssistant> {
  return readIssued(await request<unknown>(`/${encodeURIComponent(id)}/rotate`, { method: 'POST', body: { ttlDays } }));
}

export async function revokeAssistant(id: string): Promise<void> {
  await request<unknown>(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
