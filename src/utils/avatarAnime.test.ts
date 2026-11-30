import { describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR_CONFIG } from './avatar';
import { ANIME_MANIFEST, animeDrawings, animeLayers, isAnimeAvatarEnabled, type AnimeManifest } from './avatarAnime';

const manifest: AnimeManifest = {
  enabled: true,
  frame: [512, 1024],
  layers: [
    { slot: 'body', id: 'base', file: 'body/base.webp', tinted: false },
    { slot: 'skin_tone', id: '05', file: 'skin_tone/05.webp', tinted: false },
    { slot: 'hair_style', id: 'curly', file: 'hair_style/curly.webp', tinted: true },
    { slot: 'top', id: 'hoodie', file: 'top/hoodie.webp', tinted: true },
    { slot: 'bottom', id: 'jeans', file: 'bottom/jeans.webp', tinted: true },
    { slot: 'shoes', id: 'sneakers', file: 'shoes/sneakers.webp', tinted: false },
    { slot: 'accessory', id: 'laurel', file: 'accessory/laurel.webp', tinted: false },
  ],
};

describe('avatar anime', () => {
  it('fica desligado até o manifesto ser ativado com um corpo', () => {
    expect(isAnimeAvatarEnabled({ ...manifest, enabled: false })).toBe(false);
    expect(isAnimeAvatarEnabled({ ...manifest, layers: manifest.layers.slice(2) })).toBe(false);
    expect(isAnimeAvatarEnabled(manifest)).toBe(true);
  });

  it('o manifesto versionado é válido e, sem pinturas, o site segue no SVG', () => {
    expect(Array.isArray(ANIME_MANIFEST.layers)).toBe(true);
    for (const layer of ANIME_MANIFEST.layers) expect(layer.file).toMatch(/^[a-z_]+\/[a-z0-9_]+\.webp$/);
    if (ANIME_MANIFEST.layers.length === 0) expect(isAnimeAvatarEnabled()).toBe(false);
  });

  it('empilha corpo, roupa, cabelo e acessório na ordem, com a cor certa', () => {
    const config = { ...DEFAULT_AVATAR_CONFIG, hair_style: 'curly', top: 'hoodie', accessory: 'laurel' };
    const layers = animeLayers(config, 'full', manifest);
    expect(layers.map((layer) => layer.key)).toEqual(['body', 'bottom', 'shoes', 'top', 'hair_style', 'accessory']);
    expect(layers.find((layer) => layer.key === 'hair_style')?.tint).toBe('--avatar-hair');
    expect(layers.find((layer) => layer.key === 'top')?.tint).toBe('--avatar-top');
    expect(layers.find((layer) => layer.key === 'bottom')?.tint).toBe('--avatar-bottom');
    expect(layers.find((layer) => layer.key === 'accessory')?.tint).toBeUndefined();
    expect(layers[0].href).toBe('/avatar/anime/v1/body/base.webp');
  });

  it('usa a variação de pele quando existe', () => {
    const layers = animeLayers({ ...DEFAULT_AVATAR_CONFIG, skin_tone: 'skin_05' }, 'full', manifest);
    expect(layers[0].href).toBe('/avatar/anime/v1/skin_tone/05.webp');
  });

  it('busto esconde pernas e pés; id sem pintura some; nada de caminho livre', () => {
    const bust = animeLayers({ ...DEFAULT_AVATAR_CONFIG, top: 'hoodie' }, 'bust', manifest).map((layer) => layer.key);
    expect(bust).not.toContain('bottom');
    expect(bust).not.toContain('shoes');
    const evil = animeLayers({ ...DEFAULT_AVATAR_CONFIG, top: '../../etc', hair_style: 'https://x.example/a' }, 'full', manifest);
    expect(evil.every((layer) => layer.href.startsWith('/avatar/anime/v1/'))).toBe(true);
    expect(evil.map((layer) => layer.key)).not.toContain('top');
  });

  it('lista as peças com pintura por encaixe', () => {
    expect([...animeDrawings(manifest).hair_style]).toEqual(['curly']);
  });
});
