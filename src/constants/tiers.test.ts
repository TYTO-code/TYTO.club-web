import { describe, expect, it } from 'vitest';
import { CLAN_TIERS, getNextTier, getUserTier } from './tiers';

describe('getUserTier', () => {
  it('places a brand new member at Neófito', () => {
    expect(getUserTier(0).label).toBe('Neófito');
  });

  it('stays on the current tier right up to the boundary', () => {
    expect(getUserTier(399).label).toBe('Neófito');
    expect(getUserTier(400).label).toBe('Escudeiro');
  });

  it('resolves the top tier for very large XP', () => {
    expect(getUserTier(999_999_999_999).label).toBe('Dominador');
  });

  it('falls back to the lowest tier for XP that matches nothing (e.g. negative)', () => {
    expect(getUserTier(-5)).toBe(CLAN_TIERS[0]);
  });
});

describe('getNextTier', () => {
  it('returns the immediate next tier', () => {
    expect(getNextTier(0)?.label).toBe('Escudeiro');
    expect(getNextTier(400)?.label).toBe('Armeiro');
  });

  it('returns null once a member is already at the highest tier', () => {
    const dominadorMinXp = CLAN_TIERS[CLAN_TIERS.length - 1].minXp;
    expect(getNextTier(dominadorMinXp)).toBeNull();
  });
});
