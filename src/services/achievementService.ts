import { API_URL } from './api';
import { auth } from './firebase';

/*
 * Conquistas. Quem decide e grava é a TYTO.club-API (`POST /api/achievements/sync`): o site só pede a
 * avaliação e lê `users/{uid}.unlockedAchievements` pelo `onSnapshot` que já existe em `App.tsx`.
 * Nada do que o navegador enviar muda o resultado (a API relê tudo pelo ID token).
 */
export interface AchievementSyncResult {
  unlocked: Array<{ id: string; unlockedAt: string }>;
  newlyUnlocked: string[];
}

export async function syncAchievements(): Promise<AchievementSyncResult | null> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  const response = await fetch(`${API_URL}/api/achievements/sync`, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  if (!response.ok) return null;
  try {
    const body = (await response.json()) as { success?: boolean; data?: AchievementSyncResult };
    return body.success && body.data ? body.data : null;
  } catch {
    return null;
  }
}
