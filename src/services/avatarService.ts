import { API_URL } from './api';
import { auth } from './firebase';
import { normalizeAvatarConfig, type AvatarConfig, type AvatarSlot } from '../utils/avatar';

/*
 * Avatar opcional, guardado na TYTO.club-API (`/api/avatar`). A API valida cada id contra o
 * catálogo e a patente do membro; aqui só se envia o JSON e se guarda um cache para as listas
 * (uma requisição em lote por leva de membros na tela, não uma por membro).
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface AvatarCatalogItem {
  id: string;
  minTierLevel: number;
  unlocked: boolean;
}

export interface AvatarCatalog {
  version: number;
  tierLevel: number;
  slots: Record<AvatarSlot, AvatarCatalogItem[]>;
}

interface AvatarDto {
  uid: string;
  config: unknown;
  updatedAt: string | null;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }

  const response = await fetch(`${API_URL}/api/avatar${path}`, {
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
  if (!response.ok || !body.success) {
    throw new Error(body.message || `Erro HTTP ${response.status}.`);
  }
  return body.data as T;
}

// ---- cache compartilhado (listas, navbar, perfil) ----

const cache = new Map<string, AvatarConfig | null>();
const listeners = new Set<() => void>();
let pending = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_LIMIT = 50;

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeAvatars(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCachedAvatar(uid: string): AvatarConfig | null | undefined {
  return cache.get(uid);
}

async function flush(): Promise<void> {
  flushTimer = null;
  const uids = [...pending];
  pending = new Set();
  for (let i = 0; i < uids.length; i += BATCH_LIMIT) {
    const chunk = uids.slice(i, i + BATCH_LIMIT);
    try {
      const found = await request<Record<string, AvatarDto>>(`?uids=${chunk.map(encodeURIComponent).join(',')}`);
      for (const uid of chunk) cache.set(uid, normalizeAvatarConfig(found[uid]?.config));
    } catch {
      // Sem API (ou fora do ar): todos ficam nas iniciais/foto, sem tentar de novo nesta sessão.
      for (const uid of chunk) cache.set(uid, null);
    }
  }
  notify();
}

/** Pede os avatares que faltam no cache; junta os pedidos do mesmo instante em um lote. */
export function requestAvatars(uids: string[]): void {
  let added = false;
  for (const uid of uids) {
    if (!uid || cache.has(uid) || pending.has(uid)) continue;
    pending.add(uid);
    added = true;
  }
  if (added && !flushTimer) flushTimer = setTimeout(() => void flush(), 20);
}

function remember(uid: string, config: AvatarConfig | null): void {
  cache.set(uid, config);
  notify();
}

// ---- dono do avatar ----

export const avatarService = {
  async getMine(): Promise<AvatarConfig | null> {
    const dto = await request<AvatarDto>('/me');
    const config = normalizeAvatarConfig(dto.config);
    remember(dto.uid, config);
    return config;
  },

  getCatalog(): Promise<AvatarCatalog> {
    return request<AvatarCatalog>('/catalog');
  },

  async saveMine(config: AvatarConfig): Promise<AvatarConfig | null> {
    const dto = await request<AvatarDto>('/me', { method: 'PUT', body: { config } });
    const saved = normalizeAvatarConfig(dto.config);
    remember(dto.uid, saved);
    return saved;
  },

  async removeMine(): Promise<void> {
    const dto = await request<AvatarDto>('/me', { method: 'DELETE' });
    remember(dto.uid, null);
  },
};
