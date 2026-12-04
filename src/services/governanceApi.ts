import { API_URL } from './api';
import { auth } from './firebase';

/*
 * Abrir, votar e apurar votações de governança (caso do Dominatium, contestação econômica, encerramento
 * de Projeto) passa pela TYTO.club-API: ela relê cargo e país em `users/{uid}`, recalcula roster e pesos
 * e grava o documento. O navegador só pede e mostra — `firestore.rules` não aceita mais escrita do cliente.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export async function governancePost<T>(path: string, body?: unknown): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });

  let parsed: ApiResponse<T>;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !parsed.success || parsed.data === undefined) {
    throw new Error(parsed.message ?? `Erro HTTP ${response.status}.`);
  }
  return parsed.data;
}
