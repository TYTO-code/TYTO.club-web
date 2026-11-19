/**
 * Regressão do cadastro de país novo por Conselheiro (`countries`, `reinos` e `polis` em `firestore.rules`),
 * contra o emulador. O lote (países + Reino-Colônia + Pólis) tem de passar; qualquer variação não.
 *
 *   firebase emulators:exec --only auth,firestore --project demo-tyto \
 *     "node scripts/security/verificar-pais-novo.mjs"
 */
import { fields, set, user, get, FS } from './lib.mjs';

const ok = (s) => s >= 200 && s < 300;
const DOCS = FS.replace(/\/documents$/, '/documents');
const name = (p) => `projects/demo-tyto/databases/(default)/documents/${p}`;
async function batch(token, writes) {
  const r = await fetch(`${DOCS.replace('/documents', '')}/documents:commit`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ writes: writes.map(([path, body]) => ({ update: { name: name(path), ...fields(body) }, currentDocument: { exists: false } })) }),
  });
  return r.status;
}
const results = [];
const check = (desc, status, expectOk) => results.push({ desc, status, pass: ok(status) === expectOk });

const owner = 'owner';
const a = await user(`cons-br-${Date.now()}@example.com`);
const b = await user(`membro-${Date.now()}@example.com`);
await set(`users/${a.uid}`, { name: 'Cons BR', conselheiro: true, countryCode: 'BR' }, owner);
await set(`users/${b.uid}`, { name: 'Membro', countryCode: 'BR' }, owner);

const country = (code, by, metro = 'BR') => [`countries/${code}`, { name: 'Argentina', createdByUid: by, createdAt: new Date().toISOString(), metropoleCountryCode: metro }];
const reino = (code, by, metro = 'BR') => [`reinos/${code}`, { metropoleCountryCode: metro, metropoleAssignedAt: new Date().toISOString(), metropoleAssignedByUid: by }];
const polis = (id, code) => [`polis/${id}`, { name: 'Buenos Aires', countryCode: code, cityName: 'Buenos Aires', lat: -34.6, lng: -58.38, tribunoUid: null }];

check('Conselheiro: país + reino + pólis em um lote', await batch(a.token, [country('AR', a.uid), reino('AR', a.uid), polis('p-ar', 'AR')]), true);
check('Conselheiro: segunda pólis na Colônia que administra', await set('polis/p-ar-2', { name: 'Córdoba', countryCode: 'AR', cityName: 'Córdoba', lat: -31.4, lng: -64.18, tribunoUid: null }, a.token), true);
check('Membro comum: não cadastra país', await batch(b.token, [country('CL', b.uid), reino('CL', b.uid), polis('p-cl', 'CL')]), false);
check('Conselheiro: país repetido (AR de novo)', await batch(a.token, [country('AR', a.uid), reino('AR', a.uid), polis('p-ar-3', 'AR')]), false);
check('Conselheiro: recadastrar país da lista fixa (US)', await batch(a.token, [country('US', a.uid), reino('US', a.uid), polis('p-us', 'US')]), false);
check('Conselheiro: país sem o reino no lote', await batch(a.token, [country('PE', a.uid), polis('p-pe', 'PE')]), false);
check('Conselheiro: metrópole de outro reino', await batch(a.token, [country('UY', a.uid, 'PT'), reino('UY', a.uid, 'PT'), polis('p-uy', 'UY')]), false);
check('Conselheiro: código inválido (ARG)', await batch(a.token, [country('ARG', a.uid), reino('ARG', a.uid), polis('p-arg', 'ARG')]), false);
check('Conselheiro: pólis em país sem Colônia sua (FR)', await set('polis/p-fr', { name: 'Paris', countryCode: 'FR', cityName: 'Paris', lat: 48.8, lng: 2.35, tribunoUid: null }, a.token), false);
check('Conselheiro: apagar o país', await fetch(`${FS}/countries/AR`, { method: 'DELETE', headers: { authorization: `Bearer ${a.token}` } }).then((r) => r.status), false);
const read = await get('countries/AR', b.token);
check('Membro comum lê countries/AR', read.status, true);

let bad = 0;
for (const r of results) { if (!r.pass) bad++; console.log(`${r.pass ? 'ok     ' : 'FALHOU '} ${r.desc} (HTTP ${r.status})`); }
console.log(bad ? `\n${bad} verificação(ões) falharam.` : '\nTudo certo.');
process.exit(bad ? 1 : 0);
