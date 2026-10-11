import { describe, expect, it } from 'vitest';
import { INTERFACE_SOUNDS, isSoundAllowed, parseMutedSounds, toggleMutedSound } from './rules';

const base = { enabled: true, interfaceSounds: true, mutedSounds: [] as never[] };

describe('isSoundAllowed', () => {
  it('desligado no geral, nada toca', () => {
    expect(isSoundAllowed({ ...base, enabled: false }, 'success')).toBe(false);
  });
  it('ligado e sem silêncios, tudo toca', () => {
    expect(isSoundAllowed(base, 'success')).toBe(true);
    expect(isSoundAllowed(base, 'hover')).toBe(true);
  });
  it('silêncio individual vale só para aquele som', () => {
    const prefs = { ...base, mutedSounds: ['hover' as const] };
    expect(isSoundAllowed(prefs, 'hover')).toBe(false);
    expect(isSoundAllowed(prefs, 'click')).toBe(true);
    expect(isSoundAllowed(prefs, 'success')).toBe(true);
  });
  it('sons de evento silenciados individualmente não tocam', () => {
    expect(isSoundAllowed({ ...base, mutedSounds: ['coin' as const] }, 'coin')).toBe(false);
  });
  it('grupo de interface desligado cala só hover/clique/abrir/fechar', () => {
    const prefs = { ...base, interfaceSounds: false };
    for (const name of INTERFACE_SOUNDS) expect(isSoundAllowed(prefs, name)).toBe(false);
    expect(isSoundAllowed(prefs, 'success')).toBe(true);
  });
});

describe('parseMutedSounds', () => {
  it('descarta o que não é som conhecido e repetidos', () => {
    expect(parseMutedSounds(['click', 'xyz', 'click', 3, 'coin'])).toEqual(['click', 'coin']);
  });
  it('valor torto vira lista vazia', () => {
    expect(parseMutedSounds(undefined)).toEqual([]);
    expect(parseMutedSounds('click')).toEqual([]);
  });
});

describe('toggleMutedSound', () => {
  it('silencia e volta a tocar', () => {
    expect(toggleMutedSound([], 'coin')).toEqual(['coin']);
    expect(toggleMutedSound(['coin'], 'coin')).toEqual([]);
  });
  it('mantém a ordem dos sons', () => {
    expect(toggleMutedSound(['coin'], 'hover')).toEqual(['hover', 'coin']);
  });
});
