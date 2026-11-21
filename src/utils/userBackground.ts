import { BACKGROUND_GALLERY, BACKGROUND_GALLERY_IDS, type BackgroundGalleryId } from '../data/backgrounds';
import { getSeasonBackground, getCurrentSeason } from './season';

/*
 * Plano de fundo escolhido pelo membro. A API (`domain/userBackground.ts`) é quem valida e grava em
 * `users/{uid}.background`; aqui só a leitura do campo (que pode vir malformado de um documento
 * antigo) e a conversão no CSS aplicado em `body`/`.bg-neon-abyss` (ver `src/styles/base.scss`).
 */

export const BACKGROUND_DIM = { min: 0, max: 90, default: 60 } as const;

export type UserBackground =
  | { kind: 'gallery'; id: BackgroundGalleryId; dim: number }
  | { kind: 'color'; color: string; dim: number }
  /** Imagem enviada pelo membro, guardada só no aparelho (`deviceBackgroundStore.ts`). */
  | { kind: 'device'; dim: number };

/** Limites da imagem enviada do aparelho (ela é reduzida e regravada antes de guardar). */
export const DEVICE_IMAGE_LIMITS = {
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  maxInputBytes: 15 * 1024 * 1024,
  maxSide: 1920,
  maxStoredBytes: 3 * 1024 * 1024,
} as const;

/** Tamanho que cabe em `maxSide` mantendo a proporção (nunca amplia). */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const HEX_COLOR = /^#[0-9a-f]{6}$/;

function clampDim(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return BACKGROUND_DIM.default;
  return Math.min(BACKGROUND_DIM.max, Math.max(BACKGROUND_DIM.min, Math.round(value)));
}

/** Lê `users/{uid}.background`. Qualquer coisa fora do formato vira `null` (fundo do tema). */
export function parseUserBackground(raw: unknown): UserBackground | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const dim = clampDim(value.dim);
  if (value.kind === 'gallery' && (BACKGROUND_GALLERY_IDS as readonly unknown[]).includes(value.id)) {
    return { kind: 'gallery', id: value.id as BackgroundGalleryId, dim };
  }
  if (value.kind === 'color' && typeof value.color === 'string' && HEX_COLOR.test(value.color)) {
    return { kind: 'color', color: value.color, dim };
  }
  if (value.kind === 'device') return { kind: 'device', dim };
  return null;
}

export function galleryImage(id: BackgroundGalleryId, date: Date = new Date()): string {
  if (id === 'estacao') return getSeasonBackground(date);
  return BACKGROUND_GALLERY.find((item) => item.id === id)?.image ?? getSeasonBackground(date);
}

export function galleryThumb(id: BackgroundGalleryId, date: Date = new Date()): string {
  const key = id === 'estacao' ? getCurrentSeason(date) : id;
  return BACKGROUND_GALLERY.find((item) => item.id === key)?.thumb ?? galleryImage(id, date);
}

export interface BackgroundCss {
  color: string;
  image: string;
}

/**
 * Valores das variáveis `--user-bg-color`/`--user-bg-image`. A imagem é sempre um caminho da galeria
 * ou um `blob:` criado neste aparelho (nunca texto vindo do banco) e o véu escuro por cima garante a
 * leitura do texto claro. `device` sem imagem neste aparelho → `null` (fundo do tema).
 */
export function backgroundCss(
  background: UserBackground,
  date: Date = new Date(),
  deviceImageUrl: string | null = null
): BackgroundCss | null {
  const veil = (background.dim / 100).toFixed(2);
  const gradient = `linear-gradient(rgb(0 0 0 / ${veil}), rgb(0 0 0 / ${veil}))`;
  if (background.kind === 'color') {
    return { color: background.color, image: gradient };
  }
  if (background.kind === 'device') {
    if (!deviceImageUrl || !deviceImageUrl.startsWith('blob:')) return null;
    return { color: '#000000', image: `${gradient}, url('${deviceImageUrl}')` };
  }
  return { color: '#000000', image: `${gradient}, url('${galleryImage(background.id, date)}')` };
}

export function sameBackground(a: UserBackground | null, b: UserBackground | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
