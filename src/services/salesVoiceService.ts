import { API_URL } from './api';
import { auth } from './firebase';
import {
  parseVoiceTest,
  parseVoiceVersions,
  parseVoiceView,
  type VoiceTestResult,
  type VoiceVersion,
  type VoiceView,
} from '../utils/salesVoice';

/*
 * Tom de voz do agente de vendas. Tudo na TYTO.club-API (`/api/vendas/tom-de-voz/:scope`): ela relê o cargo de quem
 * pede e decide quem edita; o teste e a regra de publicar também são dela.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request(path: string, init: { method?: string; body?: unknown } = {}): Promise<unknown> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/vendas/tom-de-voz${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  let body: ApiResponse<unknown>;
  try {
    body = (await response.json()) as ApiResponse<unknown>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }
  return body.data;
}

const scopePath = (scope: string) => `/${encodeURIComponent(scope)}`;

export async function getVoice(scope: string): Promise<VoiceView> {
  return parseVoiceView(await request(scopePath(scope)));
}

export async function saveVoiceDraft(scope: string, text: string): Promise<VoiceView> {
  return parseVoiceView(await request(`${scopePath(scope)}/rascunho`, { method: 'PUT', body: { text } }));
}

export async function testVoiceDraft(scope: string): Promise<VoiceTestResult> {
  return parseVoiceTest(await request(`${scopePath(scope)}/teste`, { method: 'POST' }));
}

export async function publishVoice(scope: string, note: string): Promise<VoiceView> {
  return parseVoiceView(await request(`${scopePath(scope)}/publicar`, { method: 'POST', body: { note } }));
}

export async function listVoiceVersions(scope: string): Promise<VoiceVersion[]> {
  return parseVoiceVersions(await request(`${scopePath(scope)}/versoes`));
}

export async function restoreVoiceVersion(scope: string, version: number): Promise<VoiceView> {
  return parseVoiceView(await request(`${scopePath(scope)}/restaurar/${version}`, { method: 'POST' }));
}
