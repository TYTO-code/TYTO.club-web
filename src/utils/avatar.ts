/*
 * Avatar opcional do membro: uma pessoa de corpo inteiro, de frente, em pixel art, montada no
 * navegador com SVG em camadas (`scripts/gerar-avatares-pixel.mjs`; `components/avatar/`). A TYTO.club-API (`/api/avatar`) guarda só o JSON — um id por
 * encaixe — e decide o que está liberado para a patente (`src/domain/avatar.ts` lá). Aqui fica o
 * que o desenho precisa: ordem das camadas, paletas de cor e qual arquivo usar para cada id.
 */

export const AVATAR_SLOTS = [
  'body_type',
  'skin_tone',
  'hair_style',
  'hair_color',
  'facial_hair',
  'top',
  'top_color',
  'bottom',
  'bottom_color',
  'shoes',
  'accessory',
  'badge',
] as const;

export type AvatarSlot = (typeof AVATAR_SLOTS)[number];
export type AvatarConfig = Record<AvatarSlot, string>;

export const BODY_TYPES = ['body_01', 'body_02', 'body_03'] as const;

/** Desenhos que existem em `public/avatar/<versão>/`. `none` = encaixe vazio. */
export const AVATAR_DRAWINGS = {
  hair_style: ['buzz', 'short', 'curly', 'afro', 'long', 'bun', 'ponytail', 'mohawk'],
  facial_hair: ['stubble', 'mustache', 'goatee', 'beard'],
  top: ['tshirt', 'tank_top', 'sweater', 'hoodie', 'shirt', 'blazer', 'leather_jacket'],
  bottom: ['jeans', 'trousers', 'joggers', 'shorts', 'skirt'],
  shoes: ['sneakers', 'boots', 'dress_shoes'],
  accessory: ['glasses', 'sunglasses', 'headphones', 'cap', 'beanie'],
  badge: ['owl', 'tier_insignia'],
} as const;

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
  dark_brown: '#3b2a20',
  brown: '#6b4430',
  auburn: '#b5412b',
  blonde: '#e6c36a',
  gray: '#9ca3af',
  white: '#e5e7eb',
  violet: '#8b5cf6',
  cyan: '#22d3ee',
};

/** Cores de roupa (parte de cima e de baixo usam a mesma paleta). */
export const CLOTHING_COLORS: Readonly<Record<string, string>> = {
  black: '#111827',
  white: '#f1f5f9',
  gray: '#64748b',
  navy: '#1e293b',
  blue: '#1e40af',
  denim: '#1e3a8a',
  red: '#b91c1c',
  green: '#15803d',
  beige: '#d6c3a5',
  brown: '#78350f',
  violet: '#7c3aed',
  cyan: '#0891b2',
};

/** Mesmo padrão da API. */
export const DEFAULT_AVATAR_CONFIG: Readonly<AvatarConfig> = {
  body_type: 'body_02',
  skin_tone: 'skin_03',
  hair_style: 'short',
  hair_color: 'dark_brown',
  facial_hair: 'none',
  top: 'tshirt',
  top_color: 'navy',
  bottom: 'jeans',
  bottom_color: 'denim',
  shoes: 'sneakers',
  accessory: 'none',
  badge: 'none',
};

/** Versão da pasta dos desenhos: sobe quando um desenho muda de forma incompatível (cache longo). */
export const AVATAR_ASSET_VERSION = 'v3';

/** Enquadramentos da mesma pilha de camadas: corpo inteiro ou busto (listas). */
export const AVATAR_VIEWBOX = { full: '0 0 400 800', bust: '80 64 240 240' } as const;
export type AvatarFraming = keyof typeof AVATAR_VIEWBOX;

export interface AvatarLayer {
  key: string;
  /** `arquivo.svg#grupo`, para `<use href>`. */
  href: string;
}

type DrawingSlot = keyof typeof AVATAR_DRAWINGS;

const has = (slot: DrawingSlot, id: string) => (AVATAR_DRAWINGS[slot] as readonly string[]).includes(id);
const file = (path: string, group = 'layer') => `/avatar/${AVATAR_ASSET_VERSION}/${path}.svg#${group}`;

/**
 * Camadas a empilhar, de baixo para cima (a ordem é o z-index): cabelo de trás, corpo, calça,
 * sapatos, blusa, barba, cabelo da frente, acessório, insígnia. Id desconhecido some (encaixe
 * vazio); roupa e sapato usam o arquivo do tipo de corpo. Nunca monta caminho com texto livre.
 */
export function avatarLayers(config: AvatarConfig, framing: AvatarFraming = 'full'): AvatarLayer[] {
  const body = (BODY_TYPES as readonly string[]).includes(config.body_type) ? config.body_type : DEFAULT_AVATAR_CONFIG.body_type;
  const layers: AvatarLayer[] = [];
  const hair = has('hair_style', config.hair_style) ? config.hair_style : null;
  // Gorro e boné cobrem o coque e a crista do moicano: essas partes do cabelo não aparecem.
  const hat = config.accessory === 'cap' || config.accessory === 'beanie';
  if (hair && !(hat && hair === 'bun')) layers.push({ key: 'hair_back', href: file(`hair/${hair}`, 'back') });
  layers.push({ key: 'body', href: file(`body/${body}`) });
  if (framing === 'full') {
    if (has('bottom', config.bottom)) layers.push({ key: 'bottom', href: file(`bottom/${config.bottom}_${body}`) });
    if (has('shoes', config.shoes)) layers.push({ key: 'shoes', href: file(`shoes/${config.shoes}_${body}`) });
  }
  if (has('top', config.top)) layers.push({ key: 'top', href: file(`top/${config.top}_${body}`) });
  if (has('facial_hair', config.facial_hair)) layers.push({ key: 'facial_hair', href: file(`facial_hair/${config.facial_hair}`) });
  if (hair && !(hat && hair === 'mohawk')) layers.push({ key: 'hair_front', href: file(`hair/${hair}`, 'front') });
  if (has('accessory', config.accessory)) layers.push({ key: 'accessory', href: file(`accessory/${config.accessory}`) });
  if (has('badge', config.badge)) layers.push({ key: 'badge', href: file(`badge/${config.badge}`) });
  return layers;
}

/** Variáveis CSS que pintam as camadas (`fill="var(--avatar-skin)"` nos SVGs). */
export function avatarColorVars(config: AvatarConfig): Record<string, string> {
  return {
    '--avatar-skin': SKIN_TONES[config.skin_tone] ?? SKIN_TONES[DEFAULT_AVATAR_CONFIG.skin_tone],
    '--avatar-hair': HAIR_COLORS[config.hair_color] ?? HAIR_COLORS[DEFAULT_AVATAR_CONFIG.hair_color],
    '--avatar-top': CLOTHING_COLORS[config.top_color] ?? CLOTHING_COLORS[DEFAULT_AVATAR_CONFIG.top_color],
    '--avatar-bottom': CLOTHING_COLORS[config.bottom_color] ?? CLOTHING_COLORS[DEFAULT_AVATAR_CONFIG.bottom_color],
  };
}

/** Aceita o que vem da API sem confiar: encaixe ausente ou de tipo errado vira o padrão. */
export function normalizeAvatarConfig(raw: unknown): AvatarConfig | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const config = { ...DEFAULT_AVATAR_CONFIG };
  for (const slot of AVATAR_SLOTS) {
    const value = source[slot];
    if (typeof value === 'string' && value.length > 0 && value.length <= 40) config[slot] = value;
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
