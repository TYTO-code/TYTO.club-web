import { describe, expect, it } from 'vitest';
import type { HeroTrail } from '../types/heroTrails';
import { SKILL_TREE_LAYOUT, skillPoints, skillTreeNodes, stageChecked } from './skillTree';

const tx = (pt: string) => ({ pt, en: pt, es: pt });
const IDS = ['mundo', 'chamado', 'mentor', 'travessia', 'aliados', 'aproximacao', 'provacao', 'suprema', 'conquista', 'retorno', 'ressurreicao', 'mestre'];
const trail: HeroTrail = {
  id: 'web',
  title: tx('Web'),
  description: tx('d'),
  references: [],
  stages: IDS.map((id) => ({ id, title: tx(id), description: tx(id), tasks: [1, 2, 3].map((i) => ({ id: `${id}-${i}`, text: tx('t') })) })),
};

describe('árvore de habilidades', () => {
  it('as 12 etapas têm posição única dentro da caixa e pai existente', () => {
    const nodes = skillTreeNodes(trail.stages);
    expect(nodes).toHaveLength(12);
    expect(new Set(nodes.map((n) => `${n.x},${n.y}`)).size).toBe(12);
    for (const n of nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(100);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(100);
      if (n.parent) expect(IDS).toContain(n.parent);
    }
    expect(Object.keys(SKILL_TREE_LAYOUT).sort()).toEqual([...IDS].sort());
  });

  it('etapa desconhecida vai para o topo ligada à raiz; sem a raiz fica solta', () => {
    const nodes = skillTreeNodes([{ id: 'mundo' }, { id: 'nova' }]);
    expect(nodes.find((n) => n.stageId === 'nova')).toMatchObject({ y: 4, parent: 'mundo' });
    expect(skillTreeNodes([{ id: 'nova' }])[0].parent).toBeNull();
  });

  it('pai ausente da trilha liga à raiz', () => {
    const nodes = skillTreeNodes([{ id: 'mundo' }, { id: 'mentor' }]);
    expect(nodes.find((n) => n.stageId === 'mentor')?.parent).toBe('mundo');
  });

  it('conta pontos e itens da etapa ignorando ids de fora', () => {
    const progress = { trailId: 'web', approvedStages: 0, totalStages: 12, openStageId: null, checked: ['mundo-1', 'mundo-2', 'x-9'], stages: [] };
    expect(skillPoints(trail, progress)).toEqual({ done: 2, total: 36 });
    expect(skillPoints(trail, undefined)).toEqual({ done: 0, total: 36 });
    expect(stageChecked(trail.stages[0], progress)).toBe(2);
  });
});
