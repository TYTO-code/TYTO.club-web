/*
 * "Rumo da TYTO" — só apresentação. A projeção, o histórico mínimo e o retroteste são calculados na
 * TYTO.club-API (`/api/community-outlook`, `src/domain/communityOutlook.ts` lá). Aqui ficam a leitura
 * defensiva da resposta e o texto de acerto do retroteste.
 */

export type OutlookSeriesId = 'novos_membros' | 'missoes_pagas' | 'dracmas_emitidos';

export interface OutlookBacktest {
  tested: number;
  inside: number;
  meanErrorPct: number | null;
}

export interface OutlookSeries {
  id: OutlookSeriesId;
  status: 'ok' | 'dados_insuficientes';
  history: number[];
  horizonWeeks: number;
  projection: { low: number; expected: number; high: number } | null;
  backtest: OutlookBacktest | null;
}

export interface CommunityOutlook {
  generatedAt: string;
  horizonWeeks: number;
  weekStarts: string[];
  series: OutlookSeries[];
}

const SERIES_IDS: readonly string[] = ['novos_membros', 'missoes_pagas', 'dracmas_emitidos'];

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Lê a resposta da API sem confiar no formato: série malformada é descartada, nunca vira zero. */
export function parseOutlook(raw: unknown): CommunityOutlook | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.series)) return null;
  const series: OutlookSeries[] = [];
  for (const item of data.series) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || !SERIES_IDS.includes(s.id)) continue;
    const history = Array.isArray(s.history) ? s.history.map(num).filter((v): v is number => v !== null) : [];
    const p = s.projection as Record<string, unknown> | null | undefined;
    const low = num(p?.low);
    const expected = num(p?.expected);
    const high = num(p?.high);
    const projection =
      s.status === 'ok' && low !== null && expected !== null && high !== null ? { low, expected, high } : null;
    const b = s.backtest as Record<string, unknown> | null | undefined;
    const tested = num(b?.tested);
    const inside = num(b?.inside);
    series.push({
      id: s.id as OutlookSeriesId,
      status: projection ? 'ok' : 'dados_insuficientes',
      history,
      horizonWeeks: num(s.horizonWeeks) ?? 4,
      projection,
      backtest:
        projection && tested !== null && inside !== null
          ? { tested, inside, meanErrorPct: num(b?.meanErrorPct) }
          : null,
    });
  }
  return {
    generatedAt: typeof data.generatedAt === 'string' ? data.generatedAt : '',
    horizonWeeks: num(data.horizonWeeks) ?? 4,
    weekStarts: Array.isArray(data.weekStarts) ? data.weekStarts.filter((w): w is string => typeof w === 'string') : [],
    series,
  };
}

/** Pontos da miniatura (viewBox `width` x `height`) do histórico; vazio se não há o que desenhar. */
export function sparklinePoints(history: readonly number[], width = 160, height = 36): string {
  if (history.length < 2) return '';
  const max = Math.max(...history, 1);
  const step = width / (history.length - 1);
  return history
    .map((value, index) => `${Math.round(index * step * 10) / 10},${Math.round((height - (value / max) * (height - 4) - 2) * 10) / 10}`)
    .join(' ');
}

/** Acerto do retroteste (quantas semanas passadas caíram na faixa), ou null se não houve semana conferida. */
export function backtestHitRate(backtest: OutlookBacktest | null): { inside: number; tested: number } | null {
  if (!backtest || backtest.tested <= 0) return null;
  return { inside: backtest.inside, tested: backtest.tested };
}
