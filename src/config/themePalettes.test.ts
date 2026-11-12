import { describe, expect, it } from 'vitest';

import {
  BASE_PALETTE,
  THEME_PALETTE_OVERRIDES,
  basePaletteVars,
  hexToTriplet,
  paletteBaseStyles,
  tailwindPaletteColors,
} from './themePalettes';
import { THEMES } from './themes';

describe('hexToTriplet', () => {
  it('converte hex para o triplet que o Tailwind espera', () => {
    expect(hexToTriplet('#8C04EC')).toBe('140 4 236');
    expect(hexToTriplet('0a0a0c')).toBe('10 10 12');
  });

  it('recusa cor que não é hex de 6 dígitos', () => {
    expect(() => hexToTriplet('#fff')).toThrow();
    expect(() => hexToTriplet('violet')).toThrow();
  });
});

describe('paleta padrão (estilo Command)', () => {
  it('mantém os hex que as telas já usavam', () => {
    const vars = basePaletteVars();
    expect(vars['--pal-gray-950']).toBe('#0a0a0c');
    expect(vars['--pal-gray-900']).toBe('#151517');
    expect(vars['--pal-brand-600']).toBe('#8C04EC');
    expect(vars['--pal-brand-500']).toBe('#a855f7');
    expect(vars['--pal-violet-500']).toBe('#8b5cf6');
    expect(vars['--pal-white']).toBe('#ffffff');
    expect(vars['--pal-tyto-bg']).toBe('#0b0b0d');
  });

  it('toda família do Tailwind aponta para variáveis que existem em :root', () => {
    const rootVars = paletteBaseStyles()[':root'];
    for (const value of Object.values(tailwindPaletteColors())) {
      const entries = typeof value === 'string' ? [value] : Object.values(value);
      for (const entry of entries) {
        const name = /var\((--pal-[\w-]+)\)/.exec(entry)?.[1];
        expect(name, entry).toBeDefined();
        expect(rootVars[name as string], name).toBeDefined();
      }
    }
  });
});

describe('sobrescritas por tema', () => {
  const baseNames = new Set(Object.keys(basePaletteVars()));

  it('só sobrescreve variáveis que existem na paleta padrão, com hex válido', () => {
    for (const [themeId, overrides] of Object.entries(THEME_PALETTE_OVERRIDES)) {
      expect(THEMES.some((theme) => theme.id === themeId), themeId).toBe(true);
      for (const [name, hex] of Object.entries(overrides ?? {})) {
        expect(baseNames.has(name), `${themeId}: ${name}`).toBe(true);
        expect(() => hexToTriplet(hex)).not.toThrow();
      }
    }
  });

  it('Medieval troca a paleta inteira de cinzas, destaque e identidade', () => {
    const medieval = THEME_PALETTE_OVERRIDES.medieval ?? {};
    for (const group of ['gray', 'brand', 'violet', 'purple'] as const) {
      for (const shade of Object.keys(BASE_PALETTE[group])) {
        expect(medieval[`--pal-${group}-${shade}`], `${group}-${shade}`).toBeDefined();
      }
    }
    for (const key of Object.keys(BASE_PALETTE.tyto)) {
      expect(medieval[`--pal-tyto-${key}`], `tyto-${key}`).toBeDefined();
    }
    expect(medieval['--pal-white']).toBeDefined();
  });

  it('gera um bloco CSS por tema sobrescrito, preso ao data-theme', () => {
    const styles = paletteBaseStyles();
    expect(styles[":root[data-theme='medieval']"]['--pal-gray-950']).toBe('23 16 11');
    expect(Object.keys(styles)).toHaveLength(1 + Object.keys(THEME_PALETTE_OVERRIDES).length);
  });
});
