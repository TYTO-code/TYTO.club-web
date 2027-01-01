import { API_URL } from '../../services/api';
import { auth } from '../../services/firebase';

/* Cliente da TYTO.club-API para o pet (`/api/pets`): metadados em JSON, folha como imagem (Bearer → blob). */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface PetMeta {
  cols: number;
  rows: number;
  frames: number;
  fps: number;
  width: number;
  height: number;
  mime: string;
  sha256: string;
  status: 'approved' | 'pending';
  updatedAt: string | null;
}
export interface PetDto {
  uid: string;
  pet: PetMeta | null;
}

async function token(): Promise<string> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');
  return currentUser.getIdToken();
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`${API_URL}/api/pets${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await token()}`,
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
  if (!response.ok || !body.success) throw new Error(body.message || `Erro HTTP ${response.status}.`);
  return body.data as T;
}

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const petService = {
  getMine: () => request<PetDto>('/me'),
  getOf: (uid: string) => request<PetDto>(`/${encodeURIComponent(uid)}`),
  remove: () => request<PetDto>('/me', { method: 'DELETE' }),
  async save(sheet: Blob, grid: { cols: number; rows: number; frames: number }, fps: number): Promise<PetDto> {
    return request<PetDto>('/me', { method: 'PUT', body: { imageBase64: await blobToBase64(sheet), ...grid, fps } });
  },
  /** Baixa a folha com o Bearer e devolve uma URL de objeto (quem chama deve revogar). */
  async sheetUrl(uid: string): Promise<string> {
    const response = await fetch(`${API_URL}/api/pets/${encodeURIComponent(uid)}/sheet`, {
      headers: { Authorization: `Bearer ${await token()}` },
    });
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}.`);
    return URL.createObjectURL(await response.blob());
  },
};
