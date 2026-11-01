// Semeia no emulador do Firestore (porta 8080, projeto demo-tyto) Pólis e membros fictícios para
// conferir o /mapa-polis. Uso: node semear-polis.cjs   (depois de `iniciar.sh` da skill verificar-visual)
// Dados 100% sintéticos; nunca aponta para o Firebase real.
const FS = 'http://127.0.0.1:8080/v1/projects/demo-tyto/databases/(default)/documents';
const val = (v) => (v && typeof v === 'object' && !v.point && !v.time ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : v && v.point ? { mapValue: { fields: { lat: { doubleValue: v.point[0] }, lng: { doubleValue: v.point[1] } } } } : v && v.time ? { timestampValue: v.time } : v === null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v });
const put = (path, obj) =>
  fetch(`${FS}/${path}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, val(v)])) }),
  });

// [id, nome, país, membros, cidade?, lat?, lng?] — sem lat/lng, o mapa usa o centro do país (provisório).
const POLIS = [
  ['p-sp', 'Pólis São Paulo', 'BR', 5, 'São Paulo', -23.5475, -46.6361],
  ['p-rj', 'Pólis Rio', 'BR', 3],
  ['p-bsb', 'Pólis Brasília', 'BR', 2],
  ['p-nyc', 'Pólis New York', 'US', 2, 'New York City', 40.7143, -74.006],
  ['p-sf', 'Pólis Bay Area', 'US', 1],
  ['p-lis', 'Pólis Lisboa', 'PT', 4, 'Lisbon', 38.7167, -9.1333],
  ['p-mad', 'Pólis Madrid', 'ES', 1],
  ['p-cas', 'Pólis Casablanca', 'MA', 2],
  ['p-dub', 'Pólis Dublin', 'IE', 1],
  ['p-lon', 'Pólis Londres', 'UK', 2],
  ['p-vazia', 'Pólis Vazia (não deve aparecer)', 'BR', 0],
];

(async () => {
  let n = 0;
  for (const [id, name, countryCode, members, cityName, lat, lng] of POLIS) {
    await put(`polis/${id}`, { name, countryCode, tribunoUid: id === 'p-lis' ? 'membro-9' : '', ...(lat !== undefined ? { cityName, lat, lng } : {}) });
    for (let i = 0; i < members; i++) {
      n += 1;
      await put(`users/membro-${n}`, { uid: `membro-${n}`, name: `Membro ${n}`, polisId: id, tier: 'Neófito' });
    }
  }
  // Cartão da Pólis: missões locais e um evento em andamento em Lisboa.
  await put('polis_missions/m1', { polisId: 'p-lis', polisName: 'Pólis Lisboa', title: 'Mutirão de código', countryCode: 'PT' });
  await put('polis_missions/m2', { polisId: 'p-lis', polisName: 'Pólis Lisboa', title: 'Aula aberta', countryCode: 'PT' });
  const hoje = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  await put('community_events/ev1', { type: 'hackathon', name: 'Hackathon Lisboa', scope: 'polis', polisId: 'p-lis', countryCode: 'PT', startDate: iso(new Date(hoje.getTime() - 86400000)), endDate: iso(new Date(hoje.getTime() + 5 * 86400000)), createdByUid: 'x', createdByName: 'X' });
  // Efeitos: um pulso (missão concluída em Lisboa) e um desafio ativo São Paulo ↔ Lisboa.
  const agora = new Date().toISOString();
  await put('map_pulses/pulso1', { kind: 'mission_completed', at: { point: [38.7167, -9.1333] }, cityName: 'Lisbon', startedAt: { time: agora } });
  await put('map_connections/duel_1', { kind: 'duel', state: 'active', from: { point: [-23.5475, -46.6361] }, to: { point: [38.7167, -9.1333] }, startedAt: { time: agora }, endedAt: null });
  // Projetos (território derivado do líder): dois liderados por membros de São Paulo (membro-1/2), um por Lisboa.
  await put('project_stats/proj-a', { title: 'Equipe Alfa', members: { 'membro-1': 'leader' } });
  await put('project_stats/proj-b', { title: 'Equipe Beta', members: { 'membro-2': 'leader', 'membro-3': 'partner' } });
  await put('project_stats/proj-c', { title: 'Projeto Lisboa', members: { 'membro-19': 'leader' } });
  // Camada de equipes: duas equipes em Lisboa (ponto repartido), uma em São Paulo e uma em New York.
  const cliente = (id, team, nome, cidade, lat, lng) => put(`map_clients/${id}`, { projectId: team, teamId: team, teamName: nome, cityName: cidade, lat, lng, createdBy: 'x', createdAt: { time: '2026-01-01T00:00:00Z' } });
  await cliente('k1', 'proj-a', 'Equipe Alfa', 'Lisbon', 38.7167, -9.1333);
  await cliente('k2', 'proj-b', 'Equipe Beta', 'Lisbon', 38.7167, -9.1333);
  await cliente('k3', 'proj-a', 'Equipe Alfa', 'São Paulo', -23.5475, -46.6361);
  await cliente('k4', 'proj-b', 'Equipe Beta', 'New York City', 40.7143, -74.006);
  console.log(`semeadas ${POLIS.length} Pólis e ${n} membros`);
})();
