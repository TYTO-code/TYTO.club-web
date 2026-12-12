import { describe, expect, it } from 'vitest';
import { MAP, orderedTrails, skillMapLayout } from './skillMap';

const tx = (s: string) => ({ pt: s, en: s, es: s });
const trail = (id: string, n: number) => ({ id, skillBranches: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, title: tx(`${id}${i}`) })) });
const all = [trail('infra', 8), trail('web', 10), trail('seguranca', 10), trail('mobile', 9), trail('ia', 9), trail('dados', 9)];

describe('mapa geral das trilhas', () => {
  const layout = skillMapLayout(all);

  it('ordena as trilhas e põe as desconhecidas no fim', () => {
    expect(orderedTrails([{ id: 'x' }, { id: 'web' }, { id: 'seguranca' }]).map((t) => t.id)).toEqual(['seguranca', 'web', 'x']);
  });

  it('um nó por trilha e por ramo, tudo dentro da caixa', () => {
    expect(layout.trails).toHaveLength(6);
    expect(layout.branches).toHaveLength(55);
    for (const n of [...layout.trails, ...layout.branches]) {
      expect(n.x).toBeGreaterThan(0);
      expect(n.x).toBeLessThan(MAP.width);
      expect(n.y).toBeGreaterThan(0);
      expect(n.y).toBeLessThan(MAP.height);
    }
  });

  it('nenhum ramo encosta em outro nó', () => {
    const nodes = [
      ...layout.trails.map((t) => ({ id: t.trailId, x: t.x, y: t.y, r: MAP.trailR })),
      ...layout.branches.map((b) => ({ id: `${b.trailId}/${b.branchId}`, x: b.x, y: b.y, r: MAP.branchR })),
    ];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]!, b = nodes[j]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} x ${b.id}`).toBeGreaterThan(a.r + b.r);
      }
    }
  });

  it('trilha sem ramos some do mapa e lista vazia não quebra', () => {
    expect(skillMapLayout([{ id: 'web', skillBranches: [] }]).trails).toEqual([]);
    expect(skillMapLayout([]).branches).toEqual([]);
  });
});
