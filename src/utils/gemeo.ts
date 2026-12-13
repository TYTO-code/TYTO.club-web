import type { GemeoMetrics, LeaderProject, MyGemeo } from '../types/gemeo';

/*
 * "Meu gêmeo": só formatação e leitura da resposta. Cálculo, acesso e "dados insuficientes" são
 * decididos pela TYTO.club-API; o site nunca recalcula nem infere nada.
 */

export function formatHours(hours: number | null): string {
  if (hours === null) return '—';
  if (hours < 1) return '< 1 h';
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${Math.round(hours / 24)} dias`;
}

export function weeklyTotal(m: Pick<GemeoMetrics, 'entregasPorSemana'>): number {
  return m.entregasPorSemana.reduce((a, b) => a + b, 0);
}

/** Quantas tarefas concluídas ainda faltam para o gêmeo mostrar previsão. */
export function missingForForecast(g: Pick<MyGemeo, 'minimoTarefas'> & { gemeo: Pick<GemeoMetrics, 'tarefasConcluidasNaAmostra'> }): number {
  return Math.max(0, g.minimoTarefas - g.gemeo.tarefasConcluidasNaAmostra);
}

export function parseMyGemeo(raw: unknown): MyGemeo | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Partial<MyGemeo>;
  const g = r.gemeo;
  if (!r.aviso || typeof r.minimoTarefas !== 'number' || !g || !Array.isArray(g.entregasPorSemana)) return null;
  return r as MyGemeo;
}

export function parseLeaderProjects(raw: unknown): LeaderProject[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is LeaderProject =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as LeaderProject).projeto?.id === 'string' &&
      typeof (item as LeaderProject).atrasadas === 'number'
  );
}
