/*
 * Avatar no estilo anime: as mesmas escolhas do avatar (`utils/avatar.ts`, guardadas pela API),
 * desenhadas com camadas pintadas (WebP transparente em `public/avatar/anime/v1/`) em vez do SVG.
 * As camadas saem de `scripts/avatar-anime/recortar.py`, que também escreve o manifesto
 * (`src/data/avatarAnimeManifest.json`). Enquanto o manifesto não estiver `enabled`, o site
 * continua com o SVG — trocar de estilo não muda nada na API nem no que o membro salvou.
 *
 * Peças em cinza (`tinted`) recebem a cor escolhida pelo membro no navegador (filtro de
 * multiplicação), então uma imagem serve para todas as cores.
 */
import manifestJson from '../data/avatarAnimeManifest.json';
import type { AvatarConfig, AvatarFraming } from './avatar';

export interface AnimeManifestLayer {
  slot: string;
  id: string;
  file: string;
  tinted: boolean;
  bbox?: number[] | null;
}

export interface AnimeManifest {
  enabled: boolean;
  frame: number[];
  layers: AnimeManifestLayer[];
}

export const ANIME_MANIFEST = manifestJson as AnimeManifest;
export const ANIME_ASSET_BASE = '/avatar/anime/v1';

/** Mesmo quadro do guia de pose (512 × 1024); o busto pega cabeça e ombros. */
export const ANIME_VIEWBOX: Record<AvatarFraming, string> = { full: '0 0 512 1024', bust: '128 40 256 256' };

export type AvatarTintVar = '--avatar-hair' | '--avatar-top' | '--avatar-bottom';

export interface AnimeLayer {
  key: string;
  href: string;
  tint?: AvatarTintVar;
}

/** De baixo para cima: o corpo, a roupa de baixo, os pés, a de cima, a capa, a barba, o cabelo e o acessório. */
const ORDER = ['bottom', 'shoes', 'top', 'cape', 'facial_hair', 'hair_style', 'accessory'] as const;
const BUST_HIDDEN = new Set<string>(['bottom', 'shoes']);

const TINT_OF: Record<string, AvatarTintVar> = {
  hair_style: '--avatar-hair',
  facial_hair: '--avatar-hair',
  top: '--avatar-top',
  cape: '--avatar-top',
  accessory: '--avatar-top',
  bottom: '--avatar-bottom',
};

export function isAnimeAvatarEnabled(manifest: AnimeManifest = ANIME_MANIFEST): boolean {
  return manifest.enabled && manifest.layers.some((layer) => layer.slot === 'body');
}

/** Ids que têm pintura, por encaixe (o editor usa para não oferecer peça sem desenho). */
export function animeDrawings(manifest: AnimeManifest = ANIME_MANIFEST): Record<string, Set<string>> {
  const result: Record<string, Set<string>> = {};
  for (const layer of manifest.layers) (result[layer.slot] ??= new Set()).add(layer.id);
  return result;
}

/**
 * Camadas a empilhar para uma configuração. O corpo é a variação do tom de pele, se houver, ou a
 * base; cada encaixe só entra se o id tiver pintura no manifesto (id desconhecido some). Nunca
 * monta caminho com texto livre: o caminho sempre vem do manifesto.
 */
export function animeLayers(
  config: AvatarConfig,
  framing: AvatarFraming = 'full',
  manifest: AnimeManifest = ANIME_MANIFEST,
): AnimeLayer[] {
  const find = (slot: string, id: string | undefined) =>
    id ? manifest.layers.find((layer) => layer.slot === slot && layer.id === id) : undefined;
  const href = (layer: AnimeManifestLayer) => `${ANIME_ASSET_BASE}/${layer.file}`;

  const skinId = config.skin_tone.replace(/^skin_/, '');
  const body = find('skin_tone', skinId) ?? find('body', 'base');
  const layers: AnimeLayer[] = body ? [{ key: 'body', href: href(body) }] : [];

  const values = config as unknown as Record<string, string | undefined>;
  for (const slot of ORDER) {
    if (framing === 'bust' && BUST_HIDDEN.has(slot)) continue;
    const layer = find(slot, values[slot]);
    if (!layer) continue;
    layers.push({ key: slot, href: href(layer), tint: layer.tinted ? TINT_OF[slot] : undefined });
  }
  return layers;
}
