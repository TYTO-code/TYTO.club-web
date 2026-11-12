import { API_URL } from './api';
import { auth } from './firebase';
import type { ProjectProduct } from '../utils/projectProducts';

/*
 * Produtos de cada projeto, na TYTO.club-API (`/api/projects/:projectId/products`): ela confere se quem
 * chama é membro (para ver) ou líder/admin (para cadastrar), valida os campos e guarda no Firestore.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(projectId: string, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const response = await fetch(`${API_URL}/api/projects/${encodeURIComponent(projectId)}/products${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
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

export type ProjectProductInput = Omit<ProjectProduct, 'id' | 'projectId' | 'createdByName' | 'updatedByName'>;

export function listProjectProducts(projectId: string): Promise<ProjectProduct[]> {
  return request<ProjectProduct[]>(projectId, '');
}

export function createProjectProduct(projectId: string, input: ProjectProductInput): Promise<ProjectProduct> {
  return request<ProjectProduct>(projectId, '', { method: 'POST', body: input });
}

export function updateProjectProduct(projectId: string, productId: string, input: Partial<ProjectProductInput>): Promise<ProjectProduct> {
  return request<ProjectProduct>(projectId, `/${encodeURIComponent(productId)}`, { method: 'PATCH', body: input });
}

export function deleteProjectProduct(projectId: string, productId: string): Promise<{ id: string }> {
  return request<{ id: string }>(projectId, `/${encodeURIComponent(productId)}`, { method: 'DELETE' });
}
