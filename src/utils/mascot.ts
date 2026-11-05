/*
 * Mascote 3D opcional do membro: personagem de corpo inteiro (glTF com esqueleto humanoide, kit
 * CC0 KayKit), pensado para o futuro Metaverso da TYTO. A TYTO.club-API (`/api/mascot`) guarda só
 * o JSON — um id por encaixe — e decide o que está liberado pela patente (`src/domain/mascot.ts`
 * lá). Aqui fica o que a montagem precisa, sem three.js: de qual arquivo e de quais nós vem cada
 * peça, qual animação cada pose usa e quais arquivos baixar. O motor 3D (`components/mascot/engine.ts`)
 * só é carregado quando um mascote aparece na tela.
 */

export const MASCOT_SLOTS = ['head', 'torso', 'legs', 'headwear', 'cape', 'main_hand', 'off_hand', 'pose'] as const;

export type MascotSlot = (typeof MASCOT_SLOTS)[number];
export type MascotConfig = Record<MascotSlot, string>;

/** Arquivos em `public/mascot/<versão>/`: um por classe do kit (peças, sem animação). */
export const MASCOT_FILES = ['knight', 'mage', 'rogue', 'rogue_hooded', 'barbarian'] as const;
export type MascotFile = (typeof MASCOT_FILES)[number];

/** Versão da pasta: sobe quando um arquivo muda de forma incompatível (o `.htaccess` dá cache longo). */
export const MASCOT_ASSET_VERSION = 'v1';

export interface MascotPart {
  file: MascotFile;
  /** Nós do arquivo: peças com pele (presas ao esqueleto) ou itens presos a um osso. */
  nodes: readonly string[];
}

type PartSlot = Exclude<MascotSlot, 'pose'>;

const body = (file: MascotFile, prefix: string, names: string[]): MascotPart => ({
  file,
  nodes: names.map((name) => `${prefix}_${name}`),
});

/** Cada id do catálogo da API → peça 3D. `none` não está aqui: encaixe vazio. */
export const MASCOT_PARTS: Readonly<Record<PartSlot, Readonly<Record<string, MascotPart>>>> = {
  head: {
    knight: body('knight', 'Knight', ['Head']),
    mage: body('mage', 'Mage', ['Head']),
    rogue: body('rogue', 'Rogue', ['Head']),
    rogue_hooded: { file: 'rogue_hooded', nodes: ['Rogue_Head_Hooded'] },
    barbarian: body('barbarian', 'Barbarian', ['Head']),
  },
  torso: {
    knight: body('knight', 'Knight', ['Body', 'ArmLeft', 'ArmRight']),
    mage: body('mage', 'Mage', ['Body', 'ArmLeft', 'ArmRight']),
    rogue: body('rogue', 'Rogue', ['Body', 'ArmLeft', 'ArmRight']),
    barbarian: body('barbarian', 'Barbarian', ['Body', 'ArmLeft', 'ArmRight']),
  },
  legs: {
    knight: body('knight', 'Knight', ['LegLeft', 'LegRight']),
    mage: body('mage', 'Mage', ['LegLeft', 'LegRight']),
    rogue: body('rogue', 'Rogue', ['LegLeft', 'LegRight']),
    barbarian: body('barbarian', 'Barbarian', ['LegLeft', 'LegRight']),
  },
  headwear: {
    mage_hat: { file: 'mage', nodes: ['Mage_Hat'] },
    barbarian_hat: { file: 'barbarian', nodes: ['Barbarian_Hat'] },
    knight_helmet: { file: 'knight', nodes: ['Knight_Helmet'] },
  },
  cape: {
    rogue_cape: { file: 'rogue', nodes: ['Rogue_Cape'] },
    mage_cape: { file: 'mage', nodes: ['Mage_Cape'] },
    barbarian_cape: { file: 'barbarian', nodes: ['Barbarian_Cape'] },
    knight_cape: { file: 'knight', nodes: ['Knight_Cape'] },
  },
  main_hand: {
    mug: { file: 'barbarian', nodes: ['Mug'] },
    knife: { file: 'rogue', nodes: ['Knife'] },
    wand: { file: 'mage', nodes: ['1H_Wand'] },
    sword_1h: { file: 'knight', nodes: ['1H_Sword'] },
    axe_1h: { file: 'barbarian', nodes: ['1H_Axe'] },
    crossbow_1h: { file: 'rogue', nodes: ['1H_Crossbow'] },
    staff: { file: 'mage', nodes: ['2H_Staff'] },
    sword_2h: { file: 'knight', nodes: ['2H_Sword'] },
    axe_2h: { file: 'barbarian', nodes: ['2H_Axe'] },
    crossbow_2h: { file: 'rogue', nodes: ['2H_Crossbow'] },
  },
  off_hand: {
    spellbook: { file: 'mage', nodes: ['Spellbook'] },
    spellbook_open: { file: 'mage', nodes: ['Spellbook_open'] },
    shield_round: { file: 'knight', nodes: ['Round_Shield'] },
    shield_badge: { file: 'knight', nodes: ['Badge_Shield'] },
    shield_rectangle: { file: 'knight', nodes: ['Rectangle_Shield'] },
    shield_barbarian: { file: 'barbarian', nodes: ['Barbarian_Round_Shield'] },
    shield_spike: { file: 'knight', nodes: ['Spike_Shield'] },
    knife_offhand: { file: 'rogue', nodes: ['Knife_Offhand'] },
    sword_offhand: { file: 'knight', nodes: ['1H_Sword_Offhand'] },
    axe_offhand: { file: 'barbarian', nodes: ['1H_Axe_Offhand'] },
  },
};

/** Pose (animação em laço) → clipe de `animations.glb`. */
export const MASCOT_POSES: Readonly<Record<string, string>> = {
  idle: 'Idle',
  unarmed: 'Unarmed_Idle',
  sit: 'Sit_Floor_Idle',
  cheer: 'Cheer',
  spellcasting: 'Spellcasting',
  block: 'Block',
};

/** Ações que o editor deixa testar (uma vez ou em laço) — o começo do que o metaverso vai usar. */
export const MASCOT_ACTIONS: Readonly<Record<string, string>> = {
  walk: 'Walking_A',
  run: 'Running_A',
  jump: 'Jump_Full_Short',
  wave: 'Interact',
};

const TWO_HANDED = new Set(['staff', 'sword_2h', 'axe_2h', 'crossbow_2h']);

/** Mesmo padrão da API. */
export const DEFAULT_MASCOT_CONFIG: Readonly<MascotConfig> = {
  head: 'rogue',
  torso: 'rogue',
  legs: 'rogue',
  headwear: 'none',
  cape: 'none',
  main_hand: 'none',
  off_hand: 'none',
  pose: 'idle',
};

export function isTwoHanded(mainHand: string): boolean {
  return TWO_HANDED.has(mainHand);
}

/** Aceita o que vem da API sem confiar: encaixe ausente, de tipo errado ou id desconhecido vira o padrão. */
export function normalizeMascotConfig(raw: unknown): MascotConfig | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const config = { ...DEFAULT_MASCOT_CONFIG };
  for (const slot of MASCOT_SLOTS) {
    const value = source[slot];
    if (typeof value !== 'string') continue;
    const known = slot === 'pose' ? value in MASCOT_POSES : value === 'none' ? !['head', 'torso', 'legs'].includes(slot) : value in MASCOT_PARTS[slot];
    if (known) config[slot] = value;
  }
  if (isTwoHanded(config.main_hand)) config.off_hand = 'none';
  return config;
}

/** Peças a montar, na ordem: o tronco primeiro (o arquivo dele dá o esqueleto). */
export function mascotParts(config: MascotConfig): Array<{ slot: PartSlot } & MascotPart> {
  const order: PartSlot[] = ['torso', 'head', 'legs', 'headwear', 'cape', 'main_hand', 'off_hand'];
  return order.flatMap((slot) => {
    const part = MASCOT_PARTS[slot][config[slot]];
    return part ? [{ slot, ...part }] : [];
  });
}

/** Arquivos que precisam ser baixados para este mascote (o do tronco primeiro). */
export function mascotFiles(config: MascotConfig): MascotFile[] {
  return [...new Set(mascotParts(config).map((part) => part.file))];
}

/** Animação em laço da pose; arma de duas mãos em repouso usa a guarda de duas mãos. */
export function mascotPoseClip(config: MascotConfig): string {
  if (config.pose === 'idle' && isTwoHanded(config.main_hand)) return '2H_Melee_Idle';
  return MASCOT_POSES[config.pose] ?? MASCOT_POSES.idle;
}

export function mascotFileUrl(file: MascotFile | 'animations'): string {
  return `/mascot/${MASCOT_ASSET_VERSION}/${file}.glb`;
}

/** Chave estável da configuração (cache de miniaturas). */
export function mascotKey(config: MascotConfig): string {
  return MASCOT_SLOTS.map((slot) => config[slot]).join('|');
}

/** Iniciais para quem não tem mascote nem foto: "Ana Souza" → "AS"; "tyto" → "TY". */
export function memberInitials(name: unknown): string {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'TY';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}
