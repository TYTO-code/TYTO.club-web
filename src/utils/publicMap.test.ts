import { describe, expect, it } from 'vitest';
import { parsePublicLinks, parsePublicPoints, publicLinkEffects, publicMarkers } from './publicMap';

describe('parsePublicPoints', () => {
  it('lê só lat/lng e descarta o resto', () => {
    const points = parsePublicPoints({ data: { points: [{ lat: 39, lng: -9, name: 'X', members: 4 }] } });
    expect(points).toEqual([{ lat: 39, lng: -9 }]);
  });
  it('descarta ponto inválido e resposta torta', () => {
    expect(parsePublicPoints({ data: { points: [{ lat: 'a', lng: 1 }, null, { lat: 99, lng: 0 }] } })).toEqual([]);
    expect(parsePublicPoints(null)).toEqual([]);
    expect(parsePublicPoints({ data: {} })).toEqual([]);
  });
});

describe('publicMarkers', () => {
  it('todos com o mesmo peso (sem diferenciar por membros)', () => {
    const markers = publicMarkers([{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }]);
    expect(new Set(markers.map((m) => m.weight)).size).toBe(1);
    expect(new Set(markers.map((m) => m.id)).size).toBe(2);
  });
});

describe('linhas do mapa público', () => {
  it('lê só os dois pontos e descarta contagem, nome e par inválido', () => {
    const links = parsePublicLinks({ data: { links: [{ a: { lat: 1, lng: 2, name: 'X' }, b: { lat: 3, lng: 4 }, projects: 9 }, { a: { lat: 'x', lng: 1 }, b: { lat: 3, lng: 4 } }, null] } });
    expect(links).toEqual([{ a: { lat: 1, lng: 2 }, b: { lat: 3, lng: 4 } }]);
    expect(parsePublicLinks(null)).toEqual([]);
  });
  it('vira linha permanente, igual para todo par (sem peso por quantidade)', () => {
    const [line] = publicLinkEffects([{ a: { lat: 1, lng: 2 }, b: { lat: 3, lng: 4 } }], 1000);
    expect(line).toMatchObject({ kind: 'connection', link: 'project', projects: 1, startedAt: 1000 });
  });
});
