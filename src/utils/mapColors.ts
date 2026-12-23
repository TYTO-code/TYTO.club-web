/**
 * Paleta ampliada de cores de equipe no Mapa das Pólis. Pura e testada.
 *
 * Organização: matiz (a cada 15°) × tom (escuro, médio, claro). Para cada matiz o tom é escolhido pela
 * luminância relativa, não pela luminosidade HSL — assim um azul "médio" brilha tanto quanto um verde
 * "médio" e todas as cores têm contraste suficiente sobre o fundo escuro do mapa. Os matizes de âmbar
 * ficam de fora (âmbar é a cor das Pólis). As oito cores da paleta antiga continuam válidas (`TEAM_PALETTE`),
 * porque já podem estar gravadas em `project_stats.mapColor`.
 */
import { TEAM_PALETTE } from './mapTeams';

export interface MapColorTone {
  id: 'deep' | 'mid' | 'light';
  label: string;
  /** Luminância relativa alvo (WCAG), 0–1. */
  luminance: number;
  saturation: number;
}

export const MAP_COLOR_TONES: readonly MapColorTone[] = [
  { id: 'deep', label: 'Intensas', luminance: 0.16, saturation: 85 },
  { id: 'mid', label: 'Médias', luminance: 0.3, saturation: 80 },
  { id: 'light', label: 'Suaves', luminance: 0.55, saturation: 75 },
];

/** Fundo escuro do mapa, para checar contraste. */
export const MAP_BACKGROUND = '#05000d';

/** Matizes (graus) fora da grade: o âmbar das Pólis. */
const RESERVED_HUES = new Set([30, 45]);

export const MAP_HUES: readonly number[] = Array.from({ length: 24 }, (_, i) => i * 15).filter((hue) => !RESERVED_HUES.has(hue));

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

const toHex = ([r, g, b]: [number, number, number]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Luminância relativa (WCAG 2) de `#rrggbb`. */
export function relativeLuminance(hex: string): number {
  const channel = (offset: number) => {
    const v = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Razão de contraste (WCAG 2) entre duas cores `#rrggbb`. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Cor do matiz/tom: busca a luminosidade HSL que dá a luminância alvo. */
export function colorFor(hue: number, tone: MapColorTone): string {
  let lo = 5;
  let hi = 95;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (relativeLuminance(toHex(hslToRgb(hue, tone.saturation, mid))) < tone.luminance) lo = mid;
    else hi = mid;
  }
  return toHex(hslToRgb(hue, tone.saturation, (lo + hi) / 2));
}

export interface MapColorGroup {
  id: string;
  label: string;
  colors: readonly string[];
}

/** Grupos exibidos no seletor: um por tom (colunas = matiz) e as cores clássicas. */
export const MAP_COLOR_GROUPS: readonly MapColorGroup[] = [
  ...MAP_COLOR_TONES.map((tone) => ({ id: tone.id, label: tone.label, colors: MAP_HUES.map((hue) => colorFor(hue, tone)) })),
  { id: 'classic', label: 'Clássicas', colors: TEAM_PALETTE },
];

/** Todas as cores que um líder pode escolher (sem repetição). */
export const MAP_COLOR_CHOICES: readonly string[] = [...new Set(MAP_COLOR_GROUPS.flatMap((group) => group.colors))];

export function isMapColorChoice(color: string): boolean {
  return MAP_COLOR_CHOICES.includes(color.toLowerCase());
}
