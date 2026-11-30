import { describe, expect, it } from 'vitest';
import type { GerentePanel } from '../types/gerente';
import { EMPTY_FILTERS, filterPanel, formatSince, panelAsText, realmOptions, scopeLabel } from './gerente';

const panel: GerentePanel = {
  scope: { kind: 'global' },
  lastSyncAt: 1_000,
  projetos: [
    { projectId: 'alpha', title: 'Alpha', realm: 'BR', status: 'active', acesso: 'completo', health: { state: 'parado', open: 3, overdue: 1, doneThisWeek: 0 } },
    { projectId: 'atlas', title: 'Atlas', realm: 'MA', status: 'active', acesso: 'completo', health: { state: 'ok', open: 1, overdue: 0, doneThisWeek: 2 } },
    { projectId: 'beta', title: 'Beta', realm: 'BR', status: 'active', acesso: 'resumo', health: { state: 'ok' } },
  ],
  pessoas: [
    { uid: 'ana', nome: 'Ana', realm: 'BR', days: 9, level: 'alerta', projectIds: ['alpha'], openTasks: 2, oldestTask: { name: 'T', url: 'u', dueAt: null } },
    { uid: 'mo', nome: 'Mo', realm: 'MA', days: 4, level: 'atencao', projectIds: ['atlas'], openTasks: 1, oldestTask: { name: 'T', url: 'u', dueAt: null } },
  ],
  missoesAbandonadas: [],
  minhasTasks: [],
  semVinculo: [],
};

describe('filtros do painel do gerente', () => {
  it('por reino filtra projetos e pessoas', () => {
    const p = filterPanel(panel, { ...EMPTY_FILTERS, realm: 'MA' });
    expect(p.projetos.map((x) => x.projectId)).toEqual(['atlas']);
    expect(p.pessoas.map((x) => x.uid)).toEqual(['mo']);
  });

  it('por projeto', () => {
    const p = filterPanel(panel, { ...EMPTY_FILTERS, projectId: 'alpha' });
    expect(p.projetos.map((x) => x.projectId)).toEqual(['alpha']);
    expect(p.pessoas.map((x) => x.uid)).toEqual(['ana']);
  });

  it('nível "alertas" mostra alerta e risco, e só projetos que pedem atenção', () => {
    const p = filterPanel(panel, { ...EMPTY_FILTERS, level: 'alertas' });
    expect(p.pessoas.map((x) => x.uid)).toEqual(['ana']);
    expect(p.projetos.map((x) => x.projectId)).toEqual(['alpha']);
  });

  it('reinos disponíveis vêm do que a API mandou', () => {
    expect(realmOptions(panel)).toEqual(['BR', 'MA']);
  });
});

describe('rótulos e texto', () => {
  it('escopo', () => {
    expect(scopeLabel({ kind: 'realm', realm: 'BR' })).toBe('Reino BR');
    expect(scopeLabel({ kind: 'projects', projectIds: ['a'] })).toBe('Seu projeto');
  });

  it('tempo desde a sincronização', () => {
    expect(formatSince(null, 0)).toBe('nunca');
    expect(formatSince(0, 30_000)).toBe('agora');
    expect(formatSince(0, 3 * 3_600_000)).toBe('há 3 h');
    expect(formatSince(0, 49 * 3_600_000)).toBe('há 2 dias');
  });

  it('texto puro não mostra números de projeto em resumo público', () => {
    const text = panelAsText(panel, 2_000);
    expect(text).toContain('Alpha: Parado | abertas 3');
    expect(text).toContain('- Beta: Em dia');
    expect(text).not.toContain('Beta: Em dia |');
    expect(text).toContain('Ana: 9 dias (Alerta)');
  });
});
