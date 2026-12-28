import { describe, expect, it } from 'vitest';
import type { HeroSkill, HeroSkillBranch } from '../types/heroTrails';
import { FORCE, TRAIL_NODE_ID, buildSkillForceGraph, fitView, neighborhood, pinNode, releaseNode, settle, tick, zoomAt } from './forceGraph';

const tx = (s: string) => ({ pt: s, en: s, es: s });
const branches: HeroSkillBranch[] = [{ id: 'a', title: tx('A') }, { id: 'b', title: tx('B') }];
const sk = (id: string, branch: string, parent: string | null): HeroSkill => ({ id, branch, parent, name: tx(id) });
const skills = [sk('a1', 'a', null), sk('a2', 'a', 'a1'), sk('a3', 'a', 'a1'), sk('b1', 'b', null), sk('b2', 'b', 'ghost')];

describe('grafo flutuante', () => {
  it('cria trilha, ramos e habilidades, com uma ligação por nó (menos a trilha)', () => {
    const g = buildSkillForceGraph(branches, skills);
    expect(g.nodes).toHaveLength(1 + branches.length + skills.length);
    expect(g.links).toHaveLength(g.nodes.length - 1);
    expect(g.links.find((l) => l.target === 'b2')?.source).toBe('__branch__b'); // pai inexistente cai no ramo
  });

  it('é determinístico e esfria até parar, sem nó sobreposto nem NaN', () => {
    const a = buildSkillForceGraph(branches, skills);
    const b = buildSkillForceGraph(branches, skills);
    settle(a);
    settle(b);
    expect(a.nodes.map((n) => [n.x, n.y])).toEqual(b.nodes.map((n) => [n.x, n.y]));
    expect(a.alpha).toBeLessThanOrEqual(FORCE.alphaMin);
    for (const n of a.nodes) expect(Number.isFinite(n.x + n.y)).toBe(true);
    for (let i = 0; i < a.nodes.length; i++)
      for (let j = i + 1; j < a.nodes.length; j++)
        expect(Math.hypot(a.nodes[i]!.x - a.nodes[j]!.x, a.nodes[i]!.y - a.nodes[j]!.y)).toBeGreaterThan(8);
  });

  it('nó arrastado fica onde o membro o prende e puxa os vizinhos; solto, volta a flutuar', () => {
    const g = buildSkillForceGraph(branches, skills);
    settle(g);
    const before = g.nodes.find((n) => n.id === 'a2')!.x;
    pinNode(g, 'a1', 400, 0);
    expect(g.alpha).toBeGreaterThanOrEqual(FORCE.alphaDrag);
    for (let i = 0; i < 60; i++) tick(g);
    expect(g.nodes.find((n) => n.id === 'a1')).toMatchObject({ x: 400, y: 0 });
    expect(g.nodes.find((n) => n.id === 'a2')!.x).toBeGreaterThan(before);
    releaseNode(g, 'a1');
    for (let i = 0; i < 60; i++) tick(g);
    expect(g.nodes.find((n) => n.id === 'a1')!.x).toBeLessThan(400);
  });

  it('vizinhança, enquadramento e zoom', () => {
    const g = buildSkillForceGraph(branches, skills);
    expect([...neighborhood(g.links, 'a1')].sort()).toEqual(['__branch__a', 'a1', 'a2', 'a3']);
    const v = fitView(g.nodes, 600, 520);
    expect(v.k).toBeGreaterThan(0);
    const z = zoomAt({ x: 0, y: 0, k: 1 }, 100, 50, 2);
    expect(z).toEqual({ k: 2, x: -100, y: -50 });
    expect(zoomAt({ x: 0, y: 0, k: 3 }, 0, 0, 2).k).toBe(3);
    expect(g.nodes[0]!.id).toBe(TRAIL_NODE_ID);
  });
});
