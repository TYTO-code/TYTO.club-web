/*
 * Figura do avatar estilo Habbo, no formato do Habbo: partes separadas por ponto, cada uma
 * `tipo-peça-cor` (`hd-1-2.hr-1-2.ch-1-5.lg-1-6.sh-1-3`). Quem decide o que vale (catálogo, patente) é
 * a TYTO.club-API (`/api/habbo/avatar`); aqui só se lê a string com defesa e se monta o desenho.
 */

export const HABBO_FIGURE_TYPES = ['hd', 'hr', 'ha', 'ch', 'lg', 'sh'] as const;
export type HabboFigureType = (typeof HABBO_FIGURE_TYPES)[number];

export interface HabboFigurePart {
  part: number;
  color: number;
}
export type HabboFigure = Partial<Record<HabboFigureType, HabboFigurePart>>;

/** Mesmo padrão da API (só itens livres). */
export const DEFAULT_HABBO_FIGURE = 'hd-1-2.hr-1-2.ch-1-5.lg-1-6.sh-1-3';

const PART_PATTERN = /^([a-z]{2})-(\d{1,3})-(\d{1,3})$/;
const isType = (value: string): value is HabboFigureType => (HABBO_FIGURE_TYPES as readonly string[]).includes(value);

/** Lê a string sem confiar: formato errado ou tipo repetido devolve null (o site usa o padrão). */
export function parseHabboFigure(raw: unknown): HabboFigure | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 80) return null;
  const figure: HabboFigure = {};
  for (const chunk of raw.split('.')) {
    const match = PART_PATTERN.exec(chunk);
    if (!match) return null;
    const [, type = '', part = '', color = ''] = match;
    if (!isType(type) || figure[type]) return null;
    figure[type] = { part: Number(part), color: Number(color) };
  }
  return figure;
}

/** Forma canônica: sempre na ordem de `HABBO_FIGURE_TYPES`. */
export function serializeHabboFigure(figure: HabboFigure): string {
  return HABBO_FIGURE_TYPES.flatMap((type) => {
    const entry = figure[type];
    return entry ? [`${type}-${entry.part}-${entry.color}`] : [];
  }).join('.');
}

/** Troca (ou tira, com `null`) a peça de um tipo. */
export function withPart(figure: HabboFigure, type: HabboFigureType, entry: HabboFigurePart | null): HabboFigure {
  const next = { ...figure };
  if (entry) next[type] = entry;
  else delete next[type];
  return next;
}
