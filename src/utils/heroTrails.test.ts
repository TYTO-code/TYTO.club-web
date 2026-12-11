import { describe, expect, it } from 'vitest';
import type { HeroTrail, HeroTrailProgress } from '../types/heroTrails';
import { canCompleteStage, isEvidenceUrl, safeHttpsUrl, stageStatus, textOf, trailPercent } from './heroTrails';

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

  it('status padrão: primeira aberta, resto travado', () => {
    expect(stageStatus(undefined, 'chamado', 0)).toBe('open');
    expect(stageStatus(undefined, 'travessia', 1)).toBe('locked');
    expect(stageStatus(progress({ stages: [{ stageId: 'chamado', status: 'approved', evidenceUrl: null, note: null }] }), 'chamado', 0)).toBe('approved');
  });

  it('só envia etapa aberta (ou recusada) com tudo marcado', () => {
    expect(canCompleteStage(trail, progress({ checked: ['w-1-1'] }), 'chamado')).toBe(false);
    expect(canCompleteStage(trail, progress({ checked: ['w-1-1', 'w-1-2'] }), 'chamado')).toBe(true);
    expect(canCompleteStage(trail, progress({ checked: ['w-2-1', 'w-2-2'] }), 'travessia')).toBe(false);
    const done = progress({ checked: ['w-1-1', 'w-1-2'], stages: [{ stageId: 'chamado', status: 'approved', evidenceUrl: null, note: null }] });
    expect(canCompleteStage(trail, done, 'chamado')).toBe(false);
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
