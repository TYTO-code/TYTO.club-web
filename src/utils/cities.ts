/**
 * Cidades para localizar uma Pólis no mapa. Os dados (`src/data/cities.ts`, GeoNames, CC BY 4.0) são
 * grandes e só o formulário do Conselheiro precisa deles: carregue com `loadCities(país)` (import
 * dinâmico). Aqui ficam só funções puras de leitura e busca.
 */

export interface City {
  name: string;
  lat: number;
  lng: number;
  population: number;
  countryCode: string;
}

/** Remove acento e caixa: "São Paulo" → "sao paulo". */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Lê as linhas `nome<TAB>lat<TAB>lng<TAB>população` de um país (já em ordem de população). */
export function parseCityRows(rows: string, countryCode: string): City[] {
  if (!rows) return [];
  return rows.split('\n').flatMap((line) => {
    const [name, lat, lng, population] = line.split('\t');
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    return [{ name, lat: latitude, lng: longitude, population: Number(population) || 0, countryCode }];
  });
}

/**
 * Busca por nome, sem acento nem caixa. Quem começa com o texto vem antes de quem só o contém; dentro de cada
 * grupo, a maior população primeiro (São Paulo antes de São Paulo do Potengi).
 */
export function searchCities(cities: City[], query: string, limit = 8): City[] {
  const needle = normalizeText(query);
  if (!needle) return cities.slice(0, limit);

  const starts: City[] = [];
  const contains: City[] = [];
  for (const city of cities) {
    const name = normalizeText(city.name);
    if (name.startsWith(needle)) starts.push(city);
    else if (name.includes(needle)) contains.push(city);
  }
  const byPopulation = (a: City, b: City) => b.population - a.population;
  return [...starts.sort(byPopulation), ...contains.sort(byPopulation)].slice(0, limit);
}

/**
 * Cidade que o **nome da Pólis** sugere ("Pólis Lisboa" → Lisboa): a cidade de nome mais específico (mais longo; empate, a maior) cujo nome aparece como palavra(s)
 * inteira(s) no nome da Pólis. É só uma sugestão — o Conselheiro confirma; nada é gravado sem ele.
 */
export function suggestCity(polisName: string, cities: City[]): City | null {
  const haystack = ` ${normalizeText(polisName).replace(/[^a-z0-9]+/g, ' ')} `;
  let best: { city: City; length: number } | null = null;
  for (const city of cities) {
    const needle = normalizeText(city.name).replace(/[^a-z0-9]+/g, ' ').trim();
    if (needle.length < 3 || !haystack.includes(` ${needle} `)) continue;
    if (!best || needle.length > best.length || (needle.length === best.length && city.population > best.city.population)) best = { city, length: needle.length };
  }
  return best?.city ?? null;
}

const cache = new Map<string, City[]>();

/** Cidades de um país, carregadas sob demanda (o arquivo grande vira um pedaço separado do pacote). */
export async function loadCities(countryCode: string): Promise<City[]> {
  const code = countryCode.toUpperCase();
  const cached = cache.get(code);
  if (cached) return cached;
  const { CITY_ROWS_BY_COUNTRY } = await import('../data/cities');
  const cities = parseCityRows(CITY_ROWS_BY_COUNTRY[code] ?? '', code);
  cache.set(code, cities);
  return cities;
}

/** Coordenadas válidas para guardar numa Pólis (mesma regra que as regras do Firestore). */
export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}
