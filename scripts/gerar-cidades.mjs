/**
 * Gera `src/data/cities.ts`: cidades com 30 mil habitantes ou mais (nome, latitude, longitude, população),
 * agrupadas por país (só os que o site oferece), para o Conselheiro escolher a cidade de uma Pólis. Fonte: GeoNames (CC BY 4.0,
 * https://www.geonames.org), via o pacote npm `all-the-cities`. O arquivo gerado é versionado; o site
 * carrega-o sob demanda (import dinâmico), então não pesa no carregamento inicial.
 *
 *   mkdir /tmp/geo && cd /tmp/geo && npm i all-the-cities
 *   node <repo>/scripts/gerar-cidades.mjs /tmp/geo <repo>/src/data/cities.ts
 *
 * O código de país segue o do site (`COUNTRY_OPTIONS`): GeoNames usa "GB"; o site usa "UK".
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error('uso: node gerar-cidades.mjs <pasta-com-node_modules> <saida.ts>');
  process.exit(1);
}
const require = createRequire(`${dir}/`);
const all = require('all-the-cities');

const MIN_POPULATION = 30000;
// Países que o site oferece ao criar uma Pólis (`COUNTRY_OPTIONS`, menos GLOBAL). Ao incluir um país lá,
// inclua aqui e gere de novo — `cities.test.ts` falha se faltar.
const COUNTRIES = ['BR', 'US', 'PT', 'ES', 'MA', 'IE', 'UK'];
const SITE_CODE = { GB: 'UK' };

// Nome em português de cidades que o GeoNames traz em inglês ou no idioma local ("PAÍS:nome original" → nome exibido).
// Só cidades com nome português consagrado; as demais ficam como estão. Posição e população não mudam.
const NOMES_PT = {
  'PT:Lisbon': 'Lisboa',
  'UK:London': 'Londres',
  'UK:Edinburgh': 'Edimburgo',
  'UK:Cardiff': 'Cardiff',
  'US:New York City': 'Nova York',
  'ES:Sevilla': 'Sevilha',
  'ES:Valencia': 'Valência',
  'ES:Zaragoza': 'Saragoça',
  'ES:Málaga': 'Málaga',
  'ES:Córdoba': 'Córdova',
  'ES:Palma': 'Palma de Maiorca',
  'MA:Marrakesh': 'Marrakech',
  'MA:Fès': 'Fez',
  'MA:Tangier': 'Tânger',
  'MA:Meknès': 'Meknés',
  'MA:Tétouan': 'Tetuão',
  'MA:Kenitra': 'Kenitra',
  'IE:Luimneach': 'Limerick',
  'IE:Gaillimh': 'Galway',
};

const byCountry = new Map();
for (const city of all) {
  if (city.population < MIN_POPULATION) continue;
  const code = SITE_CODE[city.country] ?? city.country;
  if (!COUNTRIES.includes(code)) continue;
  const [lng, lat] = city.loc.coordinates;
  const name = (NOMES_PT[`${code}:${city.name}`] ?? city.name).replace(/[\t\n]/g, ' ');
  const row = `${name}\t${lat.toFixed(4)}\t${lng.toFixed(4)}\t${city.population}`;
  if (!byCountry.has(code)) byCountry.set(code, []);
  byCountry.get(code).push({ row, population: city.population });
}

const lines = [];
let total = 0;
for (const code of [...byCountry.keys()].sort()) {
  const rows = byCountry.get(code).sort((a, b) => b.population - a.population);
  total += rows.length;
  lines.push(`  ${code}: ${JSON.stringify(rows.map((r) => r.row).join('\n'))},`);
}

writeFileSync(
  out,
  `// GERADO por scripts/gerar-cidades.mjs — não edite à mão.\n` +
    `// Cidades com ${MIN_POPULATION.toLocaleString('en-US')}+ habitantes: ${total} cidades em ${byCountry.size} países.\n` +
    `// Fonte: GeoNames (https://www.geonames.org), licença CC BY 4.0. Linha: nome<TAB>lat<TAB>lng<TAB>população.\n` +
    `export const CITY_ROWS_BY_COUNTRY: Record<string, string> = {\n${lines.join('\n')}\n};\n`
);
console.log(`${total} cidades, ${byCountry.size} países`);
