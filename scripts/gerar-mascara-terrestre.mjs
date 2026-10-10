/**
 * Gera `src/data/landMask.ts`: máscara terra/mar do globo da página de mapa, em grade de 1° (360×180),
 * 1 bit por célula, em base64. Os dados vêm do Natural Earth (`world-atlas`, domínio público).
 *
 * Rode só quando quiser refazer a máscara (o arquivo gerado é versionado):
 *   mkdir /tmp/geo && cd /tmp/geo && npm i world-atlas@2 topojson-client d3-geo
 *   node <repo>/scripts/gerar-mascara-terrestre.mjs /tmp/geo <repo>/src/data/landMask.ts
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error('uso: node gerar-mascara-terrestre.mjs <pasta-com-node_modules> <saida.ts>');
  process.exit(1);
}
const require = createRequire(`${dir}/`);
const { feature } = require('topojson-client');
const { geoContains } = require('d3-geo');
const topo = JSON.parse(readFileSync(`${dir}/node_modules/world-atlas/land-110m.json`, 'utf8'));
const land = feature(topo, topo.objects.land);

const W = 360, H = 180;
const bits = new Uint8Array(Math.ceil((W * H) / 8));
let count = 0;
for (let row = 0; row < H; row++) {
  const lat = 90 - row - 0.5; // topo = 90°N
  for (let col = 0; col < W; col++) {
    const lng = -180 + col + 0.5;
    if (geoContains(land, [lng, lat])) {
      bits[(row * W + col) >> 3] |= 1 << ((row * W + col) & 7);
      count++;
    }
  }
}
const base64 = Buffer.from(bits).toString('base64');
writeFileSync(
  out,
  `// GERADO por scripts/gerar-mascara-terrestre.mjs — não edite à mão.\n` +
    `// Grade de 1° (${W}×${H}), linha 0 = 90°N, coluna 0 = 180°O, 1 bit por célula (LSB primeiro). ${count} células de terra.\n` +
    `export const LAND_MASK_WIDTH = ${W};\nexport const LAND_MASK_HEIGHT = ${H};\n` +
    `export const LAND_MASK_BASE64 =\n  '${base64}';\n`
);
console.log(`terra: ${count} células de ${W * H}; base64: ${base64.length} caracteres`);
