import { API_URL } from './api';
import { auth } from './firebase';
import type { LeaderProject, MyGemeo } from '../types/gemeo';
import { parseLeaderProjects, parseMyGemeo } from '../utils/gemeo';

/*
 * "Meu gêmeo" (`/meu-gemeo`): lê `GET /api/gemeos/meu` da TYTO.club-API. A API usa só o ID token
 * para saber de quem é o gêmeo; o site nunca manda um uid. Retorna `null` quando o recurso ainda
 * não está ligado no servidor (a rota nem existe: 404).
 */

export async function getMyGemeo(): Promise<MyGemeo | null> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/gemeos/meu`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  if (response.status === 404) return null;

  let body: { success?: boolean; data?: unknown; message?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success) throw new Error(body.message ?? `Erro HTTP ${response.status}.`);

  const parsed = parseMyGemeo(body.data);
  if (!parsed) throw new Error('Resposta inesperada da API.');
  return parsed;
}

/** Projetos que o logado lidera, com atrasadas, prazos e previsão da equipe (sem linha por pessoa). */
export async function getLeaderProjects(): Promise<LeaderProject[]> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) return [];
  const response = await fetch(`${API_URL}/api/gemeos/lider`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  if (!response.ok) return [];
  const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
  return parseLeaderProjects(body?.data);
}
