import { describe, expect, it } from 'vitest';
import { filterMissions, parseRepairReport, summarizeReport } from './missionPoolRepair';

describe('reparo do pool de missão', () => {
  it('lê a simulação de forma defensiva', () => {
    const report = parseRepairReport({ missionId: 'm1', title: 'Criar menu', canRepair: true, rewardDracmas: 500, problems: ['x', 3] });
    expect(report.canRepair).toBe(true);
    expect(report.problems).toEqual(['x']);
    expect(report.creatorBalance).toBeNull();
    expect(parseRepairReport(null).canRepair).toBe(false);
  });

  it('filtra por título sem acento nem caixa e ordena', () => {
    const rows = [
      { id: '2', title: 'Criar MENU do jogo', rewardDracmas: 500, rewardXp: 50 },
      { id: '1', title: 'Ação de teste', rewardDracmas: 1, rewardXp: 0 },
    ];
    expect(filterMissions(rows, 'menu').map((r) => r.id)).toEqual(['2']);
    expect(filterMissions(rows, 'acao').map((r) => r.id)).toEqual(['1']);
    expect(filterMissions(rows, '').map((r) => r.id)).toEqual(['1', '2']);
  });

  it('resume a simulação', () => {
    const lines = summarizeReport(parseRepairReport({ rewardDracmas: 500, rewardXp: 50, creatorBalance: 700 }));
    expect(lines).toContain('Sem lastro no Ledger.');
    expect(lines).toContain('Saldo do criador: 700 Ð.');
  });
});
