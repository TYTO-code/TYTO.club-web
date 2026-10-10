import { describe, expect, it } from 'vitest';
import { COUNTRY_OPTIONS } from '../constants/countries';
import { isValidCoordinate, loadCities, normalizeText, parseCityRows, searchCities, suggestCity } from './cities';

describe('normalizeText', () => {
  it('tira acento e caixa', () => {
    expect(normalizeText('  São Paulo ')).toBe('sao paulo');
    expect(normalizeText('Brasília')).toBe('brasilia');
  });
});

describe('parseCityRows', () => {
  it('lê linhas e ignora lixo', () => {
    const rows = ['A\t1.5\t-2.5\t100', 'quebrada\tx\ty\t1', '\t1\t1\t1', 'B\t10\t20\t5'].join('\n');
    expect(parseCityRows(rows, 'BR')).toEqual([
      { name: 'A', lat: 1.5, lng: -2.5, population: 100, countryCode: 'BR' },
      { name: 'B', lat: 10, lng: 20, population: 5, countryCode: 'BR' },
    ]);
    expect(parseCityRows('', 'BR')).toEqual([]);
  });
});

describe('searchCities', () => {
  const cities = parseCityRows(
    ['São Paulo\t-23.5\t-46.6\t10000000', 'São Paulo do Potengi\t-5.9\t-35.8\t15000', 'Paulínia\t-22.7\t-47.1\t100000', 'Rio de Janeiro\t-22.9\t-43.2\t6000000'].join('\n'),
    'BR'
  );
  it('ignora acento e caixa', () => {
    expect(searchCities(cities, 'sao paulo')[0].name).toBe('São Paulo');
    expect(searchCities(cities, 'PAULINIA')[0].name).toBe('Paulínia');
  });
  it('quem começa com o texto vem antes de quem só o contém; maior população primeiro', () => {
    expect(searchCities(cities, 'paulo').map((c) => c.name)).toEqual(['São Paulo', 'São Paulo do Potengi', 'Paulínia'].filter((n) => n.toLowerCase().includes('paulo')));
    expect(searchCities(cities, 'sao').map((c) => c.name)).toEqual(['São Paulo', 'São Paulo do Potengi']);
  });
  it('sem texto devolve as primeiras; respeita o limite', () => {
    expect(searchCities(cities, '', 2)).toHaveLength(2);
    expect(searchCities(cities, 'zzz')).toEqual([]);
  });
});

describe('isValidCoordinate', () => {
  it('só números dentro da faixa', () => {
    expect(isValidCoordinate(-23.5, -46.6)).toBe(true);
    expect(isValidCoordinate(91, 0)).toBe(false);
    expect(isValidCoordinate(0, 181)).toBe(false);
    expect(isValidCoordinate('1', 2)).toBe(false);
    expect(isValidCoordinate(Number.NaN, 0)).toBe(false);
  });
});

describe('dados gerados (src/data/cities.ts)', () => {
  it('todo país que o site oferece ao criar uma Pólis tem cidades', async () => {
    for (const option of COUNTRY_OPTIONS.filter((o) => o.code !== 'GLOBAL')) {
      const cities = await loadCities(option.code);
      expect(cities.length, option.code).toBeGreaterThan(5);
    }
  });
  it('cidades conhecidas estão nos lugares certos', async () => {
    const br = await loadCities('BR');
    const sp = searchCities(br, 'São Paulo')[0];
    expect(sp.name).toBe('São Paulo');
    expect(sp.lat).toBeCloseTo(-23.55, 0);
    expect(sp.lng).toBeCloseTo(-46.63, 0);
    const lis = searchCities(await loadCities('PT'), 'Lisboa')[0];
    expect(lis.lat).toBeCloseTo(38.7, 0);
    expect(searchCities(await loadCities('UK'), 'Londres')[0].lng).toBeCloseTo(-0.1, 0);
  });
  it('cidades com nome consagrado em português saem em português', async () => {
    expect((await loadCities('PT'))[0].name).toBe('Lisboa');
    expect(searchCities(await loadCities('UK'), 'Londres')[0].name).toBe('Londres');
  });
  it('país sem dados devolve lista vazia', async () => {
    expect(await loadCities('ZZ')).toEqual([]);
  });
});

describe('suggestCity', () => {
  const cities = [
    { name: 'São Paulo', lat: 0, lng: 0, population: 12000000, countryCode: 'BR' },
    { name: 'São Paulo do Potengi', lat: 1, lng: 1, population: 16000, countryCode: 'BR' },
    { name: 'Rio', lat: 2, lng: 2, population: 5000, countryCode: 'BR' },
  ];
  it('acha a cidade citada no nome da Pólis, sem acento nem caixa', () => {
    expect(suggestCity('Pólis SAO PAULO', cities)?.name).toBe('São Paulo');
  });
  it('prefere o nome mais específico quando mais de uma cabe', () => {
    expect(suggestCity('Pólis São Paulo do Potengi', cities)?.name).toBe('São Paulo do Potengi');
  });
  it('só palavra inteira e sem chute', () => {
    expect(suggestCity('Pólis Riogrande', cities)).toBeNull();
    expect(suggestCity('Pólis Norte', cities)).toBeNull();
  });
});
