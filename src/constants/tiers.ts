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
} from 'lucide-react';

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
  | 'dominador'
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
 * Escala oficial de patentes (docs/XP.md, Art. 2º) — fonte única de verdade,
 * consumida tanto pela progressão real de XP (`getUserTier`/`getNextTier`,
 * `tierValidation.ts`, telas de perfil) quanto pela página de referência
 * pública (`Hierarquia.tsx`, `navbars.tsx`). Os nomes exibidos por idioma e
 * os textos (descrição, perks) ficam em `locales.ts`, indexados por `id`.
 *
 * Os patamares 9–15 (Comandante a Dominador) têm limiares já ratificados
 * pelo Dominatium; os demais são provisórios (docs/XP.md Art. 2º §3º/§4º).
 *
 * `firestore.rules` não pode importar este arquivo — suas listas de
 * elegibilidade por patente precisam ser mantidas manualmente em sincronia
 * com os `label`s abaixo.
 */
export const CLAN_TIERS: TierConfig[] = [
  { id: 'neofito', level: 1, label: 'Neófito', minXp: 0, icon: PenTool, color: 'text-slate-400', group: 'trainingLevels' },
  { id: 'escudeiro', level: 2, label: 'Escudeiro', minXp: 104, icon: Backpack, color: 'text-slate-300', group: 'trainingLevels' },
  { id: 'armeiro', level: 3, label: 'Armeiro', minXp: 415, icon: Wrench, color: 'text-slate-400', group: 'combatLevels' },
  { id: 'veterano', level: 4, label: 'Veterano', minXp: 1660, icon: Hammer, color: 'text-slate-300', group: 'combatLevels' },
  { id: 'mestreDeArmas', level: 5, label: 'Mestre de Armas', minXp: 6600, icon: Sword, color: 'text-slate-200', group: 'combatLevels' },
  { id: 'desafianteLegionario', level: 6, label: 'Desafiante Legionário', minXp: 26500, icon: Star, color: 'text-lime-400', group: 'fieldOfficers' },
  { id: 'oficial', level: 7, label: 'Oficial', minXp: 106000, icon: Shield, color: 'text-green-400', group: 'fieldOfficers' },
  { id: 'centuriao', level: 8, label: 'Centurião', minXp: 425000, icon: Swords, color: 'text-emerald-300', group: 'fieldOfficers' },
  { id: 'comandante', level: 9, label: 'Comandante', minXp: 1702400, icon: Tent, color: 'text-teal-400', group: 'nobility' },
  { id: 'dom', level: 10, label: 'Dom', minXp: 6809600, icon: Medal, color: 'text-blue-400', group: 'nobility' },
  { id: 'lorde', level: 11, label: 'Lorde', minXp: 27238400, icon: Gavel, color: 'text-indigo-300', group: 'nobility' },
  { id: 'senhorDaGuerra', level: 12, label: 'Senhor da Guerra', minXp: 108973600, icon: Swords, color: 'text-red-400', group: 'highCommand' },
  { id: 'suserano', level: 13, label: 'Suserano', minXp: 435814400, icon: Scroll, color: 'text-orange-400', group: 'highCommand' },
  { id: 'monarca', level: 14, label: 'Monarca', minXp: 1743257600, icon: Crown, color: 'text-yellow-400', group: 'highCommand' },
  { id: 'dominador', level: 15, label: 'Dominador', minXp: 12202803200, icon: Crown, color: 'text-amber-400', group: 'divine' },
  { id: 'renovek', level: 16, label: 'Renovek', minXp: 60000000000, icon: Gem, color: 'text-violet-300', group: 'divine' },
  { id: 'omni', level: 17, label: 'Omni', minXp: 300000000000, icon: InfinityIcon, color: 'text-cyan-300', group: 'divine' },
];

export const getUserTier = (currentXp: number): TierConfig => {
  const currentTier = CLAN_TIERS.slice().reverse().find(tier => currentXp >= tier.minXp);
  return currentTier || CLAN_TIERS[0];
};

export const getNextTier = (currentXp: number): TierConfig | null => {
  const nextTier = CLAN_TIERS.find(tier => tier.minXp > currentXp);
  return nextTier || null;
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
