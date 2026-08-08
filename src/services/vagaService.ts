import { auth } from './firebase';
import type { Vaga } from '../types/vaga';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const VAGAS_API = `${API_URL}/api/vagas`;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function authenticatedRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const token = await currentUser.getIdToken();

  const response = await fetch(`${VAGAS_API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  let body: ApiResponse<T>;

  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}

export function listVagas(): Promise<Vaga[]> {
  return authenticatedRequest<Vaga[]>('');
}
