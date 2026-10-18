import { describe, expect, it } from 'vitest';
import { calculateIPTScores } from './ipt';
import type { ProjectStatsWithId } from '../services/projectService';

const project = (over: Partial<ProjectStatsWithId> = {}): ProjectStatsWithId => ({ id: 'p1', title: 'P1', ...over } as ProjectStatsWithId);

describe('calculateIPTScores', () => {
  it('projeto sem nenhuma métrica de negócio registrada tem IPT 0, não um valor inflado', () => {
    const [result] = calculateIPTScores([project()]);
    expect(result.ipt).toBe(0);
  });

  it('CAC/burn nunca registrados não pontuam como o melhor caso possível (bug: ausente virava 100)', () => {
    const [comCacAlto, comCacZero, semDado] = calculateIPTScores([
      project({ id: 'cac-alto', cac: 1000 }),
      project({ id: 'cac-zero', cac: 0 }),
      project({ id: 'sem-dado' }),
    ]);
    void comCacAlto;
    // CAC = 0 de verdade é o melhor caso (pontua 100); nunca gravado pontua 0, não 100.
    expect(comCacZero.breakdown.cacLtvScore).toBeGreaterThan(semDado.breakdown.cacLtvScore);
    expect(semDado.ipt).toBe(0);
  });
});
