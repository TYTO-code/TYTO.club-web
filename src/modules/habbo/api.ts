import { API_URL } from '../../services/api';
import { auth } from '../../services/firebase';
import type { HabboFigureType } from './figure';

/*
 * Cliente da TYTO.club-API para o avatar estilo Habbo (`/api/habbo/avatar`). A API valida a figura
 * contra o catálogo e a patente do membro; aqui só se envia a string e se guarda um cache para listas
 * (um pedido em lote por leva de membros, não um por membro).
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface HabboCatalogColor {
  id: number;
  hex: string;
  locked: boolean;
}
export interface HabboCatalogPart {
  id: number;
  key: string;
  locked: boolean;
}
export interface HabboCatalog {
  version: number;
  tierLevel: number;
  defaultFigure: string;
  palettes: Record<string, HabboCatalogColor[]>;
  setTypes: Record<HabboFigureType, { palette: string; required: boolean; parts: HabboCatalogPart[] }>;
}

interface HabboAvatarDto {
  uid: string;
  figure: string | null;
  updatedAt: string | null;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/habbo/avatar${path}`, {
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
  if (!response.ok || !body.success) throw new Error(body.message || `Erro HTTP ${response.status}.`);
  return body.data as T;
}

// ---- cache compartilhado ----

const figures = new Map<string, string | null>();
const listeners = new Set<() => void>();
let pending = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_LIMIT = 50;

const notify = () => listeners.forEach((listener) => listener());

export function subscribeHabboFigures(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getCachedHabboFigure = (uid: string): string | null | undefined => figures.get(uid);

async function flush(): Promise<void> {
  flushTimer = null;
  const uids = [...pending];
  pending = new Set();
  for (let i = 0; i < uids.length; i += BATCH_LIMIT) {
    const chunk = uids.slice(i, i + BATCH_LIMIT);
    try {
      const found = await request<Record<string, HabboAvatarDto>>(`?uids=${chunk.map(encodeURIComponent).join(',')}`);
      for (const uid of chunk) figures.set(uid, found[uid]?.figure ?? null);
    } catch {
      for (const uid of chunk) figures.set(uid, null);
    }
  }
  notify();
}

/** Pede as figuras que faltam no cache; junta os pedidos do mesmo instante em um lote. */
export function requestHabboFigures(uids: string[]): void {
  let added = false;
  for (const uid of uids) {
    if (!uid || figures.has(uid) || pending.has(uid)) continue;
    pending.add(uid);
    added = true;
  }
  if (added && !flushTimer) flushTimer = setTimeout(() => void flush(), 20);
}

function remember(uid: string, figure: string | null): void {
  figures.set(uid, figure);
  notify();
}

let catalogPromise: Promise<HabboCatalog> | null = null;

export const habboAvatarService = {
  async getMine(): Promise<string | null> {
    const dto = await request<HabboAvatarDto>('/me');
    remember(dto.uid, dto.figure);
    return dto.figure;
  },

  /** Catálogo (peças, paletas, cadeados por patente): um pedido por sessão. */
  getCatalog(): Promise<HabboCatalog> {
    if (!catalogPromise) {
      catalogPromise = request<HabboCatalog>('/catalog').catch((error: unknown) => {
        catalogPromise = null;
        throw error;
      });
    }
    return catalogPromise;
  },

  async saveMine(figure: string): Promise<string | null> {
    const dto = await request<HabboAvatarDto>('/me', { method: 'PUT', body: { figure } });
    remember(dto.uid, dto.figure);
    return dto.figure;
  },

  async removeMine(): Promise<void> {
    const dto = await request<HabboAvatarDto>('/me', { method: 'DELETE' });
    remember(dto.uid, null);
  },
};
