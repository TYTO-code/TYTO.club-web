// Faz login no site (emulador), visita rotas em desktop e celular, tira screenshots e reporta
// erros de página, erros de console e rolagem horizontal.
//   NODE_PATH=<onde está playwright-core> node capturar.cjs /rota1 /rota2 [--out DIR] [--mock mocks.json]
// mocks.json: { "/api/missions": [...], "/api/economy/balance": {...} } — o `data` das respostas (vira { success, data }; se já tiver `success`, vai como está — ex.: /api/projects responde { success, projects }) da API REST
// (VITE_API_URL=localhost:3001) por prefixo de caminho. Sem mock, a rota da API responde 404 e o
// erro aparece no relatório (o que costuma ser o que se quer saber). Já vêm simuladas as chamadas de entrada
// (/api/projects, /api/economy/monthly-fee, /api/users/me).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require('playwright-core');
const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const rotas = args.filter((a, i) => a.startsWith('/') && !['--out', '--mock'].includes(args[i - 1]));
const out = val('out', path.join(process.env.TMPDIR || '/tmp', 'tyto-visual', 'shots'));
// Chamadas que toda página faz ao entrar (App.tsx); o mock do usuário sobrescreve.
const BASE = { '/api/projects': { success: true, projects: [] }, '/api/economy/monthly-fee': {}, '/api/economy/transactions': [],
  '/api/users/me': {}, '/api/users/public': [], '/api/missions/contracts/me': [] };
const mocks = { ...BASE, ...(val('mock') ? JSON.parse(fs.readFileSync(val('mock'), 'utf8')) : {}) };
const conta = JSON.parse(execSync(`node ${path.join(__dirname, 'semear.cjs')}`).toString());
fs.mkdirSync(out, { recursive: true });
// O backend responde { success, data }; o mock pode ser só o `data`.
const envelope = (v) => (v && typeof v === 'object' && 'success' in v ? v : { success: true, data: v });
const SITE = 'http://localhost:5199';
const exe = execSync('ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1').toString().trim();

(async () => {
  const b = await chromium.launch({ executablePath: exe });
  let falhas = 0;
  for (const [nome, vp] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp });
    const p = await ctx.newPage(); const erros = [];
    p.on('pageerror', (e) => erros.push('pageerror: ' + e.message.slice(0, 160)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erros.push('console: ' + m.text().slice(0, 160)); });
    // Hosts externos fora do ar: só o site, o emulador e a API simulada respondem.
    await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
    const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    await p.route('http://localhost:3001/**', (r) => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      const caminho = new URL(r.request().url()).pathname;
      const chave = Object.keys(mocks).sort((a, c) => c.length - a.length).find((k) => caminho.startsWith(k));
      if (chave) return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(envelope(mocks[chave])) });
      erros.push(`API sem mock: ${r.request().method()} ${caminho}`);
      return r.fulfill({ status: 404, headers: CORS, body: '{}' });
    });
    await p.goto(SITE + '/login'); await p.waitForTimeout(800);
    await p.evaluate(async ({ email, senha }) => {
      const { auth } = await import('/src/services/firebase.ts');
      const { signInWithEmailAndPassword } = await import('/node_modules/.vite/deps/firebase_auth.js');
      await signInWithEmailAndPassword(auth, email, senha);
    }, conta);
    await p.waitForTimeout(2000); // deixa as chamadas de entrada terminarem antes de navegar
    for (const rota of rotas.length ? rotas : ['/']) {
      erros.length = 0;
      await p.goto(SITE + rota); await p.waitForTimeout(Number(val('espera', 1500)));
      if (val('clicar', '')) { await p.getByRole('button', { name: val('clicar', '') }).first().click(); await p.waitForTimeout(1500); }
      const rolagem = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      const arq = path.join(out, `${nome}${rota.replace(/\W+/g, '_') || '_home'}.png`);
      await p.screenshot({ path: arq, fullPage: true });
      const ruim = erros.length > 0 || rolagem;
      if (ruim) falhas++;
      console.log(`${ruim ? 'PROBLEMA' : 'ok      '} ${nome} ${rota} rolagemHorizontal=${rolagem} -> ${arq}`);
      [...new Set(erros)].slice(0, 6).forEach((e) => console.log('   ' + e));
    }
    await ctx.close();
  }
  await b.close();
  process.exit(falhas ? 2 : 0);
})();
