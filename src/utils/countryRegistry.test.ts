import { describe, expect, it } from 'vitest';
import { COUNTRY_OPTIONS } from '../constants/countries';
import { countryLabelFor, flagEmoji, isValidCountryCode, mergeCountryOptions, normalizeCountryCode } from './countryRegistry';

describe('countryRegistry', () => {
  it('normaliza e valida o código', () => {
    expect(normalizeCountryCode(' ar ')).toBe('AR');
    expect(isValidCountryCode('AR')).toBe(true);
    for (const bad of ['', 'A', 'ARG', 'a1', 'GLOBAL', 'ar']) expect(isValidCountryCode(bad)).toBe(false);
  });

  it('monta a bandeira e o rótulo', () => {
    expect(flagEmoji('AR')).toBe('🇦🇷');
    expect(countryLabelFor('AR', ' Argentina ')).toBe('🇦🇷 Argentina (AR)');
  });

  it('acrescenta países novos antes do GLOBAL e ignora repetidos e inválidos', () => {
    const merged = mergeCountryOptions(COUNTRY_OPTIONS, [
      { code: 'AR', name: 'Argentina' },
      { code: 'BR', name: 'Brasil de novo' },
      { code: 'XX1', name: 'Inválido' },
      { code: 'CL', name: 'Chile' },
    ]);
    const codes = merged.map((o) => o.code);
    expect(codes.slice(-3)).toEqual(['AR', 'CL', 'GLOBAL']);
    expect(codes.filter((c) => c === 'BR')).toHaveLength(1);
    expect(codes).not.toContain('XX1');
  });
});
