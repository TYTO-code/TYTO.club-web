import { API_URL } from './api';
import { auth } from './firebase';
import { parseOutlook, type CommunityOutlook } from '../utils/communityOutlook';

/** `GET /api/community-outlook`: projeção da comunidade em faixa (Conselheiro, Rex ou admin; a API decide). */
export async function fetchCommunityOutlook(weeks = 4): Promise<CommunityOutlook> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/community-outlook?semanas=${encodeURIComponent(String(weeks))}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  let parsed: { success?: boolean; data?: unknown; message?: string };
  try {
    parsed = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  const data = response.ok && parsed.success ? parseOutlook(parsed.data) : null;
  if (!data) throw new Error(parsed.message ?? `Erro HTTP ${response.status}.`);
  return data;
}
