/**
 * Busca de cidade no mundo para cadastrar um **país novo** (Colônia): o Conselheiro digita "Nova Délhi" e o
 * formulário recebe código ISO, nome do país, cidade e coordenadas. Os dados (`src/data/worldCities.ts`,
 * GeoNames CC BY 4.0, gerado por `scripts/gerar-cidades-mundo.mjs`) ficam no próprio site e carregam sob
 * demanda: nada é enviado a um geocodificador. Aqui ficam só funções puras; o app tem a cópia em
 * `lib/domain/world_cities.dart` (mesmo formato de linha).
 */
import { normalizeText } from './cities';

export interface WorldCity {
  /** Código do país no padrão do site ("UK", não o "GB" do GeoNames). */
  countryCode: string;
  countryName: string;
  name: string;
  /** Nome original do GeoNames quando o exibido foi traduzido ("New Delhi" para "Nova Délhi"). */
  alias?: string;
  lat: number;
  lng: number;
  population: number;
}

/** GeoNames usa o ISO "GB"; o site usa "UK" (`COUNTRY_OPTIONS`). */
const SITE_CODE: Record<string, string> = { GB: 'UK' };

/** Lê o arquivo gerado: linhas `=CC<TAB>país` e `CC<TAB>cidade<TAB>lat<TAB>lng<TAB>população[<TAB>nome original]`. */
export function parseWorldCityRows(rows: string): WorldCity[] {
  const countries = new Map<string, string>();
  const cities: WorldCity[] = [];
  for (const line of rows.split('\n')) {
    if (!line) continue;
    if (line.startsWith('=')) {
      const [code, name] = line.slice(1).split('\t');
      if (code && name) countries.set(code, name);
      continue;
    }
    const [code, name, lat, lng, population, alias] = line.split('\t');
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (!code || !name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    cities.push({
      countryCode: SITE_CODE[code] ?? code,
      countryName: countries.get(code) ?? code,
      name,
      ...(alias ? { alias } : {}),
      lat: latitude,
      lng: longitude,
      population: Number(population) || 0,
    });
  }
  return cities;
}

/**
 * Busca sem acento nem caixa, pelo nome da cidade, pelo nome original ("Beijing" acha Pequim) ou pelo país
 * ("Índia" lista as maiores cidades indianas). Quem começa com o texto vem antes de quem só o contém, e a
 * cidade vem antes do país; em cada grupo, a maior população primeiro. Países já cadastrados (`exclude`)
 * ficam de fora: esses se escolhem na lista de países.
 */
export function searchWorldCities(cities: WorldCity[], query: string, options: { limit?: number; exclude?: Iterable<string> } = {}): WorldCity[] {
  const limit = options.limit ?? 8;
  const needle = normalizeText(query);
  if (needle.length < 2) return [];
  const excluded = new Set([...(options.exclude ?? [])].map((code) => code.toUpperCase()));

  const groups: WorldCity[][] = [[], [], [], []];
  for (const city of cities) {
    if (excluded.has(city.countryCode)) continue;
    const names = [normalizeText(city.name), ...(city.alias ? [normalizeText(city.alias)] : [])];
    if (names.some((name) => name.startsWith(needle))) groups[0].push(city);
    else if (names.some((name) => name.includes(needle))) groups[1].push(city);
    else if (normalizeText(city.countryName).startsWith(needle)) groups[2].push(city);
    else if (normalizeText(city.countryName).includes(needle)) groups[3].push(city);
  }
  const byPopulation = (a: WorldCity, b: WorldCity) => b.population - a.population;
  return groups.flatMap((group) => group.sort(byPopulation)).slice(0, limit);
}

let cache: WorldCity[] | null = null;

/** Lista mundial, carregada só quando alguém abre o cadastro de país novo (vira um pedaço separado do pacote). */
export async function loadWorldCities(): Promise<WorldCity[]> {
  if (cache) return cache;
  const { WORLD_CITY_ROWS } = await import('../data/worldCities');
  cache = parseWorldCityRows(WORLD_CITY_ROWS);
  return cache;
}
