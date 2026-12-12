import { describe, expect, it } from 'vitest';
import { HUB, skillHubLayout } from './skillHub';

const br = (id: string) => ({ id, title: { pt: id, en: id, es: id } });

describe('skillHubLayout', () => {
  it('põe o primeiro ramo no topo e todos à mesma distância do centro', () => {
    const nodes = skillHubLayout([br('a'), br('b'), br('c'), br('d')]);
    expect(nodes[0]!.x).toBeCloseTo(HUB.cx);
    expect(nodes[0]!.y).toBeCloseTo(HUB.cy - HUB.ring);
    for (const n of nodes) expect(Math.hypot(n.x - HUB.cx, n.y - HUB.cy)).toBeCloseTo(HUB.ring);
  });
  it('lida com lista vazia', () => {
    expect(skillHubLayout([])).toEqual([]);
  });
});
