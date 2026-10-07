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
    expect(checkAccess('Dominador', 'Comandante')).toBe(true);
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
    expect(isEligibleForTribuno('Comandante')).toBe(true);
  });

  it('Conselheiro requires Comandante or above (Carta Art. III)', () => {
    expect(isEligibleForConselho('Centurião')).toBe(false); // one tier below
    expect(isEligibleForConselho('Comandante')).toBe(true);
  });

  it('every Conselho-eligible member is also Tribuno-eligible (the seat requires a higher tier)', () => {
    expect(isEligibleForConselho('Comandante')).toBe(true);
    expect(isEligibleForTribuno('Comandante')).toBe(true);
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

describe('patentes salvas com nome legado', () => {
  it('entende os apelidos antigos em vez de tratá-los como Neófito', () => {
    expect(checkAccess('Elite', 'Dom')).toBe(true);
    expect(checkAccess('Comandante de Linha', 'Comandante')).toBe(true);
    expect(isEligibleForConselho('Comandante de Linha')).toBe(true);
    expect(isEligibleForTribuno('Elite')).toBe(true); // Elite = Dom, acima de Centurião
    expect(isEligibleForTribuno('Desafiante')).toBe(false); // = Desafiante Legionário, abaixo
  });
});
