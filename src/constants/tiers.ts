import type { LucideIcon } from 'lucide-react';
import {
  PenTool,
  Backpack,
  Wrench,
  Hammer,
  Sword,
  Star,
  Shield,
  Swords,
  Tent,
  Medal,
  Gavel,
  Scroll,
  Crown,
  Gem,
  Infinity as InfinityIcon,
  Flame,
} from 'lucide-react';
import { LaurelLandmark } from '../components/icons/LaurelLandmark';

/** Chave de cada patamar — usada para indexar `locales.ts` (`hierarchyData.ranks.<id>`). */
export type PatenteId =
  | 'neofito'
  | 'escudeiro'
  | 'armeiro'
  | 'veterano'
  | 'mestreDeArmas'
  | 'desafianteLegionario'
  | 'oficial'
  | 'centuriao'
  | 'comandante'
  | 'dom'
  | 'lorde'
  | 'senhorDaGuerra'
  | 'suserano'
  | 'monarca'
  | 'kyrios'
  | 'invictus'
  | 'dominus'
  | 'renovek'
  | 'omni';

/** Agrupamento de exibição — chave usada em `locales.ts` (`hierarchyData.tiers.<id>`). */
export type TierGroupId =
  | 'trainingLevels'
  | 'combatLevels'
  | 'fieldOfficers'
  | 'nobility'
  | 'highCommand'
  | 'divine';

export interface TierConfig {
  id: PatenteId;
  level: number;
  /** Nome canônico em português — valor de negócio (ex.: `users/{uid}.tier`, `firestore.rules`). */
  label: string;
  minXp: number;
  icon: LucideIcon;
  color: string;
  group: TierGroupId;
}

/**
 * REGRA ÚNICA DA PROGRESSÃO DE XP — este arquivo é o único lugar onde ela existe.
 *
 * O patamar 1 (Neófito) começa em 0 XP; o patamar 2 (Escudeiro) exige `TIER_BASE_XP`; e cada
 * patamar seguinte exige exatamente `TIER_MULTIPLIER` vezes o XP do anterior:
 *
 *   minXp(1) = 0
 *   minXp(n) = TIER_BASE_XP × TIER_MULTIPLIER^(n − 2)      para n ≥ 2
 *
 * Para mudar a curva, mude as duas constantes abaixo (e `docs/XP.md` Art. 2º) — nenhuma outra
 * tela, cálculo ou teste guarda limiares próprios. Tudo o mais (barra de progresso, patente,
 * página de hierarquia, empréstimos) deriva de `CLAN_TIERS` e de `getTierProgress`.
 *
 * Fora deste front, `TYTO.club-API/src/constants/tiers.ts` e o bot Atena (`domain/hierarchy.py`)
 * mantêm cópias próprias que precisam seguir esta mesma regra; `firestore.rules` só lista os
 * `label`s e também deve ser mantido em sincronia manualmente.
 */
export const TIER_BASE_XP = 400;
export const TIER_MULTIPLIER = 4;

/** XP mínimo de um patamar (1-based), pela regra acima. */
export const tierMinXp = (level: number): number =>
  level <= 1 ? 0 : TIER_BASE_XP * TIER_MULTIPLIER ** (level - 2);

type TierDefinition = Omit<TierConfig, 'minXp'>;

/** Identidade e aparência de cada patamar, em ordem. O XP não mora aqui: vem de `tierMinXp`. */
const TIER_DEFINITIONS: TierDefinition[] = [
  { id: 'neofito', level: 1, label: 'Neófito', icon: PenTool, color: 'text-slate-400', group: 'trainingLevels' },
  { id: 'escudeiro', level: 2, label: 'Escudeiro', icon: Backpack, color: 'text-slate-300', group: 'trainingLevels' },
  { id: 'armeiro', level: 3, label: 'Armeiro', icon: Wrench, color: 'text-slate-400', group: 'combatLevels' },
  { id: 'veterano', level: 4, label: 'Veterano', icon: Hammer, color: 'text-slate-300', group: 'combatLevels' },
  { id: 'mestreDeArmas', level: 5, label: 'Mestre de Armas', icon: Sword, color: 'text-slate-200', group: 'combatLevels' },
  { id: 'desafianteLegionario', level: 6, label: 'Desafiante Legionário', icon: Star, color: 'text-lime-400', group: 'fieldOfficers' },
  { id: 'oficial', level: 7, label: 'Oficial', icon: Shield, color: 'text-green-400', group: 'fieldOfficers' },
  { id: 'centuriao', level: 8, label: 'Centurião', icon: Swords, color: 'text-emerald-300', group: 'fieldOfficers' },
  { id: 'comandante', level: 9, label: 'Comandante', icon: Tent, color: 'text-teal-400', group: 'nobility' },
  { id: 'dom', level: 10, label: 'Dom', icon: Medal, color: 'text-blue-400', group: 'nobility' },
  { id: 'lorde', level: 11, label: 'Lorde', icon: Gavel, color: 'text-indigo-300', group: 'nobility' },
  { id: 'senhorDaGuerra', level: 12, label: 'Senhor da Guerra', icon: Swords, color: 'text-red-400', group: 'highCommand' },
  { id: 'suserano', level: 13, label: 'Suserano', icon: Scroll, color: 'text-orange-400', group: 'highCommand' },
  { id: 'monarca', level: 14, label: 'Monarca', icon: Crown, color: 'text-yellow-400', group: 'highCommand' },
  { id: 'kyrios', level: 15, label: 'Kyrios', icon: Crown, color: 'text-amber-400', group: 'divine' },
  { id: 'invictus', level: 16, label: 'Invictus', icon: Flame, color: 'text-rose-300', group: 'divine' },
  { id: 'dominus', level: 17, label: 'Dominus', icon: LaurelLandmark, color: 'text-fuchsia-300', group: 'divine' },
  { id: 'renovek', level: 18, label: 'Renovek', icon: Gem, color: 'text-violet-300', group: 'divine' },
  { id: 'omni', level: 19, label: 'Omni', icon: InfinityIcon, color: 'text-cyan-300', group: 'divine' },
];

export const CLAN_TIERS: TierConfig[] = TIER_DEFINITIONS.map((tier) => ({
  ...tier,
  minXp: tierMinXp(tier.level),
}));

export const getUserTier = (currentXp: number): TierConfig => {
  const currentTier = CLAN_TIERS.slice().reverse().find(tier => currentXp >= tier.minXp);
  return currentTier || CLAN_TIERS[0];
};

export const getNextTier = (currentXp: number): TierConfig | null => {
  const nextTier = CLAN_TIERS.find(tier => tier.minXp > currentXp);
  return nextTier || null;
};

/**
 * Nomes que a patente já teve em outros pontos do sistema (a lista antiga do backend e a do
 * Firestore Rules). Cada um aponta para o patamar de limiar equivalente na escala oficial; o nome
 * canônico é sempre o `label` de `CLAN_TIERS`.
 */
export const LEGACY_TIER_ALIASES: Record<string, string> = {
  Iniciante: 'Neófito',
  // "Dominador" foi renomeado para Kyrios (mesmo patamar, mesmo limiar).
  Dominador: 'Kyrios',
  Desafiante: 'Desafiante Legionário',
  'Comandante de Linha': 'Comandante',
  Elite: 'Dom',
  Barão: 'Lorde',
};

/** Nome canônico de uma patente salva (resolve apelidos legados); `null` se for desconhecida. */
export const canonicalTierLabel = (label: unknown): string | null => {
  if (typeof label !== 'string') return null;
  const name = label.trim();
  const canonical = LEGACY_TIER_ALIASES[name] ?? name;
  return CLAN_TIERS.some((tier) => tier.label === canonical) ? canonical : null;
};

export const getTierByLabel = (label: unknown): TierConfig | null => {
  const canonical = canonicalTierLabel(label);
  return canonical ? (CLAN_TIERS.find((tier) => tier.label === canonical) ?? null) : null;
};

/**
 * Patente efetiva de um membro: a **maior** entre a que o XP determina pela escala atual e a que
 * ele já tem salva. A patente é irrevogável (docs/XP.md Art. 1º §3º): mudar os limiares da escala
 * vale só dali em diante e nunca rebaixa quem já alcançou um patamar.
 */
export const getEffectiveTier = (currentXp: number, storedLabel?: unknown): TierConfig => {
  const byXp = getUserTier(currentXp);
  const stored = getTierByLabel(storedLabel);
  return stored && stored.level > byXp.level ? stored : byXp;
};

export interface TierProgress {
  current: TierConfig;
  next: TierConfig | null;
  /** 0–100: avanço dentro da faixa atual (100 no último patamar; 0 se o XP ainda não alcançou a faixa preservada). */
  percent: number;
  /** XP ganho desde o início da faixa atual. */
  xpIntoTier: number;
  /** XP que falta para o próximo patamar (0 no último). */
  xpToNext: number;
}

/** O único cálculo de progressão: barra da navbar, perfil e qualquer tela futura usam este. */
export const getTierProgress = (currentXp: number, storedLabel?: unknown): TierProgress => {
  const xp = Number.isFinite(currentXp) ? Math.max(currentXp, 0) : 0;
  const current = getEffectiveTier(xp, storedLabel);
  // O próximo é sempre o patamar logo acima do efetivo (que pode estar acima do que o XP dá).
  const next = CLAN_TIERS[current.level] ?? null;
  if (!next) return { current, next: null, percent: 100, xpIntoTier: xp - current.minXp, xpToNext: 0 };
  const span = next.minXp - current.minXp;
  const xpIntoTier = xp - current.minXp;
  return {
    current,
    next,
    percent: Math.min(Math.max((xpIntoTier / span) * 100, 0), 100),
    xpIntoTier,
    xpToNext: next.minXp - xp,
  };
};

/** Ordem de exibição dos grupos, do mais alto ao mais baixo. */
export const TIER_GROUP_ORDER: TierGroupId[] = [
  'divine',
  'highCommand',
  'nobility',
  'fieldOfficers',
  'combatLevels',
  'trainingLevels',
];

/** Patamares agrupados para exibição (cada grupo do patamar mais alto ao mais baixo). */
export const getTiersGroupedForDisplay = (): { id: TierGroupId; ranks: TierConfig[] }[] =>
  TIER_GROUP_ORDER.map((id) => ({
    id,
    ranks: CLAN_TIERS.filter((tier) => tier.group === id).slice().reverse(),
  }));

export const hierarchyTiers = CLAN_TIERS;
