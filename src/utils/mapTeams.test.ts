import { describe, expect, it } from 'vitest';
import { IGNITE_MS } from './mapFx';
import {
  TEAM_PALETTE,
  cityKey,
  cityTeamBreakdown,
  igniteEffects,
  mapClientFromDoc,
  pieSegments,
  teamColor,
  teamLegend,
  territoryBlobs,
  type MapClient,
} from './mapTeams';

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

describe('territoryBlobs', () => {
  const LISBOA = { lat: 38.72, lng: -9.13 };
  const PORTO = { lat: 41.15, lng: -8.61 }; // ~2.8° de Lisboa: dentro do raio de influência
  const SAO_PAULO = { lat: -23.55, lng: -46.63 }; // bem longe: fora do raio

  it('cidades próximas da mesma equipe se reforçam: a mancha fica mais forte que isolada', () => {
    const isolada = territoryBlobs([client({ id: 'c1', ...LISBOA })]);
    const comVizinha = territoryBlobs([client({ id: 'c1', ...LISBOA }), client({ id: 'c2', ...PORTO })]);

    const lisboaIsolada = isolada.find((b) => b.lat === LISBOA.lat && b.lng === LISBOA.lng)!;
    const lisboaComVizinha = comVizinha.find((b) => b.lat === LISBOA.lat && b.lng === LISBOA.lng)!;

    expect(lisboaComVizinha.intensity).toBeGreaterThan(lisboaIsolada.intensity);
  });

  it('cidade bem distante não reforça (fora do raio de influência)', () => {
    const isolada = territoryBlobs([client({ id: 'c1', ...LISBOA })]);
    const comDistante = territoryBlobs([client({ id: 'c1', ...LISBOA }), client({ id: 'c2', ...SAO_PAULO })]);

    const lisboaIsolada = isolada.find((b) => b.lat === LISBOA.lat)!;
    const lisboaComDistante = comDistante.find((b) => b.lat === LISBOA.lat)!;

    expect(lisboaComDistante.intensity).toBeCloseTo(lisboaIsolada.intensity, 5);
  });

  it('intensidade é sempre entre 0 e 1, mesmo com muitos clientes', () => {
    const manchas = territoryBlobs(Array.from({ length: 50 }, (_, i) => client({ id: `c${i}`, ...LISBOA })));
    for (const mancha of manchas) {
      expect(mancha.intensity).toBeGreaterThanOrEqual(0);
      expect(mancha.intensity).toBeLessThanOrEqual(1);
    }
  });

  it('equipes diferentes não se misturam: clientes da equipe B não reforçam a mancha da equipe A', () => {
    const soA = territoryBlobs([client({ id: 'c1', ...LISBOA, teamId: 'a' })]);
    const comB = territoryBlobs([client({ id: 'c1', ...LISBOA, teamId: 'a' }), client({ id: 'c2', ...LISBOA, teamId: 'b', teamName: 'Beta' })]);

    const a1 = soA.find((b) => b.teamId === 'a')!;
    const a2 = comB.find((b) => b.teamId === 'a')!;

    expect(a2.intensity).toBeCloseTo(a1.intensity, 5);
  });

  it('equipe escondida não aparece', () => {
    expect(territoryBlobs([client({ ...LISBOA })], new Set(['a']))).toEqual([]);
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
