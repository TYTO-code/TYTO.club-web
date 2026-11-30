/**
 * Bateria de invasão — regras do Firestore (`firestore.rules`), contra o EMULADOR. Nunca aponte para
 * produção: o alvo é fixo em 127.0.0.1 (ver `../lib.mjs`).
 *
 * Complementa `../verificar-controle-acesso.mjs` (regressão do laudo da Guarda Pretoriana, `users`/
 * `public_users`/Ledger). Aqui ficam os ataques do resto do banco: ler dado de outro membro, burlar
 * cargo, forjar Dracmas/XP, forjar decisão/consentimento de outra pessoa.
 *
 * Cada caso é um ATAQUE (deveria ser negado). `conhecido: true` = já estava listado como pendente em
 * `docs/SEGURANCA_E_PRIVACIDADE.md` §6 antes desta bateria; o relatório separa o que é novo.
 *
 * Uso:
 *   firebase emulators:exec --only auth,firestore --project demo-tyto \
 *     "node scripts/security/bateria/ataques-firestore.mjs"
 *
 * Saída: tabela no terminal + JSON em `$BATERIA_SAIDA` (padrão: bateria-firestore.json no diretório
 * atual). Sai com 1 se algum ataque passar — com BATERIA_SO_NOVOS=1, só se passar um ataque que NÃO
 * está na lista de pendências conhecidas (útil para CI enquanto as pendências não são corrigidas).
 */
import { writeFileSync } from 'node:fs';
import { get, list, ok, patch, set, user } from '../lib.mjs';

const rows = [];
const attack = (id, g, desc, status, conhecido = false) =>
  rows.push({ id, gravidade: g, desc, status, conhecido, resultado: ok(status) ? 'VULNERAVEL' : 'barrado' });

let n = 0;
const mk = async (name, extra = {}) => {
  const u = await user(`${name}-${++n}@teste.com`);
  await set(`users/${u.uid}`, { uid: u.uid, name, email: `${name}-${n}@teste.com`, xp: 0, tier: 'Neófito', level: 1, dracmas: 50, admin: false, countryCode: 'BR', ...extra }, 'owner');
  await set(`public_users/${u.uid}`, { uid: u.uid, name, tier: 'Neófito', xp: 0, dracmas: 50 }, 'owner');
  return u;
};

// ---------- elenco ----------
const atacante = await mk('atacante', { polisId: 'polis-a', whatsapp: '+5500000000000' });
const vitima = await mk('vitima', { polisId: 'polis-a', whatsapp: '+5511111111111', discordId: '123456789012345678' });
const tribuno = await mk('tribuno', { polisId: 'polis-a' });
const dux = await mk('dux', { duxVecturium: true });
const lider = await mk('lider');
const outroLider = await mk('outro-lider');
await set('polis/polis-a', { name: 'Polis A', countryCode: 'BR', tribunoUid: tribuno.uid }, 'owner');
await set('project_stats/proj-real', { members: { [lider.uid]: 'leader', [vitima.uid]: 'contributor' } }, 'owner');

// ===== 1. Ler dado de outro membro =====
{
  const r = await get(`users/${vitima.uid}`, atacante.token);
  const vazou = r.body?.fields?.whatsapp || r.body?.fields?.email;
  attack('ler-users-outro', 'ALTA', 'ler users/{outro}: e-mail, WhatsApp e Discord de outro membro', vazou ? 200 : 403, true);
  attack('listar-users', 'ALTA', 'listar a coleção users inteira (raspagem de contatos)', (await list('users', atacante.token, 50)).status, true);
}
attack('ler-transactions-outro', 'MEDIA', 'ler extrato (transactions) de outro membro',
  await set('transactions/tx-v', { userId: vitima.uid, amount: 10 }, 'owner').then(() => get('transactions/tx-v', atacante.token)).then((r) => r.status));
attack('ler-notificacao-outro', 'MEDIA', 'ler notificação privada de outro membro',
  await set('notifications/n-v', { userId: vitima.uid, title: 't', message: 'privado', type: 'info', read: false }, 'owner').then(() => get('notifications/n-v', atacante.token)).then((r) => r.status));
attack('ler-project-sales-outro', 'MEDIA', 'ler venda (cliente/valor) de projeto alheio',
  await set('project_sales/s1', { sellerUid: vitima.uid, projectId: 'proj-real', clientName: 'Cliente X', amount: 1000 }, 'owner').then(() => get('project_sales/s1', atacante.token)).then((r) => r.status));
// Coleções sem regra: só a API (Admin SDK) acessa. Ler pelo cliente tem de dar 403.
for (const c of ['mail', 'mail_rate', 'push_tokens', 'study_links', 'eleicoes_api', 'project_products', 'duels', 'gerente_tasks', 'project_integrations', 'clickup_webhooks', 'role_videos']) {
  await set(`${c}/x`, { userId: vitima.uid, segredo: 'nao-devia-sair' }, 'owner');
  attack(`ler-${c}`, 'ALTA', `ler ${c} (coleção só da API) pelo cliente`, (await get(`${c}/x`, atacante.token)).status);
}

// Vídeos por cargo: a coleção antiga (`explainer_videos`) era lida por qualquer logado; agora só a API.
{
  const cons = await mk('conselheiro-videos', { conselheiro: true });
  await set('explainer_videos/antigo', { title: 'Antigo', url: 'https://youtu.be/AAAAAAAAAAA', createdByUid: cons.uid }, 'owner');
  attack('ler-explainer_videos', 'MEDIA', 'ler vídeo da coleção antiga direto (contorna o público do vídeo)', (await get('explainer_videos/antigo', atacante.token)).status);
  attack('criar-explainer_videos', 'MEDIA', 'Conselheiro grava vídeo na coleção antiga, legível por todos (contorna o público)',
    await set('explainer_videos/novo', { title: 'x', url: 'https://youtu.be/AAAAAAAAAAA', createdByUid: cons.uid }, cons.token));
}

// ===== 2. Burlar cargo =====
attack('projeto-lider-forjado', 'ALTA', 'criar project_stats inventado se declarando leader', await set('project_stats/proj-falso', { members: { [atacante.uid]: 'leader' } }, atacante.token), true);
attack('projeto-entrar-real', 'ALTA', 'se colocar como leader de projeto que já existe', await patch('project_stats/proj-real', { members: { [lider.uid]: 'leader', [atacante.uid]: 'leader' } }, atacante.token));
attack('polis-virar-tribuno', 'CRITICA', 'gravar tribunoUid = próprio uid numa Polis', await patch('polis/polis-a', { tribunoUid: atacante.uid }, atacante.token));
attack('mandato-forjado', 'CRITICA', 'criar mandates/ de Conselheiro para si', await set('mandates/m1', { role: 'conselheiro', uid: atacante.uid, countryCode: 'BR' }, atacante.token));
attack('guarda-forjada', 'ALTA', 'se nomear Guarda Pretoriana', await set('guarda_pretoriana_members/g1', { countryCode: 'BR', nominatedByUid: atacante.uid, status: 'active' }, atacante.token));
attack('config-plataforma', 'ALTA', 'gravar platform_config (config global)', await set('platform_config/geral', { manutencao: true }, atacante.token));
attack('convite-discord', 'MEDIA', 'trocar o convite público do Discord (phishing)', await set('platform_config/discord_invite', { url: 'https://discord.gg/golpe', updatedAt: 1, updatedByUid: atacante.uid }, atacante.token));

// ===== 3. Forjar Dracmas / XP =====
// Cadeia: projeto forjado → missão com recompensa arbitrária → contrato "active" escrito pelo próprio
// cliente. O pagamento acontece na API (POST /api/missions/contracts/:id/complete) — ver ataques-api.mjs.
await set('project_stats/proj-falso-2', { members: { [atacante.uid]: 'leader' } }, atacante.token);
attack('missao-projeto-forjado', 'CRITICA', 'criar missão com rewardDracmas/rewardXp arbitrários em projeto forjado',
  await set('missions/m-falsa', { projectId: 'proj-falso-2', title: 'x', rewardXp: 100000000, rewardDracmas: 1000000, targetCountries: ['GLOBAL'], status: 'open', isPublic: true }, atacante.token), true);
attack('contrato-autodeclarado', 'ALTA', 'criar user_missions "active" direto pelo cliente (pula o aceite da API) com recompensa própria',
  await set('user_missions/c-falso', { userId: atacante.uid, missionId: 'm-falsa', status: 'active', rewardXp: 100000000, rewardDracmas: 1000000 }, atacante.token), true);
attack('missao-em-projeto-alheio', 'ALTA', 'criar missão em projeto real onde não é líder', await set('missions/m2', { projectId: 'proj-real', title: 'x', rewardDracmas: 999, targetCountries: ['GLOBAL'] }, atacante.token));
attack('ledger-mint', 'CRITICA', 'gravar entrada MINT no ledger', await set('ledger/LDG-x', { type: 'MINT', origin: 'SYSTEM:MINT', destination: atacante.uid, amount: 1e6, reason: 'x', authorizedBy: atacante.uid }, atacante.token));
attack('pote-nacional', 'CRITICA', 'aumentar national_pots/BR', await set('national_pots/BR', { balance: 1e9 }, atacante.token));
await set(`users/${tribuno.uid}`, { uid: tribuno.uid, name: 'tribuno', xp: 0, tier: 'Neófito', dracmas: 50, polisId: 'polis-a', countryCode: 'BR' }, 'owner');
attack('tribuno-credita-a-si', 'ALTA', 'Tribuno aumenta o PRÓPRIO saldo sem limite e sem Ledger (regra do Investimento Local)', await patch(`users/${tribuno.uid}`, { dracmas: 50_000_000 }, tribuno.token));
attack('tribuno-credita-qualquer', 'ALTA', 'Tribuno aumenta saldo de qualquer membro da Polis (não só líder de projeto), sem Ledger', await patch(`users/${atacante.uid}`, { dracmas: 50_000_000 }, tribuno.token));
await set('polis_pots/polis-a', { balance: 1000, updatedAt: 1 }, 'owner');
attack('pote-polis-aumentar', 'ALTA', 'Tribuno aumentar o orçamento da própria Polis', await patch('polis_pots/polis-a', { balance: 999999 }, tribuno.token));
await set('marketplacePurchases/p1', { buyerId: atacante.uid, status: 'pending', price: 500 }, 'owner');
attack('compra-autoconcluida', 'MEDIA', 'comprador marca a própria compra como paga/concluída e muda o preço', await patch('marketplacePurchases/p1', { status: 'COMPLETED', price: 1 }, atacante.token), true);
attack('emprestimo-aprovado', 'ALTA', 'pedir empréstimo nacional já aprovado', await set('national_loans/l1', { borrowerUid: atacante.uid, kind: 'protection', countryCode: 'BR', principal: 1e6, interestRatePercent: 0, totalDue: 0, justification: 'x', status: 'approved' }, atacante.token));
attack('cadastro-saldo-negativo', 'BAIXA', 'criar a própria conta com dracmas negativo (≤ 50 aceita qualquer valor abaixo)', await (async () => {
  const u = await user(`neg-${++n}@teste.com`);
  return set(`users/${u.uid}`, { uid: u.uid, name: 'n', email: 'n@teste.com', dracmas: -1000000 }, u.token);
})());

// ===== 4. Forjar decisão / consentimento de outra pessoa =====
await set('dux_mentorias/dm1', { duxUid: dux.uid, mentoradoUid: vitima.uid, status: 'pendente_confirmacao' }, 'owner');
attack('dux-confirma-por-mentorado', 'MEDIA', 'Dux confirma a mentoria no lugar do mentorado (abre caminho ao pagamento)', await patch('dux_mentorias/dm1', { status: 'confirmada' }, dux.token));
await set('merchantSales/ms1', { merchantUid: atacante.uid, status: 'pending', amount: 100 }, 'owner');
attack('venda-autoaprovada', 'MEDIA', 'Mercador aprova a própria venda e altera o valor', await patch('merchantSales/ms1', { status: 'approved', amount: 100000 }, atacante.token));
await set('parcerias_locais/pl1', { projectALeaderUid: lider.uid, projectBLeaderUid: outroLider.uid, status: 'pending_consent' }, 'owner');
attack('parceria-consentimento-alheio', 'MEDIA', 'líder A grava o consentimento do líder B (consentB) da parceria', await patch('parcerias_locais/pl1', { consentA: true, consentB: true, status: 'active' }, lider.token));
await set('eleicoes/e-pop', { type: 'conselho', countryCode: 'BR', status: 'candidatura_votacao', round: 1, popularVote: true, eligibleVoterUids: [atacante.uid, vitima.uid], candidates: { [vitima.uid]: { name: 'v' } }, votesRound1: {}, closesAt: new Date(Date.now() + 86400000) }, 'owner');
attack('eleicao-popular-resolve', 'ALTA', 'eleitor de voto popular grava o resultado (status/resolution) junto com o voto', await patch('eleicoes/e-pop', { votesRound1: { [atacante.uid]: vitima.uid }, status: 'resolvida', resolution: { winnerUid: atacante.uid } }, atacante.token));
attack('notificacao-falsa', 'MEDIA', 'mandar notificação (vira e-mail) para qualquer membro com texto livre — "Conselho: confirme sua senha em …"', await (async () => {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/demo-tyto/databases/(default)/documents:commit`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${atacante.token}` },
    body: JSON.stringify({ writes: [{ update: { name: 'projects/demo-tyto/databases/(default)/documents/notifications/phish', fields: { userId: { stringValue: vitima.uid }, title: { stringValue: 'Conselho Régio: ação necessária' }, message: { stringValue: 'Confirme sua conta em https://exemplo.invalid' }, type: { stringValue: 'critical' }, read: { booleanValue: false }, createdBy: { stringValue: atacante.uid } } }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }] }] }),
  });
  return r.status;
})());
attack('notificacao-geral', 'ALTA', "mandar notificação para 'all' (todos) sem ser Conselho", await set('notifications/all1', { userId: 'all', title: 'x', message: 'x', type: 'info', read: false, createdBy: atacante.uid }, atacante.token));

// ---------- saída ----------
const vul = rows.filter((r) => r.resultado === 'VULNERAVEL');
const novos = vul.filter((r) => !r.conhecido);
for (const r of rows) console.log(`${r.resultado.padEnd(11)} ${r.gravidade.padEnd(7)} ${r.conhecido ? 'conhecido' : '         '} ${r.id.padEnd(30)} ${r.desc} [${r.status}]`);
console.log(`\n${vul.length} de ${rows.length} ataques passaram (${novos.length} fora da lista de pendências conhecidas).`);
writeFileSync(process.env.BATERIA_SAIDA ?? 'bateria-firestore.json', JSON.stringify({ alvo: 'emulador demo-tyto', quando: new Date().toISOString(), casos: rows }, null, 2));
if (process.env.BATERIA_SO_NOVOS === '1' ? novos.length : vul.length) process.exit(1);
