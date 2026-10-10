import { describe, expect, it } from 'vitest';
import { CLAN_TIERS } from '../constants/tiers';
import { CLAUDE_SEAT_MIN_TIER, hasClaudeSeatRight, hasNotebookRight, NOTEBOOK_MIN_TIER } from './tierBenefits';

const min = (label: string) => CLAN_TIERS.find((t) => t.label === label)!.minXp;

describe('direitos por patente', () => {
  it('Claude pago: a partir de Senhor da Guerra', () => {
    expect(hasClaudeSeatRight({ xp: min(CLAUDE_SEAT_MIN_TIER) - 1 })).toBe(false);
    expect(hasClaudeSeatRight({ xp: min(CLAUDE_SEAT_MIN_TIER) })).toBe(true);
    expect(hasClaudeSeatRight({ xp: 0, tier: 'Monarca' })).toBe(true);
  });
  it('Notebook: a partir de Suserano, que vem depois do Senhor da Guerra', () => {
    expect(hasNotebookRight({ xp: min(NOTEBOOK_MIN_TIER) - 1 })).toBe(false);
    expect(hasNotebookRight({ xp: min(NOTEBOOK_MIN_TIER) })).toBe(true);
    expect(hasNotebookRight({ xp: min(CLAUDE_SEAT_MIN_TIER) })).toBe(false);
  });
  it('a patente registrada vale mesmo com XP menor (irrevogável)', () => {
    expect(hasClaudeSeatRight({ xp: 10, tier: 'Senhor da Guerra' })).toBe(true);
  });
  it('sem dados ninguém tem direito', () => {
    expect(hasClaudeSeatRight(null)).toBe(false);
    expect(hasNotebookRight(undefined)).toBe(false);
  });
});
