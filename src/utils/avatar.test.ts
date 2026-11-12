import { describe, expect, it } from 'vitest';
import {
  AVATAR_DRAWINGS,
  AVATAR_SLOTS,
  BODY_TYPES,
  CLOTHING_COLORS,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  SKIN_TONES,
  avatarColorVars,
  avatarInitials,
  avatarLayers,
  normalizeAvatarConfig,
} from './avatar';

// Vite lista os arquivos de public/ sem `node:fs` (o tsconfig do app não tem tipos do Node).
const PUBLIC_FILES = new Set(
  Object.keys(import.meta.glob('/public/avatar/**/*.svg')).map((path) => path.replace(/^\/public/, '')),
);
const fileOf = (href: string) => href.split('#')[0];

describe('avatar de corpo inteiro', () => {
  it('toda combinação de desenho e tipo de corpo tem arquivo em public/', () => {
    for (const body_type of BODY_TYPES) {
      for (const [slot, ids] of Object.entries(AVATAR_DRAWINGS)) {
        for (const id of ids) {
          const layers = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, body_type, [slot]: id });
          for (const layer of layers) expect(PUBLIC_FILES.has(fileOf(layer.href)), `${slot}/${id} ${body_type}: ${layer.href}`).toBe(true);
        }
      }
    }
  });

  it('o padrão tem desenho e cor em todo encaixe', () => {
    expect(SKIN_TONES[DEFAULT_AVATAR_CONFIG.skin_tone]).toBeDefined();
    expect(HAIR_COLORS[DEFAULT_AVATAR_CONFIG.hair_color]).toBeDefined();
    expect(CLOTHING_COLORS[DEFAULT_AVATAR_CONFIG.top_color]).toBeDefined();
    expect(CLOTHING_COLORS[DEFAULT_AVATAR_CONFIG.bottom_color]).toBeDefined();
    expect(avatarLayers(DEFAULT_AVATAR_CONFIG).map((layer) => layer.key)).toEqual([
      'hair_back', 'body', 'bottom', 'shoes', 'top', 'hair_front',
    ]);
  });

  it('empilha na ordem certa e pula encaixe vazio ou desconhecido', () => {
    const layers = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, facial_hair: 'beard', accessory: 'glasses', badge: 'owl', top: 'inexistente' });
    expect(layers.map((layer) => layer.key)).toEqual([
      'hair_back', 'body', 'bottom', 'shoes', 'facial_hair', 'hair_front', 'accessory', 'badge',
    ]);
  });

  it('roupa e sapato seguem o tipo de corpo; corpo desconhecido cai no padrão', () => {
    const broad = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, body_type: 'body_03' });
    expect(broad.find((layer) => layer.key === 'top')?.href).toContain('tshirt_body_03');
    const unknown = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, body_type: 'x' });
    expect(unknown.find((layer) => layer.key === 'body')?.href).toContain('body_02');
  });

  it('busto não carrega calça nem sapato', () => {
    const keys = avatarLayers(DEFAULT_AVATAR_CONFIG, 'bust').map((layer) => layer.key);
    expect(keys).not.toContain('bottom');
    expect(keys).not.toContain('shoes');
  });

  it('não monta caminho com id fora da lista', () => {
    const hrefs = avatarLayers({ ...DEFAULT_AVATAR_CONFIG, top: '../../index', accessory: 'https://evil.example.com/a' }).map((l) => l.href);
    expect(hrefs.some((href) => href.includes('..') || href.includes('evil'))).toBe(false);
  });

  it('cores vêm das paletas, com padrão para id desconhecido', () => {
    const vars = avatarColorVars({ ...DEFAULT_AVATAR_CONFIG, hair_color: 'violet', top_color: '#000', bottom_color: 'beige' });
    expect(vars['--avatar-hair']).toBe(HAIR_COLORS.violet);
    expect(vars['--avatar-top']).toBe(CLOTHING_COLORS.navy);
    expect(vars['--avatar-bottom']).toBe(CLOTHING_COLORS.beige);
  });

  it('normaliza o JSON da API', () => {
    expect(normalizeAvatarConfig(null)).toBeNull();
    expect(normalizeAvatarConfig('x')).toBeNull();
    const config = normalizeAvatarConfig({ top: 'hoodie', hair_style: 3 });
    expect(config?.top).toBe('hoodie');
    expect(config?.hair_style).toBe(DEFAULT_AVATAR_CONFIG.hair_style);
    expect(Object.keys(config!)).toEqual([...AVATAR_SLOTS]);
  });

  it('iniciais', () => {
    expect(avatarInitials('Ana Maria Souza')).toBe('AS');
    expect(avatarInitials('tyto')).toBe('TY');
    expect(avatarInitials(undefined)).toBe('TY');
  });

  it('boné e gorro escondem o coque e a crista do moicano', () => {
    const keys = (config: Partial<typeof DEFAULT_AVATAR_CONFIG>) => avatarLayers({ ...DEFAULT_AVATAR_CONFIG, ...config }).map((layer) => layer.key);
    expect(keys({ hair_style: 'bun', accessory: 'cap' })).not.toContain('hair_back');
    expect(keys({ hair_style: 'bun', accessory: 'glasses' })).toContain('hair_back');
    expect(keys({ hair_style: 'mohawk', accessory: 'beanie' })).not.toContain('hair_front');
  });
});
