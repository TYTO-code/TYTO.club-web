import { describe, expect, it } from 'vitest';
import { loadWorldCities, parseWorldCityRows, searchWorldCities } from './worldCities';

const ROWS = [
  '=IN\tÍndia',
  '=CN\tChina',
  '=GB\tReino Unido',
  'CN\tPequim\t39.9075\t116.3972\t11716620\tBeijing',
  'IN\tDélhi\t28.6519\t77.2315\t10927986\tDelhi',
  'GB\tLondres\t51.5085\t-0.1257\t8961989\tLondon',
  'IN\tMumbai\t19.0728\t72.8826\t12691836',
  'IN\tNova Délhi\t28.6358\t77.2245\t317797\tNew Delhi',
  'linha quebrada',
  'XX\tSem coordenada\tx\ty\t1',
].join('\n');

describe('parseWorldCityRows', () => {
  const cities = parseWorldCityRows(ROWS);
  it('lê países e cidades e ignora lixo', () => {
    expect(cities).toHaveLength(5);
    expect(cities.find((c) => c.name === 'Nova Délhi')).toEqual({
      countryCode: 'IN', countryName: 'Índia', name: 'Nova Délhi', alias: 'New Delhi', lat: 28.6358, lng: 77.2245, population: 317797,
    });
    expect(cities.find((c) => c.name === 'Mumbai')).not.toHaveProperty('alias');
  });
  it('usa o código do site para o Reino Unido', () => {
    expect(cities.find((c) => c.name === 'Londres')?.countryCode).toBe('UK');
  });
});

describe('searchWorldCities', () => {
  const cities = parseWorldCityRows(ROWS);
  const names = (query: string, exclude?: string[]) => searchWorldCities(cities, query, { exclude }).map((c) => c.name);

  it('acha pelo nome em português, sem acento nem caixa', () => {
    expect(names('nova delhi')).toEqual(['Nova Délhi']);
    expect(names('PEQUIM')).toEqual(['Pequim']);
  });
  it('acha pelo nome original', () => {
    expect(names('beijing')).toEqual(['Pequim']);
    expect(names('new del')).toEqual(['Nova Délhi']);
  });
  it('começa-com antes de contém; cidade antes de país; maior população primeiro', () => {
    expect(names('delhi')).toEqual(['Délhi', 'Nova Délhi']);
    expect(names('india')).toEqual(['Mumbai', 'Délhi', 'Nova Délhi']);
  });
  it('deixa de fora países já cadastrados', () => {
    expect(names('londres', ['UK'])).toEqual([]);
    expect(names('londres')).toEqual(['Londres']);
  });
  it('pede ao menos 2 letras e respeita o limite', () => {
    expect(names('d')).toEqual([]);
    expect(searchWorldCities(cities, 'india', { limit: 1 })).toHaveLength(1);
  });
});

describe('dados gerados', () => {
  it('trazem Nova Délhi e Pequim com país e coordenadas', async () => {
    const cities = await loadWorldCities();
    expect(cities.length).toBeGreaterThan(4000);
    const delhi = searchWorldCities(cities, 'Nova Délhi')[0];
    expect(delhi).toMatchObject({ countryCode: 'IN', countryName: 'Índia', name: 'Nova Délhi' });
    expect(delhi.lat).toBeCloseTo(28.64, 1);
    expect(delhi.lng).toBeCloseTo(77.22, 1);
    expect(searchWorldCities(cities, 'Pequim')[0]).toMatchObject({ countryCode: 'CN', countryName: 'China' });
    expect(cities.every((c) => /^[A-Z]{2}$/.test(c.countryCode) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180)).toBe(true);
  });
});
