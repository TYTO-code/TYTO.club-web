import { API_URL } from './api';
import { auth } from './firebase';
import type { UserBackground } from '../utils/userBackground';

/*
 * Plano de fundo da conta. Quem valida e grava é a TYTO.club-API (`PUT /api/users/me/background`);
 * o site recebe o valor salvo pelo `onSnapshot` de `users/{uid}` que já existe em `App.tsx`.
 */
export async function saveUserBackground(background: UserBackground | null): Promise<UserBackground | null> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/users/me/background`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
    },
    body: JSON.stringify(background ?? { kind: 'theme' }),
  });

  let body: { success?: boolean; data?: { background: UserBackground | null }; message?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || !body.data) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }
  return body.data.background;
}
