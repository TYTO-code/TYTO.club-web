import { getEffectiveTier, getTierByLabel } from '../constants/tiers';

/**
 * Direitos materiais por patente (os textos exibidos ficam em `registry.ts`/`locales.ts`):
 *  - Notebook de até R$ 6.000: a partir de Suserano.
 *  - Claude pago pela TYTO: a partir de Senhor da Guerra.
 * O limiar é o patamar mínimo (por nome); a patente efetiva é a maior entre a do XP e a registrada.
 */
export const NOTEBOOK_MIN_TIER = 'Suserano';
export const NOTEBOOK_LIMIT_BRL = 6000;
export const CLAUDE_SEAT_MIN_TIER = 'Senhor da Guerra';

export interface MemberRankInput {
  xp?: number | null;
  tier?: string | null;
}

function reaches(member: MemberRankInput | null | undefined, minTierLabel: string): boolean {
  const min = getTierByLabel(minTierLabel);
  if (!min) return false;
  return getEffectiveTier(Number(member?.xp ?? 0), member?.tier ?? undefined).level >= min.level;
}

export function hasNotebookRight(member: MemberRankInput | null | undefined): boolean {
  return reaches(member, NOTEBOOK_MIN_TIER);
}

export function hasClaudeSeatRight(member: MemberRankInput | null | undefined): boolean {
  return reaches(member, CLAUDE_SEAT_MIN_TIER);
}
