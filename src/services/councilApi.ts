import { API_URL } from './api';
import { auth } from './firebase';

/*
 * Impeachment e exclusão de Conselheiro (Carta Art. IV): abrir, votar e apurar vivem na
 * TYTO.club-API (`/api/conselho`), que monta o roster, relê cargos e aplica a remoção. O navegador
 * só pede e mostra; as regras do Firestore não aceitam mais escrita direta nessas votações.
 */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export async function councilRequest<T>(path: string, body?: unknown): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/conselho${path}`, {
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
