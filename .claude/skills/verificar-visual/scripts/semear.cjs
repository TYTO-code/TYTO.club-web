// Cria um usuário no emulador de Auth e o documento users/{uid} no Firestore (regras ignoradas
// com Bearer owner). Uso: node semear.cjs [--tier Oficial] [--xp 1200000] [--no-admin] [--no-conselheiro]
// Imprime JSON {email,senha,uid}. Dados fictícios; nunca aponta para Firebase real.
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes('--no-' + n);
const AUTH = 'http://127.0.0.1:9099', FS = 'http://127.0.0.1:8080';
const email = arg('email', 'teste@tyto.club'), senha = 'senha1234';
const campo = (v) => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
(async () => {
  let r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: senha, displayName: 'Membro Teste' }) });
  let j = await r.json();
  if (j.error) { // já existe: entra
    r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: senha, returnSecureToken: true }) });
    j = await r.json();
  }
  const uid = j.localId;
  const doc = { uid, name: 'Membro Teste', email, tier: arg('tier', 'Oficial'), xp: Number(arg('xp', '409600')),
    dracmas: 1000, admin: !flag('admin'), conselheiro: !flag('conselheiro'), countryCode: 'BR', nationality: 'Brasil',
    status: 'AVAILABLE', locale: 'pt', role: 'member' };
  const fields = Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, campo(v)]));
  const d = await fetch(`${FS}/v1/projects/demo-tyto/databases/(default)/documents/users/${uid}`, {
    method: 'PATCH', headers: { 'content-type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
  if (!d.ok) { console.error('falha ao gravar users/' + uid, d.status); process.exit(1); }
  console.log(JSON.stringify({ email, senha, uid }));
})();
