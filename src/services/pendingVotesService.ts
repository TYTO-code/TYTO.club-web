import { API_URL } from './api';
import { auth } from './firebase';
import type { PendingVotes } from '../types/pendingVotes';

/** `GET /api/pending-votes`: pendências de voto do Conselheiro/Rex autenticado (a API decide o que entra). */
export async function fetchPendingVotes(): Promise<PendingVotes> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/pending-votes`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  let parsed: { success?: boolean; data?: PendingVotes; message?: string };
  try {
    parsed = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !parsed.success || !parsed.data) {
    throw new Error(parsed.message ?? `Erro HTTP ${response.status}.`);
  }
  return parsed.data;
}
