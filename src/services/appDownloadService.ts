import { API_URL } from './api';
import { auth } from './firebase';
import { isSafeDownloadUrl, parseAppRelease, type AppRelease } from '../utils/appDownload';

/*
 * Download do app Android pelo site. Tudo passa pela TYTO.club-API com o ID token do membro:
 * sem login não há versão nem link (o repositório do app é privado e o token fica no servidor).
 */

async function get(path: string): Promise<unknown> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');
  const response = await fetch(`${API_URL}/api/app${path}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  let body: { success?: boolean; data?: unknown; message?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || body.success === false) throw new Error(body.message || 'Download indisponível no momento.');
  return body.data;
}

export async function getLatestAppRelease(): Promise<AppRelease | null> {
  return parseAppRelease(await get('/update'));
}

/** Link assinado do APK (vale poucos minutos): peça na hora do clique. */
export async function getApkDownloadUrl(): Promise<string> {
  const data = (await get('/update/apk-link')) as { url?: unknown } | null;
  if (!isSafeDownloadUrl(data?.url)) throw new Error('Download indisponível no momento.');
  return data.url;
}
