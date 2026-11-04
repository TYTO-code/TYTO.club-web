import { describe, expect, it } from 'vitest';
import {
  AVATAR_LAYER_FILES,
  AVATAR_LAYER_ORDER,
  AVATAR_SLOTS,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  SKIN_TONES,
  avatarColorVars,
  avatarInitials,
  avatarLayerUrl,
  avatarLayers,
  normalizeAvatarConfig,
} from './avatar';

// Vite lista os arquivos de public/ sem precisar de `node:fs` (o tsconfig do app não tem tipos do Node).
const PUBLIC_FILES = new Set(
  Object.keys(import.meta.glob('/public/avatar/**/*.svg')).map((path) => path.replace(/^\/public/, '')),
);

describe('avatar', () => {
  it('todo desenho listado existe em public/', () => {
    for (const slot of AVATAR_LAYER_ORDER) {
      for (const id of AVATAR_LAYER_FILES[slot]) {
        const path = avatarLayerUrl(slot, id)!.replace('#layer', '');
        expect(PUBLIC_FILES.has(path), path).toBe(true);
      }
    }
  });

  it('o padrão tem desenho e cor para toda camada', () => {
    expect(SKIN_TONES[DEFAULT_AVATAR_CONFIG.skin_tone]).toBeDefined();
    expect(HAIR_COLORS[DEFAULT_AVATAR_CONFIG.hair_color]).toBeDefined();
    expect(avatarLayerUrl('base_body', DEFAULT_AVATAR_CONFIG.base_body)).not.toBeNull();
  });

  it('empilha na ordem e pula camada vazia ou desconhecida', () => {
    const layers = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, accessory: 'none', badge: 'owl', outfit: 'inexistente' });
    expect(layers.map((layer) => layer.slot)).toEqual(['base_body', 'hair_style', 'badge']);
  });

  it('corpo desconhecido cai no padrão (o rosto nunca some)', () => {
    expect(avatarLayers({ ...DEFAULT_AVATAR_CONFIG, base_body: 'x' })[0].url).toContain('body_01');
  });

  it('não monta URL com id fora da lista (nada de caminho arbitrário)', () => {
    expect(avatarLayerUrl('outfit', '../../index.html')).toBeNull();
    expect(avatarLayerUrl('outfit', 'https://evil.example.com/a')).toBeNull();
  });

  it('cores vêm da paleta, com padrão para id desconhecido', () => {
    expect(avatarColorVars({ ...DEFAULT_AVATAR_CONFIG, hair_color: 'violet' })['--avatar-hair']).toBe(HAIR_COLORS.violet);
    expect(avatarColorVars({ ...DEFAULT_AVATAR_CONFIG, skin_tone: '#000' })['--avatar-skin']).toBe(SKIN_TONES.skin_03);
  });

  it('normaliza o JSON da API', () => {
    expect(normalizeAvatarConfig(null)).toBeNull();
    expect(normalizeAvatarConfig('x')).toBeNull();
    const config = normalizeAvatarConfig({ outfit: 'hoodie', hair_style: 3 });
    expect(config?.outfit).toBe('hoodie');
    expect(config?.hair_style).toBe(DEFAULT_AVATAR_CONFIG.hair_style);
    expect(Object.keys(config!)).toEqual([...AVATAR_SLOTS]);
  });

  it('iniciais', () => {
    expect(avatarInitials('Ana Maria Souza')).toBe('AS');
    expect(avatarInitials('tyto')).toBe('TY');
    expect(avatarInitials('')).toBe('TY');
    expect(avatarInitials(undefined)).toBe('TY');
  });
});
