import { bodyViewOf, viewForDirection, type HabboDirection } from './directions';
import { parseHabboFigure, DEFAULT_HABBO_FIGURE, type HabboFigure, type HabboFigureType } from './figure';

/*
 * Qual arquivo desenhar para cada peça e direção. Os sprites saem de `scripts/gerar-habbo-sprites.mjs`
 * em `public/habbo/<versão>/<vista>/<tipo>_<peça>.svg`. Nunca monta caminho com texto livre: só tipo
 * e números já validados pelo parser.
 */

/** Sobe quando um sprite muda de forma incompatível (cache longo do navegador). */
export const HABBO_ASSET_VERSION = 'v2';

/** Quadro do sprite (grade 32 × 60, 1 unidade = 1 pixel). */
export const HABBO_SPRITE_SIZE = { width: 32, height: 60 } as const;

export interface HabboLayer {
  key: string;
  /** `arquivo.svg#grupo`, para `<use href>`. */
  href: string;
}

const file = (view: string, type: HabboFigureType, part: number, group = 'layer') =>
  `/habbo/${HABBO_ASSET_VERSION}/${view}/${type}_${part}.svg#${group}`;

/** Peças que existem como sprite por tipo (a API só aceita ids desta lista). */
const SPRITE_PARTS: Readonly<Record<HabboFigureType, number>> = { hd: 2, hr: 5, ha: 2, ch: 3, lg: 3, sh: 2 };
const hasSprite = (type: HabboFigureType, part: number) => Number.isInteger(part) && part >= 1 && part <= SPRITE_PARTS[type];

/**
 * Camadas de baixo para cima: cabelo de trás, corpo/cabeça, sapato, calça, camisa, cabelo da frente,
 * chapéu. Cabeça, cabelo e chapéu usam a vista da cabeça (5); camisa, calça e sapato usam a do corpo (3).
 */
export function habboLayers(figure: HabboFigure, direction: HabboDirection): { layers: HabboLayer[]; mirror: boolean } {
  const { view, mirror } = viewForDirection(direction);
  const body = bodyViewOf(view);
  const out: HabboLayer[] = [];
  const hr = figure.hr;
  const hat = figure.ha;
  const add = (key: string, type: HabboFigureType, entryView: string, group?: string) => {
    const entry = figure[type];
    if (entry && hasSprite(type, entry.part)) out.push({ key, href: file(entryView, type, entry.part, group) });
  };
  if (hr && hasSprite('hr', hr.part)) out.push({ key: 'hr_back', href: file(view, 'hr', hr.part, 'back') });
  add('hd', 'hd', view);
  add('sh', 'sh', body);
  add('lg', 'lg', body);
  add('ch', 'ch', body);
  if (hr && hasSprite('hr', hr.part)) out.push({ key: 'hr_front', href: file(view, 'hr', hr.part, 'front') });
  if (hat && hasSprite('ha', hat.part)) out.push({ key: 'ha', href: file(view, 'ha', hat.part) });
  return { layers: out, mirror };
}

export interface HabboPaletteColor {
  id: number;
  hex: string;
}
export type HabboPalettes = Record<string, readonly HabboPaletteColor[]>;
export type HabboSetTypes = Partial<Record<HabboFigureType, { palette: string }>>;

/** Variáveis CSS que pintam as camadas (`fill="var(--habbo-hd)"`): o hex vem da paleta do catálogo. */
export function habboColorVars(figure: HabboFigure, palettes: HabboPalettes, setTypes: HabboSetTypes): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [type, entry] of Object.entries(figure) as Array<[HabboFigureType, { part: number; color: number }]>) {
    const palette = setTypes[type]?.palette;
    const hex = palette ? palettes[palette]?.find((color) => color.id === entry.color)?.hex : undefined;
    if (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) vars[`--habbo-${type}`] = hex;
  }
  return vars;
}

/** Figura segura para desenhar: a da API, ou o padrão se vier vazia ou inválida. */
export function figureOrDefault(raw: unknown): HabboFigure {
  return parseHabboFigure(raw) ?? (parseHabboFigure(DEFAULT_HABBO_FIGURE) as HabboFigure);
}
