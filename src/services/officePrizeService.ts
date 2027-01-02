import { API_URL } from './api';
import { auth } from './firebase';
import { parseMyPrize, parseRuns, type MyOfficePrize, type OfficePrizeRun } from '../utils/officePrize';

/* Prêmio mensal de cargo na TYTO.club-API: só leitura, quem calcula e paga é a API. */
async function get(path: string): Promise<unknown> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Você precisa estar autenticado.');
  const response = await fetch(`${API_URL}${path}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${await user.getIdToken()}` } });
  const body = (await response.json().catch(() => null)) as { success?: boolean; data?: unknown; message?: string } | null;
  if (!response.ok || !body?.success) throw new Error(body?.message ?? `Erro HTTP ${response.status}.`);
  return body.data;
}

export const getMyOfficePrize = async (): Promise<MyOfficePrize> => parseMyPrize(await get('/api/office-prizes/me'));

export const listOfficePrizes = async (countryCode: string): Promise<OfficePrizeRun[]> =>
  parseRuns(await get(`/api/office-prizes?countryCode=${encodeURIComponent(countryCode)}`));
