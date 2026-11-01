import { describe, expect, it } from 'vitest';
import { LAND_MASK_BASE64 } from '../data/landMask';
import {
  arcPoints,
  COUNTRY_CENTROIDS,
  decodeMask,
  hitTest,
  isLand,
  landDots,
  polisCoordinates,
  project,
  reinoEdges,
  rotate,
  shortestLngDelta,
  toVec,
} from './globe';

describe('projeção', () => {
  it('o ponto no centro da vista fica de frente, no meio da tela', () => {
    const v = rotate(toVec(-23.5, -46.6), -23.5, -46.6);
    expect(v.x).toBeCloseTo(0, 6);
    expect(v.y).toBeCloseTo(0, 6);
    expect(v.z).toBeCloseTo(1, 6);
    const s = project(v, 200, 150, 100);
    expect([Math.round(s.x), Math.round(s.y)]).toEqual([200, 150]);
  });
  it('o lado oposto da Terra fica atrás (z < 0)', () => {
    expect(rotate(toVec(23.5, 133.4), -23.5, -46.6).z).toBeLessThan(0);
  });
  it('norte fica para cima na tela e leste para a direita', () => {
    const north = project(rotate(toVec(10, 0), 0, 0), 0, 0, 100);
    const east = project(rotate(toVec(0, 10), 0, 0), 0, 0, 100);
    expect(north.y).toBeLessThan(0);
    expect(east.x).toBeGreaterThan(0);
  });
  it('a rotação preserva o comprimento', () => {
    const v = rotate(toVec(35, 80), 12, -40);
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(1, 6);
  });
});

describe('máscara de terra', () => {
  const mask = decodeMask(LAND_MASK_BASE64);
  it('reconhece lugares conhecidos', () => {
    expect(isLand(mask, -15, -50)).toBe(true); // Brasil
    expect(isLand(mask, 40, -100)).toBe(true); // EUA
    expect(isLand(mask, 50, 10)).toBe(true); // Alemanha
    expect(isLand(mask, 0, -30)).toBe(false); // Atlântico
    expect(isLand(mask, -40, -150)).toBe(false); // Pacífico Sul
  });
  it('tem uma fração de terra plausível', () => {
    let land = 0;
    for (let lat = -89.5; lat < 90; lat += 1) for (let lng = -179.5; lng < 180; lng += 1) land += isLand(mask, lat, lng) ? 1 : 0;
    expect(land / 64800).toBeGreaterThan(0.25);
    expect(land / 64800).toBeLessThan(0.4);
  });
  it('os pontos dos continentes são unitários e em quantidade razoável', () => {
    const dots = landDots(1.6);
    expect(dots.length % 3).toBe(0);
    expect(dots.length / 3).toBeGreaterThan(4000);
    expect(dots.length / 3).toBeLessThan(20000);
    expect(Math.hypot(dots[0], dots[1], dots[2])).toBeCloseTo(1, 5);
  });
});

describe('polisCoordinates', () => {
  it('coordenadas do documento valem e não são aproximadas', () => {
    expect(polisCoordinates({ id: 'a', countryCode: 'BR', lat: -23.5, lng: -46.6 })).toEqual({ lat: -23.5, lng: -46.6, approximate: false });
  });
  it('sem coordenadas, cai perto do centro do país, sempre no mesmo lugar', () => {
    const a = polisCoordinates({ id: 'polis-1', countryCode: 'BR' })!;
    const again = polisCoordinates({ id: 'polis-1', countryCode: 'br' })!;
    expect(a).toEqual(again);
    expect(a.approximate).toBe(true);
    const [lat, lng] = COUNTRY_CENTROIDS.BR;
    expect(Math.abs(a.lat - lat)).toBeLessThan(5);
    expect(Math.abs(a.lng - lng)).toBeLessThan(6);
  });
  it('Pólis do mesmo país não caem no mesmo ponto', () => {
    const a = polisCoordinates({ id: 'x1', countryCode: 'PT' })!;
    const b = polisCoordinates({ id: 'x2', countryCode: 'PT' })!;
    expect(a).not.toEqual(b);
  });
  it('país sem centro conhecido não é plotado', () => {
    expect(polisCoordinates({ id: 'g', countryCode: 'GLOBAL' })).toBeNull();
    expect(polisCoordinates({ id: 'h' })).toBeNull();
  });
});

describe('reinoEdges', () => {
  it('com só 3 Pólis no reino, cada uma liga às outras duas (vira clique de qualquer jeito)', () => {
    const edges = reinoEdges([
      { id: 'a', reino: 'BR', lat: 0, lng: 0 },
      { id: 'b', reino: 'BR', lat: 1, lng: 0 },
      { id: 'c', reino: 'BR', lat: 2, lng: 0 },
    ]);
    expect(edges.sort()).toEqual([[0, 1], [0, 2], [1, 2]].sort());
  });
  it('reino com uma única Pólis não gera aresta', () => {
    expect(reinoEdges([{ id: 'a', reino: 'PT', lat: 0, lng: 0 }, { id: 'b', reino: 'BR', lat: 0, lng: 0 }])).toEqual([]);
  });
  it('sem reino fica de fora, mesmo com outra Pólis igual sem reino', () => {
    expect(reinoEdges([{ id: 'a', reino: null, lat: 0, lng: 0 }, { id: 'b', reino: null, lat: 1, lng: 0 }])).toEqual([]);
  });
  it('Colônia conta junto do reino da Metrópole (mesmo grupo)', () => {
    const edges = reinoEdges([
      { id: 'metropole', reino: 'PT', lat: 38, lng: -9 },
      { id: 'colonia', reino: 'PT', lat: -8, lng: -35 }, // já resolvido pelo chamador: Colônia usa o país da Metrópole
    ]);
    expect(edges).toEqual([[0, 1]]);
  });
  it('reinos diferentes não se conectam entre si', () => {
    expect(
      reinoEdges([
        { id: 'a', reino: 'BR', lat: 0, lng: 0 },
        { id: 'b', reino: 'PT', lat: 0, lng: 0 },
        { id: 'c', reino: 'BR', lat: 1, lng: 0 },
      ])
    ).toEqual([[0, 2]]);
  });
  it('com um reino grande, cada Pólis liga só às duas mais próximas — não é um clique', () => {
    // 5 pontos em fila (0,1,2,3,4 graus de latitude): cada um deveria ligar aos vizinhos mais
    // próximos, nunca aos dois extremos opostos.
    const edges = reinoEdges([
      { id: 'p0', reino: 'BR', lat: 0, lng: 0 },
      { id: 'p1', reino: 'BR', lat: 1, lng: 0 },
      { id: 'p2', reino: 'BR', lat: 2, lng: 0 },
      { id: 'p3', reino: 'BR', lat: 3, lng: 0 },
      { id: 'p4', reino: 'BR', lat: 10, lng: 0 },
    ]);
    // p4 está isolada (longe das outras) — só se conecta à mais próxima dela (p3), nunca a p0.
    expect(edges).not.toContainEqual([0, 4]);
    expect(edges.some(([a, b]) => (a === 3 && b === 4) || (a === 4 && b === 3))).toBe(true);
    // Toda Pólis aparece em ao menos uma aresta (ninguém isolado num reino com >= 2 Pólis).
    const connected = new Set(edges.flat());
    expect(connected.size).toBe(5);
  });
});

describe('arcos', () => {
  it('o arco começa e termina nos pontos e sobe no meio', () => {
    const a = toVec(0, 0);
    const b = toVec(0, 90);
    const arc = arcPoints(a, b, 10, 0.2);
    expect(arc[0].x).toBeCloseTo(a.x, 6);
    expect(arc[10].z).toBeCloseTo(b.z, 6);
    expect(Math.hypot(arc[5].x, arc[5].y, arc[5].z)).toBeGreaterThan(1.01);
  });
  it('dois pontos iguais não geram NaN', () => {
    const arc = arcPoints(toVec(10, 10), toVec(10, 10), 4);
    expect(arc.every((p) => Number.isFinite(p.x + p.y + p.z))).toBe(true);
  });
});

describe('hitTest e longitude', () => {
  it('acha o ponto visível mais próximo e ignora o de trás', () => {
    const pts = [{ x: 100, y: 100, z: 0.5 }, { x: 104, y: 100, z: -0.5 }, { x: 300, y: 300, z: 1 }];
    expect(hitTest(pts, 103, 100, 12)).toBe(0);
    expect(hitTest(pts, 200, 200, 12)).toBe(-1);
  });
  it('o menor caminho em longitude passa pelo antimeridiano', () => {
    expect(shortestLngDelta(170, -170)).toBe(20);
    expect(shortestLngDelta(-170, 170)).toBe(-20);
    expect(shortestLngDelta(10, 40)).toBe(30);
  });
});
