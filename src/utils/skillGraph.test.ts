import { describe, expect, it } from 'vitest';
import type { HeroSkill, HeroSkillBranch } from '../types/heroTrails';
import { GRAPH, labelLines, shortLabel, skillGraphLayout } from './skillGraph';

const tx = (s: string) => ({ pt: s, en: s, es: s });
const branches: HeroSkillBranch[] = [
  { id: 'a', title: tx('A') },
  { id: 'b', title: tx('B') },
  { id: 'c', title: tx('C') },
];
const sk = (id: string, branch: string, parent: string | null): HeroSkill => ({ id, branch, parent, name: tx(id) });
const skills = [
  sk('a1', 'a', null), sk('a2', 'a', 'a1'), sk('a3', 'a', 'a1'), sk('a4', 'a', 'a2'),
  sk('b1', 'b', null), sk('b2', 'b', 'b1'),
  sk('c1', 'c', null), sk('c2', 'c', null),
];

describe('layout da árvore de habilidades', () => {
  const layout = skillGraphLayout(branches, skills);

  it('posiciona todos os nós, uma aresta por nó, sem sobreposição', () => {
    expect(layout.nodes).toHaveLength(skills.length);
    expect(layout.edges).toHaveLength(skills.length);
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i]!, b = layout.nodes[j]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} x ${b.id}`).toBeGreaterThan(GRAPH.nodeR * 2);
      }
    }
  });

  it('tudo cabe na caixa e o filho fica acima do pai', () => {
    const byId = new Map(layout.nodes.map((n) => [n.id, n]));
    for (const n of layout.nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(layout.width);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeLessThanOrEqual(layout.height);
    }
    for (const s of skills) if (s.parent) expect(byId.get(s.id)!.y).toBeLessThan(byId.get(s.parent)!.y);
  });

  it('um centro por ramo', () => {
    expect(layout.clusters.map((c) => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('catálogo vazio não quebra', () => {
    expect(skillGraphLayout([], []).nodes).toEqual([]);
  });

  it('pai ausente vira raiz do ramo', () => {
    expect(skillGraphLayout(branches, [sk('x', 'a', 'nao-existe')]).nodes).toHaveLength(1);
  });
});

describe('rótulos', () => {
  it('encurta e quebra em até três linhas', () => {
    expect(shortLabel('curto')).toBe('curto');
    expect(shortLabel('x'.repeat(40)).length).toBe(22);
    expect(labelLines('Pull requests and code review').length).toBeLessThanOrEqual(3);
    expect(labelLines('Git')).toEqual(['Git']);
  });
});
