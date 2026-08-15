import type { BalancePoint } from '../hooks/useMemberStatement';

export interface ForecastPoint {
  daysFromNow: number;
  projectedBalance: number;
}

export type CashFlowTrend = 'crescimento' | 'queda' | 'estavel';

export interface CashFlowForecast {
  dailyNetRate: number;
  windowDays: number;
  projections: ForecastPoint[];
  trend: CashFlowTrend;
}

const PROJECTION_HORIZONS_DAYS = [30, 60, 90];
const TREND_STABLE_THRESHOLD_PER_DAY = 1;

/**
 * Propensão futura — projeção linear simples a partir do ritmo médio de
 * fluxo de caixa dos últimos `windowDays`. Não é machine learning nem uma
 * promessa: é "se o seu ritmo recente continuar, é isso que dá" — sem
 * infraestrutura de forecast neste repo (sem backend, sem histórico
 * agregado da comunidade), essa é a extrapolação mais honesta que dá pra
 * fazer só com o próprio histórico do membro. Deliberadamente NÃO limita o
 * resultado a zero — um ritmo negativo que projeta saldo negativo é
 * exatamente o sinal que `SuspensionRiskBanner` já usa pra alertar.
 */
export function computeCashFlowForecast(points: BalancePoint[], windowDays = 30): CashFlowForecast {
  const withDates = points.filter((p): p is { date: Date; balance: number } => p.date !== null);
  if (withDates.length === 0) {
    return { dailyNetRate: 0, windowDays, projections: [], trend: 'estavel' };
  }

  const currentBalance = points[points.length - 1]?.balance ?? 0;
  const now = withDates[withDates.length - 1].date.getTime();
  const windowStart = now - windowDays * 24 * 60 * 60 * 1000;

  const anchor = withDates.find((p) => p.date.getTime() >= windowStart) ?? withDates[0];
  const elapsedDays = Math.max(1, (now - anchor.date.getTime()) / (24 * 60 * 60 * 1000));
  const dailyNetRate = (currentBalance - anchor.balance) / elapsedDays;

  const projections = PROJECTION_HORIZONS_DAYS.map((daysFromNow) => ({
    daysFromNow,
    projectedBalance: Math.round(currentBalance + dailyNetRate * daysFromNow),
  }));

  const trend: CashFlowTrend =
    Math.abs(dailyNetRate) < TREND_STABLE_THRESHOLD_PER_DAY ? 'estavel' : dailyNetRate > 0 ? 'crescimento' : 'queda';

  return { dailyNetRate, windowDays, projections, trend };
}
