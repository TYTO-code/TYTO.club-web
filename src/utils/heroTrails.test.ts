import { describe, expect, it } from 'vitest';
import type { HeroTrail, HeroTrailProgress } from '../types/heroTrails';
import { canCompleteStage, isEvidenceUrl, nextStage, safeHttpsUrl, stageStatus, textOf, trailPercent } from './heroTrails';

const tx = (pt: string) => ({ pt, en: `${pt}-en`, es: '' });
const trail: HeroTrail = {
  id: 'web',
  title: tx('Web'),
  description: tx('d'),
  references: [],
  stages: [
    { id: 'chamado', title: tx('A'), description: tx('a'), tasks: [{ id: 'w-1-1', text: tx('x') }, { id: 'w-1-2', text: tx('y') }] },
    { id: 'travessia', title: tx('B'), description: tx('b'), tasks: [{ id: 'w-2-1', text: tx('z') }, { id: 'w-2-2', text: tx('k') }] },
  ],
};
const progress = (over: Partial<HeroTrailProgress>): HeroTrailProgress => ({
  trailId: 'web',
  approvedStages: 0,
  totalStages: 2,
  openStageId: 'chamado',
  checked: [],
  stages: [],
  ...over,
});

describe('trilhas do herói (site)', () => {
  it('textOf escolhe o idioma e cai para o português', () => {
    expect(textOf(tx('Olá'), 'en')).toBe('Olá-en');
    expect(textOf(tx('Olá'), 'es')).toBe('Olá');
    expect(textOf(undefined, 'pt')).toBe('');
  });

  it('percentual conta só itens da trilha', () => {
    expect(trailPercent(trail, undefined)).toBe(0);
    expect(trailPercent(trail, progress({ checked: ['w-1-1', 'outra'] }))).toBe(25);
  });

  it('status padrão: todas abertas, nenhuma bloqueada', () => {
    expect(stageStatus(undefined, 'chamado')).toBe('open');
    expect(stageStatus(undefined, 'travessia')).toBe('open'); // nenhuma etapa é bloqueada
    expect(stageStatus(progress({ stages: [{ stageId: 'chamado', status: 'approved', evidenceUrl: null, note: null }] }), 'chamado')).toBe('approved');
  });

  it('só conclui etapa aberta com tudo marcado, em qualquer ordem', () => {
    expect(canCompleteStage(trail, progress({ checked: ['w-1-1'] }), 'chamado')).toBe(false);
    expect(canCompleteStage(trail, progress({ checked: ['w-1-1', 'w-1-2'] }), 'chamado')).toBe(true);
    expect(canCompleteStage(trail, progress({ checked: ['w-2-1', 'w-2-2'] }), 'travessia')).toBe(true);
    expect(canCompleteStage(trail, progress({ checked: ['w-2-1'] }), 'travessia')).toBe(false);
    const done = progress({ checked: ['w-1-1', 'w-1-2'], stages: [{ stageId: 'chamado', status: 'approved', evidenceUrl: null, note: null }] });
    expect(canCompleteStage(trail, done, 'chamado')).toBe(false);
  });

  it('nextStage: primeira não concluída', () => {
    expect(nextStage(trail, undefined)?.id).toBe('chamado');
    const p = progress({ stages: [{ stageId: 'chamado', status: 'approved', evidenceUrl: null, note: null }] });
    expect(nextStage(trail, p)?.id).toBe('travessia');
    const all = progress({ stages: trail.stages.map((s) => ({ stageId: s.id, status: 'approved' as const, evidenceUrl: null, note: null })) });
    expect(nextStage(trail, all)).toBeUndefined();
  });

  it('link de evidência: só https com domínio', () => {
    expect(isEvidenceUrl('https://github.com/a/b')).toBe(true);
    expect(isEvidenceUrl('http://github.com')).toBe(false);
    expect(isEvidenceUrl('javascript:alert(1)')).toBe(false);
    expect(isEvidenceUrl('https://u:p@x.com')).toBe(false);
    expect(safeHttpsUrl('javascript:x')).toBeNull();
    expect(safeHttpsUrl(' https://x.com/a ')).toBe('https://x.com/a');
  });
});
