import { API_URL } from './api';
import { auth } from './firebase';

/*
 * Vínculo do Discord. Quem valida o código e grava `users/{uid}.discordId` é a TYTO.club-API
 * (`POST /api/users/me/discord/pair`); o código é gerado pela Atena no Discord (/vincular). O site
 * não escreve esse campo (não está em `selfEditableUserFields`).
 */
async function call(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<void> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let parsed: { success?: boolean; message?: string };
  try {
    parsed = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !parsed.success) throw new Error(parsed.message ?? `Erro HTTP ${response.status}.`);
}

export const linkDiscord = (code: string) => call('POST', '/api/users/me/discord/pair', { code });
export const unlinkDiscord = () => call('DELETE', '/api/users/me/discord');
