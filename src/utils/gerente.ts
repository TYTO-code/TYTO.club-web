import type { AlertLevel, GerentePanel, GerenteScope, ProjectState } from '../types/gerente';

/*
 * Lógica pura do painel do gerente: filtros, rótulos e datas. Não decide acesso: a API só manda
 * o que a pessoa pode ver, e aqui só se escolhe o que mostrar dentro disso.
 */

export interface GerenteFilters {
  realm: string;
  projectId: string;
  level: '' | 'atencao' | 'alerta' | 'risco' | 'alertas';
}

export const EMPTY_FILTERS: GerenteFilters = { realm: '', projectId: '', level: '' };

const LEVEL_RANK: Record<AlertLevel, number> = { ok: 0, atencao: 1, alerta: 2, risco: 3 };

export function filterPanel(panel: GerentePanel, filters: GerenteFilters): GerentePanel {
  const byRealm = (realm: string | null) => !filters.realm || realm === filters.realm;
  const projetos = panel.projetos.filter(
    (p) => byRealm(p.realm) && (!filters.projectId || p.projectId === filters.projectId)
  );
  const pessoas = panel.pessoas.filter((p) => {
    if (!byRealm(p.realm)) return false;
    if (filters.projectId && !p.projectIds.includes(filters.projectId)) return false;
    if (filters.level === 'alertas') return LEVEL_RANK[p.level] >= LEVEL_RANK.alerta;
    return !filters.level || p.level === filters.level;
  });
  const projetosFiltrados = filters.level
    ? projetos.filter((p) => p.health.state === 'parado' || p.health.state === 'atencao')
    : projetos;
  return { ...panel, projetos: projetosFiltrados, pessoas };
}

export function realmOptions(panel: GerentePanel): string[] {
  const realms = new Set<string>();
  for (const p of panel.projetos) if (p.realm) realms.add(p.realm);
  for (const p of panel.pessoas) if (p.realm) realms.add(p.realm);
  return [...realms].sort();
}

export const STATE_LABEL: Record<ProjectState, string> = {
  ok: 'Em dia',
  atencao: 'Atenção',
  parado: 'Parado',
  sem_tasks: 'Sem tasks',
  inativo: 'Pausado',
};

export const LEVEL_LABEL: Record<AlertLevel, string> = {
  ok: 'Ok',
  atencao: 'Atenção',
  alerta: 'Alerta',
  risco: 'Risco',
};

export function scopeLabel(scope: GerenteScope): string {
  switch (scope.kind) {
    case 'global':
      return 'Todos os reinos';
    case 'realm':
      return `Reino ${scope.realm}`;
    case 'projects':
      return scope.projectIds.length === 1 ? 'Seu projeto' : `Seus ${scope.projectIds.length} projetos`;
    default:
      return 'Suas tasks';
  }
}

/** "há 3 h", "há 2 dias", "agora". */
export function formatSince(ms: number | null, now: number): string {
  if (ms === null) return 'nunca';
  const minutes = Math.max(0, Math.floor((now - ms) / 60_000));
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return `há ${days} dia${days === 1 ? '' : 's'}`;
}

export function formatDate(ms: number | null | undefined): string {
  if (!ms) return 'sem prazo';
  return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Texto puro do painel, para colar onde quiser (mesmo espírito do resumo semanal). */
export function panelAsText(panel: GerentePanel, now: number): string {
  const lines = [`Gerente dos projetos — ${scopeLabel(panel.scope)} — sincronizado ${formatSince(panel.lastSyncAt, now)}`];
  for (const p of panel.projetos) {
    const h = p.health;
    lines.push(
      p.acesso === 'completo'
        ? `- ${p.title}: ${STATE_LABEL[h.state]} | abertas ${h.open ?? 0}, atrasadas ${h.overdue ?? 0}, concluídas na semana ${h.doneThisWeek ?? 0}`
        : `- ${p.title}: ${STATE_LABEL[h.state]}`
    );
  }
  if (panel.pessoas.length > 0) {
    lines.push('Pessoas em atenção:');
    for (const p of panel.pessoas) lines.push(`- ${p.nome}: ${p.days} dias (${LEVEL_LABEL[p.level]})`);
  }
  return lines.join('\n');
}
