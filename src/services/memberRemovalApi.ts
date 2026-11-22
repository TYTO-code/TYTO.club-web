import { API_URL } from './api';
import { auth } from './firebase';
import { readEnvelope, type PurgeablePlan, type PurgeResult } from '../utils/memberRemoval';

async function call<T>(requestId: string, method: 'GET' | 'POST'): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/member-removals/${encodeURIComponent(requestId)}/purge`, {
    method,
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  return readEnvelope<T>(response.status, response.ok, parsed);
}

/** Simulação: o que a API apagaria para cumprir a remoção aprovada. */
export function previewMemberRemovalPurge(requestId: string): Promise<PurgeablePlan> {
  return call<PurgeablePlan>(requestId, 'GET');
}

/** Cumpre a remoção aprovada pelo Conselho: apaga login, perfil e dados pessoais (a auditoria fica). */
export function executeMemberRemovalPurge(requestId: string): Promise<PurgeResult> {
  return call<PurgeResult>(requestId, 'POST');
}
