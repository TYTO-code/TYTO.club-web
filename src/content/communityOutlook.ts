/** Textos do painel "Rumo da TYTO", em pt, en e es. Só texto: a lógica fica em `src/utils/communityOutlook.ts`. */
import type { Locale } from '../hooks/useTranslation';

export interface CommunityOutlookContent {
  title: string;
  intro: string;
  refresh: string;
  loading: string;
  loadError: string;
  series: Record<'novos_membros' | 'missoes_pagas' | 'dracmas_emitidos', string>;
  nextWeeks: (weeks: number) => string;
  range: (low: string, high: string) => string;
  expected: (value: string) => string;
  insufficient: string;
  history: string;
  accuracy: (inside: number, tested: number) => string;
  accuracyNone: string;
  error: (pct: number) => string;
  footnote: string;
}

export const COMMUNITY_OUTLOOK_CONTENT: Record<Locale, CommunityOutlookContent> = {
  pt: {
    title: 'Rumo da TYTO',
    intro: 'O que o ritmo recente indica para as próximas semanas. É uma faixa, não uma promessa: sem histórico suficiente, não há previsão.',
    refresh: 'Atualizar',
    loading: 'Carregando...',
    loadError: 'Não foi possível carregar o Rumo da TYTO.',
    series: { novos_membros: 'Membros novos', missoes_pagas: 'Missões pagas', dracmas_emitidos: 'Dracmas emitidos' },
    nextWeeks: (weeks) => `Próximas ${weeks} semanas`,
    range: (low, high) => `entre ${low} e ${high}`,
    expected: (value) => `ritmo atual: ${value}`,
    insufficient: 'Dados insuficientes: precisa de 8 semanas de histórico, ao menos 4 com atividade.',
    history: 'Últimas semanas completas',
    accuracy: (inside, tested) => `Nas últimas ${tested} semanas, a faixa acertou ${inside}.`,
    accuracyNone: 'Ainda sem semanas para conferir o acerto.',
    error: (pct) => `Erro médio da estimativa central: ${pct}%.`,
    footnote: 'Só números agregados da comunidade, nada por pessoa. Atualiza a cada 6 horas.',
  },
  en: {
    title: 'TYTO outlook',
    intro: 'What the recent pace suggests for the coming weeks. It is a range, not a promise: without enough history there is no forecast.',
    refresh: 'Refresh',
    loading: 'Loading...',
    loadError: 'Could not load the TYTO outlook.',
    series: { novos_membros: 'New members', missoes_pagas: 'Missions paid', dracmas_emitidos: 'Dracmas issued' },
    nextWeeks: (weeks) => `Next ${weeks} weeks`,
    range: (low, high) => `between ${low} and ${high}`,
    expected: (value) => `current pace: ${value}`,
    insufficient: 'Not enough data: needs 8 weeks of history, at least 4 with activity.',
    history: 'Last full weeks',
    accuracy: (inside, tested) => `Over the last ${tested} weeks, the range was right ${inside} times.`,
    accuracyNone: 'No weeks yet to check accuracy.',
    error: (pct) => `Average error of the central estimate: ${pct}%.`,
    footnote: 'Community-wide totals only, nothing per person. Refreshes every 6 hours.',
  },
  es: {
    title: 'Rumbo de TYTO',
    intro: 'Lo que indica el ritmo reciente para las próximas semanas. Es un rango, no una promesa: sin historial suficiente, no hay previsión.',
    refresh: 'Actualizar',
    loading: 'Cargando...',
    loadError: 'No se pudo cargar el Rumbo de TYTO.',
    series: { novos_membros: 'Miembros nuevos', missoes_pagas: 'Misiones pagadas', dracmas_emitidos: 'Dracmas emitidos' },
    nextWeeks: (weeks) => `Próximas ${weeks} semanas`,
    range: (low, high) => `entre ${low} y ${high}`,
    expected: (value) => `ritmo actual: ${value}`,
    insufficient: 'Datos insuficientes: necesita 8 semanas de historial, al menos 4 con actividad.',
    history: 'Últimas semanas completas',
    accuracy: (inside, tested) => `En las últimas ${tested} semanas, el rango acertó ${inside}.`,
    accuracyNone: 'Aún no hay semanas para comprobar el acierto.',
    error: (pct) => `Error medio de la estimación central: ${pct}%.`,
    footnote: 'Solo totales agregados de la comunidad, nada por persona. Se actualiza cada 6 horas.',
  },
};
