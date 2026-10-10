// Semeia no emulador do Firestore (porta 8080, projeto demo-tyto) Pólis e membros fictícios para
// conferir o /mapa-polis. Uso: node semear-polis.cjs   (depois de `iniciar.sh` da skill verificar-visual)
// Dados 100% sintéticos; nunca aponta para o Firebase real.
const FS = 'http://127.0.0.1:8080/v1/projects/demo-tyto/databases/(default)/documents';
const val = (v) => (typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v });
const put = (path, obj) =>
  fetch(`${FS}/${path}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, val(v)])) }),
  });

// [id, nome, país, membros, lat?, lng?] — sem lat/lng, o mapa usa o centro do país.
const POLIS = [
  ['p-sp', 'Pólis São Paulo', 'BR', 5, -23.55, -46.63],
  ['p-rj', 'Pólis Rio', 'BR', 3],
  ['p-bsb', 'Pólis Brasília', 'BR', 2],
  ['p-nyc', 'Pólis New York', 'US', 2],
  ['p-sf', 'Pólis Bay Area', 'US', 1],
  ['p-lis', 'Pólis Lisboa', 'PT', 4],
  ['p-mad', 'Pólis Madrid', 'ES', 1],
  ['p-cas', 'Pólis Casablanca', 'MA', 2],
  ['p-dub', 'Pólis Dublin', 'IE', 1],
  ['p-lon', 'Pólis Londres', 'UK', 2],
  ['p-vazia', 'Pólis Vazia (não deve aparecer)', 'BR', 0],
];

(async () => {
  let n = 0;
  for (const [id, name, countryCode, members, lat, lng] of POLIS) {
    await put(`polis/${id}`, { name, countryCode, tribunoUid: '', ...(lat !== undefined ? { lat, lng } : {}) });
    for (let i = 0; i < members; i++) {
      n += 1;
      await put(`users/membro-${n}`, { uid: `membro-${n}`, name: `Membro ${n}`, polisId: id, tier: 'Neófito' });
    }
  }
  console.log(`semeadas ${POLIS.length} Pólis e ${n} membros`);
})();
