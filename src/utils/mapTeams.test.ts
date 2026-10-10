import { describe, expect, it } from 'vitest';
import { IGNITE_MS } from './mapFx';
import { TEAM_PALETTE, cityKey, cityTeamBreakdown, igniteEffects, mapClientFromDoc, pieSegments, teamColor, teamLegend, type MapClient } from './mapTeams';

const client = (over: Partial<MapClient> = {}): MapClient => ({ id: 'c1', teamId: 'a', teamName: 'Alfa', cityName: 'Lisboa', lat: 38.72, lng: -9.13, ...over });

describe('teamColor', () => {
  it('é estável e vem da paleta', () => {
    expect(teamColor('proj-1')).toBe(teamColor('proj-1'));
    expect(TEAM_PALETTE).toContain(teamColor('qualquer'));
  });
});

describe('cityTeamBreakdown', () => {
  it('agrupa clientes da mesma cidade e separa as equipes', () => {
    const cities = cityTeamBreakdown([client(), client({ id: 'c2' }), client({ id: 'c3', teamId: 'b', teamName: 'Beta' }), client({ id: 'c4', lat: -23.55, lng: -46.63, cityName: 'São Paulo' })]);
    expect(cities).toHaveLength(2);
    const lisboa = cities.find((c) => c.cityName === 'Lisboa')!;
    expect(lisboa.teams.map((t) => [t.teamId, t.clients])).toEqual([['a', 2], ['b', 1]]);
  });
  it('equipe escondida some', () => {
    expect(cityTeamBreakdown([client()], new Set(['a']))).toEqual([]);
  });
  it('ignora coordenada inválida', () => {
    expect(cityTeamBreakdown([client({ lat: NaN })])).toEqual([]);
  });
  it('mesma cidade com coordenadas quase iguais é um ponto só', () => {
    expect(cityKey(38.7201, -9.1301)).toBe(cityKey(38.7199, -9.1299));
  });
});

describe('pieSegments', () => {
  it('divide o círculo em partes iguais a partir do topo', () => {
    const segments = pieSegments([{ teamId: 'a', color: '#fff' }, { teamId: 'b', color: '#000' }]);
    expect(segments[0].start).toBeCloseTo(-Math.PI / 2);
    expect(segments[0].end).toBeCloseTo(Math.PI / 2);
    expect(segments[1].end).toBeCloseTo((3 * Math.PI) / 2);
  });
  it('sem equipes, sem fatias', () => {
    expect(pieSegments([])).toEqual([]);
  });
});

describe('teamLegend', () => {
  it('conta cidades distintas por equipe', () => {
    const legend = teamLegend([client(), client({ id: 'c2' }), client({ id: 'c3', lat: 1, lng: 1 })]);
    expect(legend).toEqual([{ teamId: 'a', teamName: 'Alfa', color: teamColor('a'), cities: 2 }]);
  });
});

describe('igniteEffects', () => {
  it('só cliente recém-registrado acende', () => {
    const now = 100_000;
    const fx = igniteEffects([client({ createdAt: now - 1000 }), client({ id: 'old', createdAt: now - IGNITE_MS - 1 }), client({ id: 'none' })], now);
    expect(fx.map((e) => e.id)).toEqual(['ignite_c1']);
    expect(fx[0].color).toBe(teamColor('a'));
  });
});

describe('mapClientFromDoc', () => {
  it('lê documento válido, com Timestamp', () => {
    const parsed = mapClientFromDoc('x', { teamId: 'a', teamName: 'Alfa', cityName: 'Lisboa', lat: 1, lng: 2, createdAt: { toMillis: () => 5 } });
    expect(parsed).toMatchObject({ id: 'x', teamId: 'a', createdAt: 5 });
  });
  it('rejeita malformado', () => {
    expect(mapClientFromDoc('x', { teamId: 'a', lat: 'x', lng: 2 })).toBeNull();
    expect(mapClientFromDoc('x', { lat: 1, lng: 2 })).toBeNull();
    expect(mapClientFromDoc('x', { teamId: 'a', lat: 99, lng: 2 })).toBeNull();
  });
});
