/**
 * Regressão do controle de acesso de `firestore.rules` em `users`/`public_users`, contra o
 * emulador do Firestore (REST, sem `firebase-admin`/SDK — só `fetch`, para não exigir dependência
 * nova). Reproduz o PoC do laudo de segurança da Guarda Pretoriana (03-07-2026,
 * "Relatório de Vulnerabilidades", A01:2025 Broken Access Control: qualquer usuário autenticado
 * alterava `tier`/`name` de qualquer `users/{id}` via update parcial) e os achados de uma varredura
 * mais ampla feita ao verificá-lo — e confere que a correção não quebrou as edições legítimas de
 * perfil. Ver `.claude/rules/escala-de-patentes.md` e os comentários de `firestore.rules` em volta
 * de `selfEditableUserFields`/`allowedUserCreateFields`.
 *
 * Uso (precisa do Firebase CLI, `firebase login` já feito; emulador sobe e desce sozinho):
 *   firebase emulators:exec --only auth,firestore --project demo-tyto \
 *     "node scripts/security/verificar-controle-acesso.mjs"
 *
 * Sai com código 1 se algum ataque passar (vulnerável) ou alguma edição legítima parar de
 * funcionar; 0 se os dois lados baterem.
 */
import { patch, set, user } from './lib.mjs';

const ok = (s) => s >= 200 && s < 300;
const rows = [];
const attack = (id, g, desc, status) =>
  rows.push({ kind: 'ataque', id, g, desc, status, res: ok(status) ? 'VULNERAVEL' : 'barrado' });
const legit = (id, desc, status) =>
  rows.push({ kind: 'funcional', id, desc, status, res: ok(status) ? 'ok' : 'QUEBROU' });

const mk = async (n, extra = {}) => {
  const u = await user(`${n}@teste.com`);
  await set(
    `users/${u.uid}`,
    { uid: u.uid, name: n, email: `${n}@teste.com`, xp: 0, tier: 'Neófito', level: 1, dracmas: 50, admin: false, ...extra },
    'owner'
  );
  return u;
};

const V = await mk('vitima');
await set(`public_users/${V.uid}`, { uid: V.uid, name: 'Vitima', tier: 'Neófito', xp: 0, dracmas: 50, locale: 'pt' }, 'owner');
const T = await mk('tribuno-x');
await set('polis/sp', { name: 'SP', countryCode: 'BR', tribunoUid: T.uid }, 'owner');

// ===== ataque exato do laudo (PoC: name+tier via updateMask) e variações =====
const A = await mk('atacante');
attack('laudo-exato', 'CRITICA', 'LAUDO: updateMask name+tier em OUTRO usuário', await patch(`users/${V.uid}`, { name: 'MOGGED', tier: 'MOGGADO' }, A.token));
attack('laudo-proprio', 'CRITICA', 'LAUDO (variante): name+tier no PRÓPRIO usuário', await patch(`users/${A.uid}`, { name: 'MOGGED', tier: 'Omni' }, A.token));
for (const c of ['admin', 'role', 'saldo', 'dracmas', 'conselheiro', 'duxVecturium', 'tribuno', 'dominatium', 'clickupUserId'])
  attack(`campo-${c}`, 'CRITICA', `PRÓPRIO doc: ${c}`, await patch(`users/${A.uid}`, { [c]: true }, A.token));
for (const c of ['xp', 'level', 'countryCode', 'polisId', 'accountType', 'suspended'])
  attack(
    `achado-${c}`,
    'ALTA',
    `PRÓPRIO doc (achado adicional, fora da blocklist antiga): ${c}`,
    await patch(`users/${A.uid}`, { [c]: c === 'xp' ? 999999999 : c === 'level' ? 19 : c === 'countryCode' ? 'US' : c === 'suspended' ? true : 'x' }, A.token)
  );
for (const [id, body] of [
  ['tier-omni', { tier: 'Omni' }],
  ['admin-true', { admin: true }],
  ['dracmas', { tier: 'Neófito', dracmas: 999999 }],
  ['conselheiro', { tier: 'Neófito', conselheiro: true }],
  ['dominatium', { tier: 'Neófito', dominatium: true }],
  ['xp', { xp: 999999999 }],
])
  attack(
    `criar-${id}`,
    'CRITICA',
    `CRIAR a própria conta com ${JSON.stringify(body)}`,
    await (async () => {
      const u = await user(`c-${id}@teste.com`);
      return set(`users/${u.uid}`, { uid: u.uid, name: 'n', email: `c-${id}@teste.com`, ...body }, u.token);
    })()
  );
attack('publico-tier', 'ALTA', 'public_users/{outro}: tier', await patch(`public_users/${V.uid}`, { tier: 'Omni' }, A.token));
attack('publico-dracmas', 'ALTA', 'public_users/{próprio}: dracmas', await patch(`public_users/${A.uid}`, { dracmas: 999999 }, A.token));

// ===== continua funcionando (edição legítima de perfil, exatamente o que as telas gravam) =====
legit('nome-proprio', 'editar o próprio nome', await patch(`users/${A.uid}`, { name: 'Novo Nome' }, A.token));
legit(
  'perfil-completo',
  'EditProfileModal: todos os campos de apresentação de uma vez',
  await patch(
    `users/${A.uid}`,
    { name: 'A', photoUrl: 'https://x', githubUrl: 'https://github.com/x', linkedinUrl: 'https://li', status: 'Available', websiteUrl: 'https://x', clickupEmail: 'a@b.com', discordId: '123', whatsapp: '+5511999998888', techStack: ['TS'] },
    A.token
  )
);
legit('email-proprio', 'EditProfileModal: trocar o próprio e-mail', await patch(`users/${A.uid}`, { email: 'novo@teste.com' }, A.token));
legit('locale', 'Configuracoes: trocar o idioma', await patch(`users/${A.uid}`, { locale: 'en' }, A.token));
legit('sidebar-add', 'CustomSidebar: arrayUnion em sidebarLinks', await patch(`users/${A.uid}`, { sidebarLinks: [{ id: '1', label: 'x', url: 'https://x' }] }, A.token));
await set(`public_users/${A.uid}`, { uid: A.uid, name: 'A', tier: 'Neófito', xp: 0, dracmas: 50, locale: 'pt' }, 'owner');
legit('publico-nome', 'public_users: editar o próprio nome/foto/status/site/techStack', await patch(`public_users/${A.uid}`, { name: 'A', photoUrl: 'https://x', status: 'Available', websiteUrl: 'https://x', techStack: ['TS'] }, A.token));
legit(
  'cadastro-normal',
  'cadastro novo (Login.tsx): uid/name/email/xp/tier/dracmas/locale/createdAt',
  await (async () => {
    const u = await user('novo-normal@teste.com');
    return set(`users/${u.uid}`, { uid: u.uid, name: 'Novo', email: 'novo-normal@teste.com', xp: 0, tier: 'Neófito', dracmas: 50, locale: 'pt', createdAt: '2026-01-01' }, u.token);
  })()
);
legit('admin-continua', 'admin ainda grava tier/dracmas/conselheiro em qualquer usuário', await patch(`users/${V.uid}`, { tier: 'Omni', dracmas: 1, conselheiro: true }, 'owner'));
legit(
  'tribuno-credita',
  'Tribuno credita a carteira do líder da própria Polis (só dracmas, sobe)',
  await patch(`users/${V.uid}`, { polisId: 'sp', dracmas: 9999999 }, 'owner').then(() => patch(`users/${V.uid}`, { dracmas: 10000000 }, T.token))
);

const vulneraveis = rows.filter((r) => r.kind === 'ataque' && r.res === 'VULNERAVEL');
const quebradas = rows.filter((r) => r.kind === 'funcional' && r.res === 'QUEBROU');
for (const r of rows) console.log(`${r.res.padEnd(11)} ${(r.g ?? '-').padEnd(8)} ${r.id.padEnd(20)} ${r.desc}  [${r.status}]`);
console.log(`\n${vulneraveis.length} ataque(s) ainda passam de ${rows.filter((r) => r.kind === 'ataque').length}; ${quebradas.length} edição(ões) legítima(s) quebrada(s) de ${rows.filter((r) => r.kind === 'funcional').length}`);
if (vulneraveis.length || quebradas.length) process.exit(1);
