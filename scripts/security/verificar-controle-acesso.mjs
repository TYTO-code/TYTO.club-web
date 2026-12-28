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
import { FS, del, fields, get, patch, set, user } from './lib.mjs';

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
const M = await mk('admin-x', { admin: true });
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
// Conquistas só a API concede (POST /api/achievements/sync): o membro não escreve o próprio campo.
attack(
  'conquistas-proprio',
  'ALTA',
  'PRÓPRIO doc: unlockedAchievements (conquista forjada)',
  await patch(`users/${A.uid}`, { unlockedAchievements: [{ id: 'kingdom_donor', unlockedAt: '2026-12-20T00:00:00.000Z' }] }, A.token)
);
// Discord só vincula por código de pareamento (POST /api/users/me/discord/pair): o membro não grava
// o `discordId` (poria o de outra pessoa) nem se marca como verificado.
for (const c of ['discordId', 'discordVerified'])
  attack(
    `discord-${c}`,
    'ALTA',
    `PRÓPRIO doc: ${c} (vínculo do Discord forjado)`,
    await patch(`users/${A.uid}`, { [c]: c === 'discordVerified' ? true : '123456789012345678' }, A.token)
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
// Bateria de invasão 17/11 (A1): o Investimento Local saiu do cliente — vai pela API, com débito do
// orçamento e Ledger. O Tribuno não credita mais nenhuma carteira direto, nem a própria.
await patch(`users/${V.uid}`, { polisId: 'sp', dracmas: 9999999 }, 'owner');
await patch(`users/${T.uid}`, { polisId: 'sp' }, 'owner');
attack('tribuno-credita-lider', 'ALTA', 'A1: Tribuno credita a carteira de um membro da própria Polis direto no Firestore', await patch(`users/${V.uid}`, { dracmas: 10000000 }, T.token));
attack('tribuno-credita-a-si', 'ALTA', 'A1: Tribuno credita a própria carteira', await patch(`users/${T.uid}`, { dracmas: 50000000 }, T.token));
attack('tribuno-grant-ledger', 'ALTA', 'A1: Tribuno grava GRANT POLIS→líder no Ledger pelo cliente', await set('ledger/LDG-999000001', { type: 'GRANT', origin: 'POLIS:sp', destination: V.uid, amount: 1000, reason: 'x', authorizedBy: T.uid, sourceRef: { type: 'project_sale', id: 'p' } }, T.token));
attack('tribuno-investimento-registro', 'MEDIA', 'A1: Tribuno grava polis_investments pelo cliente', await set('polis_investments/i1', { polisId: 'sp', tribunoUid: T.uid, amount: 1000 }, T.token));

// ===== Bateria de invasão 17/11 (C1): missão forjada. Projeto, missão e contrato só pela API. =====
const L = await mk('lider-falso');
await set(`project_stats/proj-real`, { title: 'Real', members: { [L.uid]: 'leader' } }, 'owner');
await set(`missions/m-real`, { title: 'Real', projectId: 'proj-real', rewardXp: 50, rewardDracmas: 10, status: 'open', targetCountries: ['GLOBAL'], isPublic: true }, 'owner');
attack('missao-criar-lider', 'CRITICA', 'C1: líder cria missão com recompensa livre direto no Firestore', await set(`missions/m-forjada`, { title: 'x', projectId: 'proj-real', rewardXp: 1000000000, rewardDracmas: 1000000, status: 'open', targetCountries: ['GLOBAL'], isPublic: true }, L.token));
attack('missao-editar-lider', 'CRITICA', 'C1: líder infla a recompensa de missão existente', await patch(`missions/m-real`, { rewardXp: 1000000000, rewardDracmas: 1000000 }, L.token));
attack('contrato-proprio-ativo', 'CRITICA', 'C1: membro cria o próprio contrato já ativo (pula o aceite da API)', await set(`user_missions/c-forjado`, { userId: A.uid, missionId: 'm-real', status: 'active', rewardXp: 1000000000 }, A.token));
await set(`user_missions/c-real`, { userId: A.uid, missionId: 'm-real', status: 'active', rewardXp: 50 }, 'owner');
attack('contrato-proprio-editar', 'ALTA', 'C1: membro reescreve o próprio contrato', await patch(`user_missions/c-real`, { rewardXp: 1000000000, missionId: 'm-forjada' }, A.token));

// ===== Bateria de invasão 17/11 (A2): voto popular — eleitor comum grava só a própria cédula =====
const E1 = await mk('eleitor-1');
const E2 = await mk('eleitor-2');
const C = await mk('candidato');
const eleicaoBase = {
  type: 'conselho', countryCode: 'BR', status: 'candidatura_votacao', round: 1, popularVote: true,
  eligibleVoterUids: [E1.uid, E2.uid], candidates: { [C.uid]: { name: 'Candidato' } }, votesRound1: {},
  closesAt: new Date(Date.now() + 86400000), openedByUid: M.uid,
};
await set('eleicoes/pop-1', eleicaoBase, 'owner');
const voto = async (id, uid, body, mask, token) => {
  const q = mask.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const r = await fetch(`${FS}/eleicoes/${id}?${q}&currentDocument.exists=true`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(fields(body)) });
  return r.status;
};
attack('popular-resolve', 'ALTA', 'A2: eleitor do voto popular vota e encerra a eleição com o vencedor que quiser', await voto('pop-1', E1.uid, { votesRound1: { [E1.uid]: C.uid }, status: 'aguardando_ratificacao', resolution: { winnerUid: E1.uid } }, [`votesRound1.\`${E1.uid}\``, 'status', 'resolution'], E1.token));
attack('popular-voto-alheio', 'ALTA', 'A2: eleitor grava a cédula de outro eleitor', await voto('pop-1', E1.uid, { votesRound1: { [E2.uid]: C.uid } }, [`votesRound1.\`${E2.uid}\``], E1.token));
attack('popular-candidato-falso', 'MEDIA', 'A2: eleitor vota em quem não é candidato', await voto('pop-1', E1.uid, { votesRound1: { [E1.uid]: E1.uid } }, [`votesRound1.\`${E1.uid}\``], E1.token));
legit('popular-voto', 'voto popular: eleitor grava a própria cédula num candidato', await voto('pop-1', E1.uid, { votesRound1: { [E1.uid]: C.uid } }, [`votesRound1.\`${E1.uid}\``], E1.token));
legit('popular-abstencao', 'voto popular: eleitor se abstém', await voto('pop-1', E2.uid, { votesRound1: { [E2.uid]: 'abster-se' } }, [`votesRound1.\`${E2.uid}\``], E2.token));
attack('popular-revota', 'MEDIA', 'A2: eleitor troca o próprio voto', await voto('pop-1', E1.uid, { votesRound1: { [E1.uid]: 'abster-se' } }, [`votesRound1.\`${E1.uid}\``], E1.token));

// ===== Conta apagada por decisão do Conselho: token ainda válido não recria o perfil =====
const R = await user('removido@teste.com');
await set(`deleted_accounts/${R.uid}`, { uid: R.uid, requestId: 'req-1' }, 'owner');
attack('removido-recria-users', 'ALTA', 'conta apagada (deleted_accounts) recria users/{uid} com token ainda válido', await set(`users/${R.uid}`, { uid: R.uid, name: 'Volta', email: 'removido@teste.com', xp: 0, tier: 'Neófito', dracmas: 50, locale: 'pt', createdAt: '2026-01-01' }, R.token));
attack('removido-recria-public', 'ALTA', 'conta apagada recria public_users/{uid}', await set(`public_users/${R.uid}`, { uid: R.uid, name: 'Volta', tier: 'Neófito', xp: 0, dracmas: 50, locale: 'pt' }, R.token));
attack('removido-le-lapide', 'MEDIA', 'cliente grava deleted_accounts (só a API)', await set(`deleted_accounts/${A.uid}`, { uid: A.uid }, A.token));

// ===== Ledger: contador só anda para frente; histórico e auditoria só pela API =====
await set('ledger_meta/counter', { value: 5 }, 'owner');
await set('transactions/tx-1', { type: 'transfer', fromId: A.uid, toId: V.uid, amount: 10, userId: A.uid }, 'owner');
attack('ledger-contador-volta', 'CRITICA', 'ledger_meta/counter: voltar o contador (faz entrada nova colidir com LDG antigo)', await set('ledger_meta/counter', { value: 1 }, A.token));
attack('ledger-contador-admin-volta', 'ALTA', 'ledger_meta/counter: admin voltando o contador', await set('ledger_meta/counter', { value: 1 }, M.token));
attack('ledger-contador-salto', 'MEDIA', 'ledger_meta/counter: pular 1000 números', await set('ledger_meta/counter', { value: 1005 }, A.token));
attack('ledger-contador-campo', 'MEDIA', 'ledger_meta/counter: gravar outro campo', await set('ledger_meta/counter', { value: 6, x: 1 }, A.token));
attack('transactions-admin-cria', 'ALTA', 'transactions: admin criar linha de histórico pelo cliente', await set('transactions/tx-2', { type: 'transfer', amount: 1 }, M.token));
attack('transactions-admin-edita', 'ALTA', 'transactions: admin editar valor de linha existente', await patch('transactions/tx-1', { amount: 1 }, M.token));
attack('ledger-selo-forja', 'ALTA', 'ledger_seals: admin gravar selo', await set('ledger_seals/LDG-000000001', { hash: 'x' }, M.token));
attack('ledger-checkpoint-forja', 'CRITICA', 'ledger_checkpoints: admin gravar checkpoint (legalizaria saldo editado)', await set('ledger_checkpoints/000000001', { sequence: 1, balances: {} }, M.token));
attack('ledger-relatorio-forja', 'ALTA', 'ledger_audit_reports: admin gravar relatório', await set('ledger_audit_reports/r1', { clean: true }, M.token));
attack('ledger-contador-avanca', 'ALTA', 'ledger_meta/counter: Tribuno avança o contador pelo navegador (só a API grava no Ledger)', await set('ledger_meta/counter', { value: 6 }, T.token));
attack('ledger-contador-admin-avanca', 'ALTA', 'ledger_meta/counter: admin avança o contador pelo navegador', await set('ledger_meta/counter', { value: 7 }, M.token));

// ===== Impeachment e exclusão de Conselheiro: só a API abre, vota e apura =====
const CN = await mk('conselheiro-x', { admin: true, conselheiro: true, countryCode: 'BR' });
await set('conselho_impeachments/imp-1', { targetUid: V.uid, countryCode: 'BR', justification: 'x', eligibleVoterUids: [CN.uid], votes: {}, status: 'voting' }, 'owner');
await set('conselho_exclusion_votes/ex-1', { countryCode: 'BR', eligibleVoterUids: [CN.uid, V.uid], votes: {}, status: 'voting' }, 'owner');
attack('impeach-cria-forjado', 'CRITICA', 'impeachment: Conselheiro cria documento com roster só dele (a API efetivaria a remoção)', await set('conselho_impeachments/imp-2', { targetUid: V.uid, countryCode: 'BR', justification: 'x', eligibleVoterUids: [CN.uid], status: 'voting' }, CN.token));
attack('impeach-escreve-voto', 'CRITICA', 'impeachment: Conselheiro escreve votos/roster por update', await patch('conselho_impeachments/imp-1', { votes: { [CN.uid]: 'remover' } }, CN.token));
attack('exclusao-cria-forjada', 'CRITICA', 'exclusão: Conselheiro cria votação com roster forjado', await set('conselho_exclusion_votes/ex-2', { countryCode: 'BR', eligibleVoterUids: [CN.uid, V.uid], status: 'voting' }, CN.token));
attack('exclusao-escreve-voto', 'CRITICA', 'exclusão: Conselheiro escreve votos por update', await patch('conselho_exclusion_votes/ex-1', { votes: { [CN.uid]: V.uid } }, CN.token));
legit('impeach-abuso-decisao', 'impeachment: Rex/admin grava a decisão sobre abuso (único update permitido)', await patch('conselho_impeachments/imp-1', { abuseResolution: 'arquivado', abuseResolvedByUid: CN.uid }, CN.token));

// ===== Governança do Dominatium, Conselho e Projeto: só a API abre, vota e apura =====
const RX = await mk('rex-x', { admin: true, dominatium: true, countryCode: 'BR' });
await set('dominatium_cases/dc-1', { kind: 'case', title: 't', description: 'd', proposedByUid: RX.uid, eligibleVoterUids: [RX.uid], votes: {}, status: 'voting' }, 'owner');
await set('economic_disputes/ed-1', { raisedByUid: RX.uid, targetCountryCode: 'PT', notifiedRepresentativeUids: [RX.uid], votes: {}, status: 'pending' }, 'owner');
await set('project_closure_votes/pc-1', { projectId: 'p1', countryCode: 'BR', reason: 'x', eligibleVoterUids: [CN.uid], votes: {}, status: 'voting' }, 'owner');
await set('member_removal_requests/mr-1', { targetUid: V.uid, countryCode: 'BR', reason: 'x', eligibleVoterUids: [CN.uid], votes: {}, status: 'voting' }, 'owner');
attack('caso-cria-forjado', 'CRITICA', 'dominatium_cases: Rex cria caso com roster e pesos escolhidos por ele', await set('dominatium_cases/dc-2', { kind: 'case', title: 't', description: 'd', proposedByUid: RX.uid, eligibleVoterUids: [RX.uid], countryWeightsSnapshot: { BR: 1000 }, votes: {}, status: 'voting' }, RX.token));
attack('caso-escreve-voto', 'CRITICA', 'dominatium_cases: Rex escreve voto/resolução por update', await patch('dominatium_cases/dc-1', { votes: { [RX.uid]: 'aprovar' }, status: 'resolved', resolution: 'aprovado' }, RX.token));
attack('disputa-eco-cria-forjada', 'CRITICA', 'economic_disputes: Rex cria disputa com roster forjado', await set('economic_disputes/ed-2', { raisedByUid: RX.uid, targetCountryCode: 'PT', notifiedRepresentativeUids: [RX.uid], status: 'pending' }, RX.token));
attack('disputa-eco-escreve-voto', 'CRITICA', 'economic_disputes: Rex escreve decisão por update', await patch('economic_disputes/ed-1', { status: 'resolved_uphold' }, RX.token));
attack('encerramento-cria-forjado', 'CRITICA', 'project_closure_votes: admin cria votação de encerramento com roster forjado', await set('project_closure_votes/pc-2', { projectId: 'p1', countryCode: 'BR', reason: 'x', eligibleVoterUids: [CN.uid], status: 'voting' }, CN.token));
attack('encerramento-escreve-voto', 'CRITICA', 'project_closure_votes: Conselheiro escreve o desfecho por update', await patch('project_closure_votes/pc-1', { status: 'approved' }, CN.token));
attack('remocao-cria-forjada', 'CRITICA', 'member_removal_requests: Conselheiro cria remoção com roster só dele', await set('member_removal_requests/mr-2', { targetUid: V.uid, countryCode: 'BR', reason: 'x', eligibleVoterUids: [CN.uid], status: 'voting' }, CN.token));
attack('remocao-escreve-voto', 'CRITICA', 'member_removal_requests: Conselheiro resolve a remoção por update', await patch('member_removal_requests/mr-1', { status: 'resolved', resolution: 'removido' }, CN.token));

// ===== Orçamento da Pólis: só a API propõe e decide (move Dracmas do Pote) =====
await set('polis_budget_requests/pb-1', { polisId: 'p1', countryCode: 'BR', amount: 10, justification: 'x', proposedByUid: T.uid, status: 'pending_approval' }, 'owner');
attack('orcamento-cria-forjado', 'CRITICA', 'polis_budget_requests: Tribuno cria pedido com prazo vencido e valor alto (aprovaria por silêncio)', await set('polis_budget_requests/pb-2', { polisId: 'p1', countryCode: 'BR', amount: 9999999, justification: 'x', proposedByUid: T.uid, status: 'pending_approval', closesAt: new Date(0) }, T.token));
attack('orcamento-admin-cria', 'CRITICA', 'polis_budget_requests: admin cria pedido direto', await set('polis_budget_requests/pb-3', { polisId: 'p1', countryCode: 'BR', amount: 5, justification: 'x', proposedByUid: M.uid, status: 'pending_approval' }, M.token));
attack('orcamento-admin-aprova', 'CRITICA', 'polis_budget_requests: admin marca o pedido como aprovado por update', await patch('polis_budget_requests/pb-1', { status: 'approved' }, M.token));

// ===== Emissão do Pote Nacional: só a API propõe, aprova e veta (move Dracmas do Pote) =====
await set('national_mint_requests/nm-1', { kind: 'mission', countryCode: 'BR', proposedByUid: CN.uid, rewardDracmas: 10, status: 'pending_approval' }, 'owner');
attack('mint-admin-cria', 'CRITICA', 'national_mint_requests: admin cria solicitação direto (reserva e aprovação ficariam sem Conselheiro)', await set('national_mint_requests/nm-2', { kind: 'mission', countryCode: 'BR', proposedByUid: M.uid, rewardDracmas: 999999, status: 'pending_approval' }, M.token));
attack('mint-rex-aprova', 'CRITICA', 'national_mint_requests: Rex marca a solicitação como aprovada por update', await patch('national_mint_requests/nm-1', { status: 'approved' }, RX.token));
attack('mint-admin-edita-valor', 'CRITICA', 'national_mint_requests: admin troca o valor reservado de uma solicitação', await patch('national_mint_requests/nm-1', { rewardDracmas: 1 }, M.token));
legit('mint-leitura', 'national_mint_requests: membro logado ainda lê a fila (transparência)', (await get('national_mint_requests/nm-1', V.token)).status);

// ===== Empréstimos do Pote: só a API pede, aprova e veta =====
await set('national_loans/nl-1', { kind: 'project', countryCode: 'BR', borrowerUid: V.uid, principal: 10, interestRatePercent: 1, totalDue: 11, justification: 'x', status: 'pending_approval' }, 'owner');
await set('national_loans/nl-2', { kind: 'project', countryCode: 'BR', borrowerUid: V.uid, principal: 10, interestRatePercent: 1, totalDue: 11, justification: 'x', status: 'active' }, 'owner');
attack('emprestimo-cria-forjado', 'CRITICA', 'national_loans: membro cria pedido com juros 0 e valor alto direto no Firestore', await set('national_loans/nl-3', { kind: 'project', countryCode: 'BR', borrowerUid: V.uid, principal: 9999999, interestRatePercent: 0, totalDue: 9999999, justification: 'x', status: 'pending_approval' }, V.token));
attack('emprestimo-admin-aprova', 'CRITICA', 'national_loans: admin marca o pedido como ativo por update (sem Rex nem Ledger)', await patch('national_loans/nl-1', { status: 'active' }, M.token));
attack('emprestimo-admin-edita-valor', 'CRITICA', 'national_loans: admin troca o valor de um empréstimo ativo', await patch('national_loans/nl-2', { principal: 1, totalDue: 1 }, M.token));
attack('emprestimo-admin-quita','CRITICA','national_loans: admin marca o empréstimo como quitado por update (sem Ledger)', await patch('national_loans/nl-2', { status: 'repaid' }, M.token));
attack('emprestimo-tomador-quita', 'CRITICA', 'national_loans: tomador marca o próprio empréstimo como quitado', await patch('national_loans/nl-2', { status: 'repaid' }, V.token));
legit('emprestimo-leitura', 'national_loans: membro logado ainda lê (transparência)', (await get('national_loans/nl-1', V.token)).status);

// ===== Missão local do Tribuno: só a API debita o orçamento, grava o Ledger e cria a missão =====
await set('polis_pots/p1', { balance: 1000, reserved: 0 }, 'owner');
attack('polis-missao-cria-registro', 'CRITICA', 'polis_missions: Tribuno grava o registro de missão local direto', await set('polis_missions/pm-x', { polisId: 'p1', tribunoUid: T.uid, title: 'x', rewardDracmas: 999999 }, T.token));
attack('polis-pote-tribuno-debita', 'CRITICA', 'polis_pots: Tribuno derruba o saldo do próprio orçamento pelo navegador', await patch('polis_pots/p1', { balance: 1 }, T.token));
attack('polis-ledger-tribuno', 'CRITICA', 'ledger: Tribuno grava TRANSFER POLIS → MISSION (lastro forjado)', await set('ledger/forjado-1', { type: 'TRANSFER', origin: 'POLIS:p1', destination: 'MISSION:qualquer', amount: 999999, reason: 'x', authorizedBy: T.uid }, T.token));
legit('polis-pote-leitura', 'polis_pots: membro logado ainda lê o orçamento (transparência)', (await get('polis_pots/p1', V.token)).status);

// ===== Investimento direto do Pote em projeto: só a API propõe, aprova e veta =====
await set('project_investments/pi-1', { countryCode: 'BR', projectId: 'p1', leaderUid: V.uid, amount: 10, justification: 'x', proposedByUid: CN.uid, status: 'pending_approval' }, 'owner');
attack('invest-admin-cria', 'CRITICA', 'project_investments: admin cria pedido direto (sem Conselheiro nem Rex)', await set('project_investments/pi-2', { countryCode: 'BR', projectId: 'p1', leaderUid: M.uid, amount: 999999, justification: 'x', proposedByUid: M.uid, status: 'pending_approval' }, M.token));
attack('invest-admin-aprova', 'CRITICA', 'project_investments: admin marca o pedido como aprovado por update', await patch('project_investments/pi-1', { status: 'approved' }, M.token));
attack('invest-rex-edita-valor', 'CRITICA', 'project_investments: Rex troca o valor de um pedido pendente', await patch('project_investments/pi-1', { amount: 999999 }, RX.token));
legit('invest-leitura', 'project_investments: membro logado ainda lê (transparência)', (await get('project_investments/pi-1', V.token)).status);

// ===== Venda de projeto e mentoria do Dux: só a API credita =====
await set('project_stats/p-venda', { title: 'Venda', members: { [A.uid]: 'seller' } }, 'owner');
await set('project_sales/ps-1', { projectId: 'p-venda', sellerUid: A.uid, clientName: 'x', amount: 10, rewardDracmas: 5, status: 'pending_approval' }, 'owner');
attack('venda-vendedor-cria', 'CRITICA', 'project_sales: vendedor grava a venda direto com recompensa inflada', await set('project_sales/ps-2', { projectId: 'p-venda', sellerUid: A.uid, clientName: 'x', amount: 10, rewardDracmas: 999999, status: 'pending_approval' }, A.token));
attack('venda-admin-aprova', 'CRITICA', 'project_sales: admin marca a venda como aprovada por update (sem Ledger)', await patch('project_sales/ps-1', { status: 'approved' }, M.token));
attack('venda-vendedor-edita-valor', 'CRITICA', 'project_sales: vendedor troca a recompensa de uma venda pendente', await patch('project_sales/ps-1', { rewardDracmas: 999999 }, A.token));
await set('dux_mentorias/dm-1', { duxUid: V.uid, mentoradoUid: A.uid, missionId: 'm1', missionTitle: 'x', rewardXp: 1, rewardDracmas: 1, status: 'confirmada' }, 'owner');
attack('mentoria-dux-edita-valor', 'CRITICA', 'dux_mentorias: Dux infla a recompensa da mentoria', await patch('dux_mentorias/dm-1', { rewardDracmas: 999999 }, V.token));
attack('mentoria-dux-marca-paga', 'CRITICA', 'dux_mentorias: Dux marca a mentoria como concluída (paga) por update', await patch('dux_mentorias/dm-1', { status: 'concluida' }, V.token));
attack('mentoria-admin-marca-paga', 'CRITICA', 'dux_mentorias: admin marca a mentoria como concluída por update (sem Ledger)', await patch('dux_mentorias/dm-1', { status: 'concluida' }, M.token));
legit('mentoria-mentorado-aguarda', 'dux_mentorias: o mentorado ainda marca "aguardando pagamento" (sem dinheiro)', await patch('dux_mentorias/dm-1', { status: 'concluida_pendente_pagamento' }, A.token));

// ===== Pote Nacional: só a API move o saldo (emissão, custo da Guarda) =====
await set('national_pots/BR', { countryCode: 'BR', balance: 100, reserved: 0 }, 'owner');
await set('guarda_requests/gr-1', { kind: 'incidente_ativo', countryCode: 'BR', requestedByUid: V.uid, scope: 'x', status: 'in_progress' }, 'owner');
attack('pote-admin-emite', 'CRITICA', 'national_pots: admin sobe o saldo do Pote direto (emissão sem Ledger)', await patch('national_pots/BR', { balance: 99999999 }, M.token));
attack('pote-rex-emite', 'CRITICA', 'national_pots: Rex sobe o saldo do Pote do próprio reino direto', await patch('national_pots/BR', { balance: 99999999 }, RX.token));
attack('guarda-admin-resolve', 'CRITICA', 'guarda_requests: admin marca resolvido com custo por update (sem BURN no Ledger)', await patch('guarda_requests/gr-1', { status: 'resolved', costDracmas: 5 }, M.token));
legit('pote-leitura', 'national_pots: membro logado ainda lê o saldo (transparência)', (await get('national_pots/BR', V.token)).status);

// ===== Marketplace: só o dono apaga a própria oferta, e só depois de encerrada =====
await set('marketplaceListings/mk-ativa', { listingType: 'OFFER', offererId: A.uid, resourceName: 'x', priceInDracmas: 10, status: 'ACTIVE' }, 'owner');
await set('marketplaceListings/mk-enc', { listingType: 'OFFER', offererId: A.uid, resourceName: 'x', priceInDracmas: 10, status: 'CANCELLED' }, 'owner');
await set('marketplaceListings/mk-enc-2', { listingType: 'OFFER', offererId: A.uid, resourceName: 'x', priceInDracmas: 10, status: 'CANCELLED' }, 'owner');
await set('marketplaceListings/mk-pedido', { listingType: 'REQUEST', requesterId: A.uid, resourceName: 'x', priceInDracmas: 10, status: 'CANCELLED' }, 'owner');
attack('mercado-outro-apaga-oferta', 'ALTA', 'marketplaceListings: outro membro apaga a oferta encerrada de alguém', await del('marketplaceListings/mk-enc', V.token));
attack('mercado-dono-apaga-ativa', 'MEDIA', 'marketplaceListings: dono apaga a oferta ainda ativa (sem encerrar antes)', await del('marketplaceListings/mk-ativa', A.token));
attack('mercado-dono-apaga-pedido', 'MEDIA', 'marketplaceListings: dono apaga um pedido pelo caminho da oferta', await del('marketplaceListings/mk-pedido', A.token));
legit('mercado-dono-apaga-encerrada', 'marketplaceListings: o dono apaga a própria oferta encerrada', await del('marketplaceListings/mk-enc-2', A.token));

const vulneraveis = rows.filter((r) => r.kind === 'ataque' && r.res === 'VULNERAVEL');
const quebradas = rows.filter((r) => r.kind === 'funcional' && r.res === 'QUEBROU');
for (const r of rows) console.log(`${r.res.padEnd(11)} ${(r.g ?? '-').padEnd(8)} ${r.id.padEnd(20)} ${r.desc}  [${r.status}]`);
console.log(`\n${vulneraveis.length} ataque(s) ainda passam de ${rows.filter((r) => r.kind === 'ataque').length}; ${quebradas.length} edição(ões) legítima(s) quebrada(s) de ${rows.filter((r) => r.kind === 'funcional').length}`);
if (vulneraveis.length || quebradas.length) process.exit(1);
