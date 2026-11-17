/**
 * REST mínimo contra o emulador do Firestore/Auth — sem SDK nem `firebase-admin`, só `fetch`, para
 * `verificar-controle-acesso.mjs` não precisar de uma dependência nova. `'owner'` como token é o
 * bypass de admin que o próprio emulador reconhece (serve só para semear dados de teste).
 */
export const FS = 'http://127.0.0.1:8080/v1/projects/demo-tyto/databases/(default)/documents';
export const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake';
export const val = (v) => v === null ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
export const fields = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
export async function user(email) {
  const r = await fetch(AUTH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'senha1234' }) });
  const j = await r.json(); return { uid: j.localId, token: j.idToken, email };
}
const H = (t) => ({ 'content-type': 'application/json', authorization: `Bearer ${t}` });
// escrita completa (create/overwrite) — equivale a setDoc
export async function set(path, body, token) {
  const r = await fetch(`${FS}/${path}`, { method: 'PATCH', headers: H(token), body: JSON.stringify(fields(body)) });
  return r.status;
}
// atualização parcial com updateMask (o ataque do laudo): só os campos citados, doc precisa existir
export async function patch(path, body, token) {
  const mask = Object.keys(body).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const r = await fetch(`${FS}/${path}?${mask}&currentDocument.exists=true`, { method: 'PATCH', headers: H(token), body: JSON.stringify(fields(body)) });
  return r.status;
}
export async function get(path, token) {
  const r = await fetch(`${FS}/${path}`, { headers: H(token) });
  return { status: r.status, body: r.status === 200 ? await r.json() : null };
}
export async function list(coll, token, pageSize = 5) {
  const r = await fetch(`${FS}/${coll}?pageSize=${pageSize}`, { headers: H(token) });
  const j = r.status === 200 ? await r.json() : null;
  return { status: r.status, n: j?.documents?.length ?? 0 };
}
export async function del(path, token) {
  const r = await fetch(`${FS}/${path}`, { method: 'DELETE', headers: H(token) });
  return r.status;
}
export const ok = (s) => s >= 200 && s < 300;
