/**
 * Gera a lista mundial de cidades usada para cadastrar um **país novo** (Colônia): o Conselheiro digita a
 * cidade ("Nova Délhi", "Pequim") e o formulário preenche código ISO, nome do país, cidade e coordenadas.
 * Tudo offline: nenhuma chamada a geocodificador, nenhuma chave, nenhum dado de membro sai do aparelho.
 *
 * Entra: cidades com 100 mil habitantes ou mais + todas as capitais (GeoNames, CC BY 4.0, via o pacote npm
 * `all-the-cities`). O nome do país vem em português do `Intl.DisplayNames('pt-BR')` do Node.
 *
 *   mkdir /tmp/geo && cd /tmp/geo && npm i all-the-cities
 *   node <repo>/scripts/gerar-cidades-mundo.mjs /tmp/geo <repo>/src/data/worldCities.ts [<tyto.mobile>/assets/data/world_cities.tsv]
 *
 * Formato (o mesmo no site e no app; leitores em `src/utils/worldCities.ts` e `lib/domain/world_cities.dart`):
 *   =IN<TAB>Índia                                         ← país (código ISO do GeoNames, nome em pt-BR)
 *   IN<TAB>Nova Délhi<TAB>28.6358<TAB>77.2245<TAB>317797<TAB>New Delhi   ← cidade (o último campo, opcional, é o nome original)
 * Cidades em ordem de população. O código é o ISO do GeoNames ("GB", não o "UK" do site): quem lê faz o de-para.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [dir, outTs, outTsv] = process.argv.slice(2);
if (!dir || !outTs) {
  console.error('uso: node gerar-cidades-mundo.mjs <pasta-com-node_modules> <saida.ts> [saida.tsv]');
  process.exit(1);
}
const require = createRequire(`${dir}/`);
const all = require('all-the-cities');

const MIN_POPULATION = 100000;
const countryNames = new Intl.DisplayNames(['pt-BR'], { type: 'region' });

// Nome em português de cidades que o GeoNames traz em inglês ou no idioma local ("PAÍS:nome original" → nome
// exibido). O nome original continua valendo na busca ("New Delhi" também acha Nova Délhi).
const NOMES_PT = {
  'IN:New Delhi': 'Nova Délhi', 'IN:Delhi': 'Délhi', 'IN:Mumbai': 'Mumbai', 'IN:Kolkata': 'Calcutá', 'IN:Chennai': 'Chennai',
  'CN:Beijing': 'Pequim', 'CN:Shanghai': 'Xangai', 'CN:Guangzhou': 'Cantão', 'CN:Nanjing': 'Nanquim', 'CN:Tianjin': 'Tianjin',
  'HK:Hong Kong': 'Hong Kong', 'MO:Macau': 'Macau', 'TW:Taipei': 'Taipé',
  'JP:Tokyo': 'Tóquio', 'JP:Kyoto': 'Quioto', 'JP:Osaka': 'Osaka', 'KR:Seoul': 'Seul', 'KP:Pyongyang': 'Pyongyang',
  'RU:Moscow': 'Moscou', 'RU:Saint Petersburg': 'São Petersburgo', 'UA:Kyiv': 'Kiev', 'BY:Minsk': 'Minsk',
  'EG:Cairo': 'Cairo', 'EG:Alexandria': 'Alexandria', 'MX:Mexico City': 'Cidade do México', 'GT:Guatemala City': 'Cidade da Guatemala',
  'PA:Panamá': 'Cidade do Panamá', 'CU:Havana': 'Havana', 'KW:Kuwait City': 'Cidade do Kuwait', 'VA:Vatican City': 'Cidade do Vaticano',
  'US:Washington, D.C.': 'Washington', 'US:New York City': 'Nova York', 'US:New Orleans': 'Nova Orleans', 'US:Philadelphia': 'Filadélfia',
  'IT:Rome': 'Roma', 'IT:Milan': 'Milão', 'IT:Naples': 'Nápoles', 'IT:Turin': 'Turim', 'IT:Florence': 'Florença', 'IT:Genoa': 'Gênova',
  'FR:Paris': 'Paris', 'FR:Marseille': 'Marselha', 'FR:Lyon': 'Lyon', 'FR:Toulouse': 'Toulouse', 'FR:Bordeaux': 'Bordéus',
  'DE:Berlin': 'Berlim', 'DE:Munich': 'Munique', 'DE:Hamburg': 'Hamburgo', 'DE:Köln': 'Colônia', 'DE:Frankfurt am Main': 'Frankfurt',
  'BE:Brussels': 'Bruxelas', 'BE:Antwerpen': 'Antuérpia', 'NL:Amsterdam': 'Amsterdã', 'NL:The Hague': 'Haia', 'AT:Vienna': 'Viena',
  'CH:Bern': 'Berna', 'CH:Genève': 'Genebra', 'CH:Zürich': 'Zurique', 'PL:Warsaw': 'Varsóvia', 'PL:Kraków': 'Cracóvia',
  'CZ:Prague': 'Praga', 'HU:Budapest': 'Budapeste', 'RO:Bucharest': 'Bucareste', 'RS:Belgrade': 'Belgrado', 'BG:Sofia': 'Sófia',
  'GR:Athens': 'Atenas', 'DK:Copenhagen': 'Copenhague', 'SE:Stockholm': 'Estocolmo', 'NO:Oslo': 'Oslo', 'FI:Helsinki': 'Helsinque',
  'LT:Vilnius': 'Vílnius', 'MD:Chisinau': 'Chisinau', 'HR:Zagreb': 'Zagreb', 'IS:Reykjavík': 'Reykjavík',
  'TR:Istanbul': 'Istambul', 'TR:Ankara': 'Ancara', 'IR:Tehran': 'Teerã', 'IQ:Baghdad': 'Bagdá', 'SA:Riyadh': 'Riad', 'SA:Mecca': 'Meca',
  'IL:Jerusalem': 'Jerusalém', 'IL:Tel Aviv': 'Tel Aviv', 'LB:Beirut': 'Beirute', 'SY:Damascus': 'Damasco', 'JO:Amman': 'Amã',
  'AE:Dubai': 'Dubai', 'AE:Abu Dhabi': 'Abu Dhabi', 'QA:Doha': 'Doha', 'OM:Muscat': 'Mascate', 'YE:Sanaa': 'Saná',
  'AF:Kabul': 'Cabul', 'PK:Islamabad': 'Islamabad', 'PK:Karachi': 'Karachi', 'BD:Dhaka': 'Daca', 'NP:Kathmandu': 'Katmandu',
  'LK:Colombo': 'Colombo', 'MN:Ulan Bator': 'Ulan Bator', 'TH:Bangkok': 'Bangkok', 'VN:Hanoi': 'Hanói', 'VN:Ho Chi Minh City': 'Cidade de Ho Chi Minh',
  'SG:Singapore': 'Singapura', 'ID:Jakarta': 'Jacarta', 'PH:Manila': 'Manila', 'KH:Phnom Penh': 'Phnom Penh',
  'AU:Sydney': 'Sydney', 'NZ:Wellington': 'Wellington', 'CA:Montréal': 'Montreal', 'CA:Québec': 'Quebec',
  'ZA:Cape Town': 'Cidade do Cabo', 'ZA:Johannesburg': 'Joanesburgo', 'ZA:Pretoria': 'Pretória', 'ET:Addis Ababa': 'Adis Abeba',
  'DZ:Algiers': 'Argel', 'TN:Tunis': 'Túnis', 'LY:Tripoli': 'Trípoli', 'SD:Khartoum': 'Cartum', 'KE:Nairobi': 'Nairóbi',
  'SN:Dakar': 'Dacar', 'MZ:Maputo': 'Maputo', 'AO:Luanda': 'Luanda', 'CV:Praia': 'Praia', 'GW:Bissau': 'Bissau', 'TL:Dili': 'Díli',
  'CO:Bogotá': 'Bogotá', 'PE:Lima': 'Lima', 'CL:Santiago': 'Santiago', 'AR:Buenos Aires': 'Buenos Aires', 'UY:Montevideo': 'Montevidéu',
  'PY:Asunción': 'Assunção', 'BO:La Paz': 'La Paz', 'EC:Quito': 'Quito', 'VE:Caracas': 'Caracas',
  'GE:Tbilisi': 'Tbilisi', 'AM:Yerevan': 'Erevan', 'AZ:Baku': 'Baku', 'UZ:Tashkent': 'Tashkent', 'KZ:Nur-Sultan': 'Astana',
  'PT:Lisbon': 'Lisboa', 'GB:London': 'Londres', 'GB:Edinburgh': 'Edimburgo', 'ES:Sevilla': 'Sevilha', 'ES:Zaragoza': 'Saragoça',
  'MA:Marrakesh': 'Marrakech', 'MA:Fès': 'Fez', 'MA:Tangier': 'Tânger',
};

const clean = (text) => text.replace(/[\t\n\r=]/g, ' ').trim();
const chosen = all.filter((city) => city.population >= MIN_POPULATION || city.featureCode === 'PPLC');
chosen.sort((a, b) => b.population - a.population);

const used = new Set();
const cityLines = [];
for (const city of chosen) {
  const original = clean(city.name);
  const shown = NOMES_PT[`${city.country}:${city.name}`] ?? original;
  const [lng, lat] = city.loc.coordinates;
  if (NOMES_PT[`${city.country}:${city.name}`]) used.add(`${city.country}:${city.name}`);
  const alias = shown !== original ? `\t${original}` : '';
  cityLines.push(`${city.country}\t${shown}\t${lat.toFixed(4)}\t${lng.toFixed(4)}\t${city.population}${alias}`);
}
const unused = Object.keys(NOMES_PT).filter((key) => !used.has(key));
if (unused.length) console.warn(`nomes em português sem cidade correspondente: ${unused.join(', ')}`);

const codes = [...new Set(chosen.map((city) => city.country))].sort();
const countryLines = codes.map((code) => `=${code}\t${clean(countryNames.of(code) ?? code)}`);
const body = [...countryLines, ...cityLines].join('\n');

writeFileSync(
  outTs,
  `// GERADO por scripts/gerar-cidades-mundo.mjs — não edite à mão.\n` +
    `// ${cityLines.length} cidades (100 mil habitantes ou mais, e todas as capitais) em ${codes.length} países.\n` +
    `// Fonte: GeoNames (https://www.geonames.org), licença CC BY 4.0; nomes de país: Intl.DisplayNames pt-BR.\n` +
    `export const WORLD_CITY_ROWS = ${JSON.stringify(body)};\n`
);
if (outTsv) {
  mkdirSync(dirname(outTsv), { recursive: true });
  writeFileSync(outTsv, `${body}\n`);
}
console.log(`${cityLines.length} cidades, ${codes.length} países`);
