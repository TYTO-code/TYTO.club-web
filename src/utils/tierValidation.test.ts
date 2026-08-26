import { describe, expect, it } from 'vitest';
import { checkAccess, getUnlockedTiers, isEligibleForConselho, isEligibleForTribuno } from './tierValidation';

describe('checkAccess', () => {
  it('grants access at exactly the required tier', () => {
    expect(checkAccess('Centurião', 'Centurião')).toBe(true);
  });

  it('denies access below the required tier', () => {
    expect(checkAccess('Escudeiro', 'Centurião')).toBe(false);
  });

  it('grants access above the required tier', () => {
    expect(checkAccess('Dominador', 'Comandante de Linha')).toBe(true);
  });

  it('treats an unrecognized label as the lowest tier instead of throwing', () => {
    expect(checkAccess('Not A Real Tier', 'Centurião')).toBe(false);
    expect(checkAccess('Neófito', 'Not A Real Tier')).toBe(true); // unknown requirement falls back to level 1 too
  });
});

describe('isEligibleForTribuno / isEligibleForConselho', () => {
  it('Tribuno requires Centurião or above (Carta Art. V)', () => {
    expect(isEligibleForTribuno('Oficial')).toBe(false); // one tier below
    expect(isEligibleForTribuno('Centurião')).toBe(true);
    expect(isEligibleForTribuno('Comandante de Linha')).toBe(true);
  });

  it('Conselheiro requires Comandante de Linha or above (Carta Art. III)', () => {
    expect(isEligibleForConselho('Centurião')).toBe(false); // one tier below
    expect(isEligibleForConselho('Comandante de Linha')).toBe(true);
  });

  it('every Conselho-eligible member is also Tribuno-eligible (the seat requires a higher tier)', () => {
    expect(isEligibleForConselho('Comandante de Linha')).toBe(true);
    expect(isEligibleForTribuno('Comandante de Linha')).toBe(true);
  });
});

describe('getUnlockedTiers', () => {
  it('includes every tier up to and including the current one, in ascending order', () => {
    expect(getUnlockedTiers('Armeiro')).toEqual(['Neófito', 'Escudeiro', 'Armeiro']);
  });

  it('falls back to just Neófito for an unrecognized label', () => {
    expect(getUnlockedTiers('Not A Real Tier')).toEqual(['Neófito']);
  });
});
