import { API_URL } from './api';
import { auth } from './firebase';
import { normalizeMascotConfig, type MascotConfig, type MascotSlot } from '../utils/mascot';

/*
 * Mascote 3D opcional, guardado na TYTO.club-API (`/api/mascot`). A API valida cada id contra o
 * catálogo e a patente do membro; aqui só se envia o JSON e se guarda um cache para as listas
 * (uma requisição em lote por leva de membros na tela, não uma por membro).
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface MascotCatalogItem {
  id: string;
  minTierLevel: number;
  unlocked: boolean;
  twoHanded: boolean;
}

export interface MascotCatalog {
  version: number;
  tierLevel: number;
  slots: Record<MascotSlot, MascotCatalogItem[]>;
}

interface MascotDto {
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

  const response = await fetch(`${API_URL}/api/mascot${path}`, {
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

const cache = new Map<string, MascotConfig | null>();
const listeners = new Set<() => void>();
let pending = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_LIMIT = 50;

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeMascots(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCachedMascot(uid: string): MascotConfig | null | undefined {
  return cache.get(uid);
}

async function flush(): Promise<void> {
  flushTimer = null;
  const uids = [...pending];
  pending = new Set();
  for (let i = 0; i < uids.length; i += BATCH_LIMIT) {
    const chunk = uids.slice(i, i + BATCH_LIMIT);
    try {
      const found = await request<Record<string, MascotDto>>(`?uids=${chunk.map(encodeURIComponent).join(',')}`);
      for (const uid of chunk) cache.set(uid, normalizeMascotConfig(found[uid]?.config));
    } catch {
      // Sem API (ou fora do ar): todos ficam nas iniciais/foto, sem tentar de novo nesta sessão.
      for (const uid of chunk) cache.set(uid, null);
    }
  }
  notify();
}

/** Pede os mascotes que faltam no cache; junta os pedidos do mesmo instante em um lote. */
export function requestMascots(uids: string[]): void {
  let added = false;
  for (const uid of uids) {
    if (!uid || cache.has(uid) || pending.has(uid)) continue;
    pending.add(uid);
    added = true;
  }
  if (added && !flushTimer) flushTimer = setTimeout(() => void flush(), 20);
}

function remember(uid: string, config: MascotConfig | null): void {
  cache.set(uid, config);
  notify();
}

// ---- dono do mascote ----

export const mascotService = {
  async getMine(): Promise<MascotConfig | null> {
    const dto = await request<MascotDto>('/me');
    const config = normalizeMascotConfig(dto.config);
    remember(dto.uid, config);
    return config;
  },

  getCatalog(): Promise<MascotCatalog> {
    return request<MascotCatalog>('/catalog');
  },

  async saveMine(config: MascotConfig): Promise<MascotConfig | null> {
    const dto = await request<MascotDto>('/me', { method: 'PUT', body: { config } });
    const saved = normalizeMascotConfig(dto.config);
    remember(dto.uid, saved);
    return saved;
  },

  async removeMine(): Promise<void> {
    const dto = await request<MascotDto>('/me', { method: 'DELETE' });
    remember(dto.uid, null);
  },
};
