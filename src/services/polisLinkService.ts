import { API_URL } from './api';
import { auth } from './firebase';
import type { PolisLinkData } from '../utils/mapFx';

interface LinksResponse {
  success: boolean;
  data?: { links?: PolisLinkData[] };
  message?: string;
}

/**
 * Pares de Pólis cujos membros estão num mesmo Projeto (`GET /api/polis/project-links`). A API devolve só ids
 * de Pólis e contagens; nunca nome de projeto nem de membro.
 */
export async function fetchPolisLinks(): Promise<PolisLinkData[]> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return [];
  const response = await fetch(`${API_URL}/api/polis/project-links`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
  });
  const body = (await response.json()) as LinksResponse;
  if (!response.ok || !body.success) throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  return (body.data?.links ?? []).filter(
    (l) => typeof l.a === 'string' && typeof l.b === 'string' && Number.isFinite(l.projects) && Number.isFinite(l.members),
  );
}
