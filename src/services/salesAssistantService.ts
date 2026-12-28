import { API_URL } from './api';
import { auth } from './firebase';
import { parseAssistantView, type AssistantView } from '../utils/salesAssistant';

/* Botão do Rex para o assistente de vendas (`/api/vendas/assistente`). Quem pode ligar é decidido e relido pela API. */

async function request(init: { method?: string; body?: unknown } = {}): Promise<unknown> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');
  const response = await fetch(`${API_URL}/api/vendas/assistente`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  let body: { success?: boolean; data?: unknown; message?: string };
  try {
    body = (await response.json()) as typeof body;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || body.data === undefined) throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  return body.data;
}

export async function getSalesAssistant(): Promise<AssistantView> {
  return parseAssistantView(await request());
}

export async function setSalesAssistant(enabled: boolean): Promise<AssistantView> {
  return parseAssistantView(await request({ method: 'PUT', body: { enabled } }));
}
