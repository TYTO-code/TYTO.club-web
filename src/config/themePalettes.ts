/**
 * Paleta do Tailwind que segue o tema ativo.
 *
 * As telas usam as famílias de cor do Tailwind direto (`bg-slate-900`, `text-cyan-400`,
 * `border-white/10`...), milhares de vezes. Em vez de migrar classe por classe para os tokens
 * semânticos (`bg-surface`...), estas famílias passam a ler variáveis CSS
 * (`rgb(var(--pal-gray-900) / <alpha-value>)`): o valor padrão é exatamente o hex de antes
 * (estilo Command) e um tema pode sobrescrever qualquer tom em `THEME_PALETTE_OVERRIDES`.
 * Assim um tema novo (ex.: Medieval) aparece em todas as telas de uma vez, e quem não sobrescreve
 * nada continua idêntico.
 *
 * Quem consome: `tailwind.config.js` (cores + CSS das variáveis) — a troca de tema em si é só o
 * `data-theme` no <html>, que `src/hooks/useTheme.tsx` já escreve.
 *
 * Cores de estado (emerald, amber, rose, red...) não entram: continuam fixas em todos os temas.
 */
import colors from 'tailwindcss/colors';

import type { ThemeId } from './themes';

export const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;
export type Shade = (typeof SHADES)[number];
type Scale = Record<Shade, string>;

/** Escala de cinzas neutra do estilo Command (sem azul/violeta) — slate/gray/zinc/neutral/stone. */
const COMMAND_GRAY: Scale = {
  50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
  500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
};

/** O "ciano" do app virou o violeta da identidade TYTO.CODE — cyan/sky/teal/indigo. */
const COMMAND_BRAND: Scale = {
  50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
  500: '#a855f7', 600: '#8C04EC', 700: '#7a03cc', 800: '#5f0299', 900: '#470273', 950: '#2a0147',
};

function pickScale(source: Record<string, string>): Scale {
  return Object.fromEntries(SHADES.map((shade) => [shade, source[shade]])) as Scale;
}

/**
 * Grupos de variáveis. Cada grupo vira `--pal-<grupo>-<tom>` (ou `--pal-<grupo>` para cor única)
 * e é usado pelas famílias listadas em `TAILWIND_FAMILIES`.
 */
export const BASE_PALETTE = {
  gray: COMMAND_GRAY,
  brand: COMMAND_BRAND,
  violet: pickScale(colors.violet),
  purple: pickScale(colors.purple),
  white: '#ffffff',
  black: '#000000',
  /** Tokens da identidade (`bg-tyto-*`) — também usados no fundo, seleção e scrollbar globais. */
  tyto: {
    violet: '#8C04EC',
    'violet-hover': '#9F1FF2',
    amber: '#F0B429',
    bg: '#0b0b0d',
    panel: '#111113',
    surface: '#161618',
    border: '#34343a',
    muted: '#6B6178',
    'muted-alt': '#8D84A0',
    text: '#F4F2F7',
    elevated: '#1f1f23',
    subtle: '#D9D3E0',
  },
} as const;

type PaletteGroup = keyof typeof BASE_PALETTE;

/** Família do Tailwind → grupo de variáveis que ela lê. */
export const TAILWIND_FAMILIES: Record<string, PaletteGroup> = {
  slate: 'gray',
  gray: 'gray',
  zinc: 'gray',
  neutral: 'gray',
  stone: 'gray',
  cyan: 'brand',
  sky: 'brand',
  teal: 'brand',
  indigo: 'brand',
  violet: 'violet',
  purple: 'purple',
  white: 'white',
  black: 'black',
  tyto: 'tyto',
};

/** Variável CSS → hex. Só o que o tema muda; o resto herda de `BASE_PALETTE`. */
export type PaletteOverrides = Record<string, string>;

function scaleVars(group: string, scale: Partial<Record<string, string>>): PaletteOverrides {
  return Object.fromEntries(Object.entries(scale).map(([shade, hex]) => [`--pal-${group}-${shade}`, hex as string]));
}

/**
 * Medieval — madeira escura e pergaminho no lugar do grafite, bronze no lugar do violeta "ciano",
 * vinho no lugar do violeta/roxo. Os tons 600 de bronze/vinho ficam escuros o bastante para texto
 * claro (`text-white` vira pergaminho) continuar legível em botões.
 */
const MEDIEVAL: PaletteOverrides = {
  ...scaleVars('gray', {
    50: '#faf3e8', 100: '#f2e6d3', 200: '#e8d6bb', 300: '#d6bd9e', 400: '#c7ae8e',
    500: '#a58b6f', 600: '#65513f', 700: '#4a3a2c', 800: '#34281e', 900: '#261c14', 950: '#17100b',
  }),
  ...scaleVars('brand', {
    50: '#fbf5e9', 100: '#f5e7c8', 200: '#ecd29a', 300: '#e0b96b', 400: '#d4a04a',
    500: '#bf8637', 600: '#9c6a28', 700: '#7d531f', 800: '#5e3e18', 900: '#432c12', 950: '#2a1b0a',
  }),
  ...scaleVars('violet', {
    50: '#fbf1f1', 100: '#f5dcdc', 200: '#ebb8b8', 300: '#dc8f8f', 400: '#c86464',
    500: '#a83f3f', 600: '#8b2424', 700: '#731d1d', 800: '#5a1717', 900: '#431111', 950: '#2a0a0a',
  }),
  ...scaleVars('purple', {
    50: '#fbf1f1', 100: '#f5dcdc', 200: '#ebb8b8', 300: '#dc8f8f', 400: '#c86464',
    500: '#a83f3f', 600: '#8b2424', 700: '#731d1d', 800: '#5a1717', 900: '#431111', 950: '#2a0a0a',
  }),
  '--pal-white': '#f5e8d7',
  '--pal-black': '#0c0805',
  ...scaleVars('tyto', {
    violet: '#9c6a28',
    'violet-hover': '#bf8637',
    amber: '#d4a04a',
    bg: '#17100b',
    panel: '#21170f',
    surface: '#291d14',
    border: '#4a3a2c',
    muted: '#8c745c',
    'muted-alt': '#b39a7c',
    text: '#f5e8d7',
    elevated: '#34281e',
    subtle: '#e8d6bb',
  }),
};

export const THEME_PALETTE_OVERRIDES: Partial<Record<ThemeId, PaletteOverrides>> = {
  medieval: MEDIEVAL,
};

/** '#8C04EC' → '140 4 236' (formato de `rgb(var(--x) / <alpha-value>)`). */
export function hexToTriplet(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new Error(`Cor inválida na paleta de tema: ${hex}`);
  const value = parseInt(match[1], 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

/** Todas as variáveis padrão (`--pal-*` → hex), na forma que `:root` recebe. */
export function basePaletteVars(): PaletteOverrides {
  const vars: PaletteOverrides = {};
  for (const [group, value] of Object.entries(BASE_PALETTE)) {
    if (typeof value === 'string') vars[`--pal-${group}`] = value;
    else Object.assign(vars, scaleVars(group, value));
  }
  return vars;
}

function toTriplets(vars: PaletteOverrides): Record<string, string> {
  return Object.fromEntries(Object.entries(vars).map(([name, hex]) => [name, hexToTriplet(hex)]));
}

/**
 * CSS das variáveis: padrão em `:root` e um bloco por tema com sobrescrita
 * (`:root[data-theme='medieval']`). Formato de `addBase` do Tailwind.
 */
export function paletteBaseStyles(): Record<string, Record<string, string>> {
  const styles: Record<string, Record<string, string>> = { ':root': toTriplets(basePaletteVars()) };
  for (const [themeId, overrides] of Object.entries(THEME_PALETTE_OVERRIDES)) {
    if (overrides) styles[`:root[data-theme='${themeId}']`] = toTriplets(overrides);
  }
  return styles;
}

const colorVar = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

/** Bloco `theme.extend.colors` das famílias que seguem o tema. */
export function tailwindPaletteColors(): Record<string, string | Record<string, string>> {
  const result: Record<string, string | Record<string, string>> = {};
  for (const [family, group] of Object.entries(TAILWIND_FAMILIES)) {
    const value = BASE_PALETTE[group];
    if (typeof value === 'string') {
      result[family] = colorVar(`--pal-${group}`);
    } else {
      result[family] = Object.fromEntries(Object.keys(value).map((key) => [key, colorVar(`--pal-${group}-${key}`)]));
    }
  }
  return result;
}
