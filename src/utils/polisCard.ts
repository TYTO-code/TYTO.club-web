import type { CommunityEvent } from '../types/communityEvent';

/**
 * Resumo dos eventos de uma Pólis para o cartão do mapa. Datas em `yyyy-mm-dd` (comparadas como texto, como
 * no resto do site). "Em andamento" = hoje está entre início e fim; "próximo" = ainda não começou.
 */
export interface PolisEventSummary {
  ongoing: CommunityEvent[];
  upcoming: CommunityEvent[];
  /** O que mostrar em destaque: o evento em andamento mais próximo de acabar, senão o próximo a começar. */
  highlight: CommunityEvent | null;
}

export function summarizePolisEvents(events: CommunityEvent[], polisId: string, today: string): PolisEventSummary {
  const mine = events.filter((event) => event.scope === 'polis' && event.polisId === polisId && event.endDate >= today);
  const ongoing = mine.filter((event) => event.startDate <= today).sort((a, b) => a.endDate.localeCompare(b.endDate));
  const upcoming = mine.filter((event) => event.startDate > today).sort((a, b) => a.startDate.localeCompare(b.startDate));
  return { ongoing, upcoming, highlight: ongoing[0] ?? upcoming[0] ?? null };
}

/** `2026-10-10` → "10/10/2026" (sem passar por Date, para não deslocar por fuso). */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

export function pluralize(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** O líder de cada projeto (o primeiro `leader` dos `members`); projeto sem líder fica de fora. */
export function projectLeaders(projects: Array<{ members?: Record<string, string> }>): string[] {
  return projects.flatMap((project) => {
    const leader = Object.entries(project.members ?? {}).find(([, role]) => role === 'leader')?.[0];
    return leader ? [leader] : [];
  });
}

/** Projetos de uma Pólis = os cujo líder pertence a ela (território derivado; docs/EMPRESAS.md Art. 7º §1º). */
export function countProjectsOfPolis(leaders: string[], uidsInPolis: ReadonlySet<string>): number {
  return leaders.filter((uid) => uidsInPolis.has(uid)).length;
}

/** Divide em blocos (o `in` do Firestore aceita até 30 valores). */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
