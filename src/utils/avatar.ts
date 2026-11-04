/*
 * Avatar opcional do membro, montado no navegador com SVG em camadas (`components/avatar/`).
 * A TYTO.club-API (`/api/avatar`) guarda só o JSON — um id por camada — e decide o que está
 * liberado para a patente (`src/domain/avatar.ts` lá). Aqui ficam só o que o desenho precisa:
 * ordem das camadas, paletas de cor e onde mora cada arquivo.
 */

export const AVATAR_SLOTS = [
  'base_body',
  'skin_tone',
  'hair_style',
  'hair_color',
  'outfit',
  'accessory',
  'badge',
] as const;

export type AvatarSlot = (typeof AVATAR_SLOTS)[number];
export type AvatarConfig = Record<AvatarSlot, string>;

/** Camadas que são desenho (arquivo SVG), de baixo para cima — a ordem é o z-index. */
export const AVATAR_LAYER_ORDER = ['base_body', 'outfit', 'hair_style', 'accessory', 'badge'] as const;
export type AvatarLayerSlot = (typeof AVATAR_LAYER_ORDER)[number];

/** Camadas que são só cor (variável CSS), sem arquivo. */
export const SKIN_TONES: Readonly<Record<string, string>> = {
  skin_01: '#f9d7c4',
  skin_02: '#f1c27d',
  skin_03: '#d9a066',
  skin_04: '#c68642',
  skin_05: '#8d5524',
  skin_06: '#5c3a21',
};

export const HAIR_COLORS: Readonly<Record<string, string>> = {
  black: '#1f1b24',
  brown: '#5b3a29',
  blonde: '#e6c36a',
  red: '#b5412b',
  gray: '#9ca3af',
  violet: '#8b5cf6',
  cyan: '#22d3ee',
};

/** Ids de desenho que existem em `public/avatar/<versão>/<camada>/`. `none` = camada vazia. */
export const AVATAR_LAYER_FILES: Readonly<Record<AvatarLayerSlot, readonly string[]>> = {
  base_body: ['body_01', 'body_02', 'body_03'],
  outfit: ['tunic', 'hoodie', 'armor_leather', 'coat_wizard', 'armor_plate', 'cloak_royal'],
  hair_style: ['short', 'curly', 'long', 'bun', 'mohawk'],
  accessory: ['glasses', 'headband', 'visor', 'laurel', 'crown'],
  badge: ['owl', 'tier_insignia'],
};

/** Mesmo padrão da API. */
export const DEFAULT_AVATAR_CONFIG: Readonly<AvatarConfig> = {
  base_body: 'body_01',
  skin_tone: 'skin_03',
  hair_style: 'short',
  hair_color: 'brown',
  outfit: 'tunic',
  accessory: 'none',
  badge: 'none',
};

/** Versão da pasta dos desenhos: sobe quando um desenho muda de forma incompatível (cache longo). */
export const AVATAR_ASSET_VERSION = 'v1';

export function avatarLayerUrl(slot: AvatarLayerSlot, id: string): string | null {
  if (!AVATAR_LAYER_FILES[slot].includes(id)) return null;
  return `/avatar/${AVATAR_ASSET_VERSION}/${slot}/${id}.svg#layer`;
}

/** Variáveis CSS que pintam as camadas (`fill="var(--avatar-skin)"` nos SVGs). */
export function avatarColorVars(config: AvatarConfig): Record<string, string> {
  return {
    '--avatar-skin': SKIN_TONES[config.skin_tone] ?? SKIN_TONES[DEFAULT_AVATAR_CONFIG.skin_tone],
    '--avatar-hair': HAIR_COLORS[config.hair_color] ?? HAIR_COLORS[DEFAULT_AVATAR_CONFIG.hair_color],
  };
}

/** Lista das camadas desenhadas, já na ordem de empilhar; id desconhecido some (camada vazia). */
export function avatarLayers(config: AvatarConfig): Array<{ slot: AvatarLayerSlot; url: string }> {
  return AVATAR_LAYER_ORDER.flatMap((slot) => {
    const url = avatarLayerUrl(slot, config[slot]) ?? (slot === 'base_body' ? avatarLayerUrl(slot, DEFAULT_AVATAR_CONFIG.base_body) : null);
    return url ? [{ slot, url }] : [];
  });
}

/** Aceita o que vem da API sem confiar: camada ausente ou de tipo errado vira o padrão. */
export function normalizeAvatarConfig(raw: unknown): AvatarConfig | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const config = { ...DEFAULT_AVATAR_CONFIG };
  for (const slot of AVATAR_SLOTS) {
    const value = source[slot];
    if (typeof value === 'string' && value.length > 0) config[slot] = value;
  }
  return config;
}

/** Iniciais para quem não tem avatar nem foto: "Ana Souza" → "AS"; "tyto" → "TY". */
export function avatarInitials(name: unknown): string {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'TY';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}
