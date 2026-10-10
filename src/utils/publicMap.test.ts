import { describe, expect, it } from 'vitest';
import { parsePublicPoints, publicMarkers } from './publicMap';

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
