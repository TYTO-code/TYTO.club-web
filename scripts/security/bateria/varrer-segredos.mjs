#!/usr/bin/env node
/**
 * Varredura de segredos — sem dependência (só Node + git). Funciona em qualquer repositório da TYTO.
 *
 *   node varrer-segredos.mjs <repo> [--historico]
 *
 * Varre os arquivos versionados (git ls-files) e, com --historico, todo o `git log -p` (um segredo
 * apagado num commit antigo continua público se o repositório for aberto). NUNCA imprime o segredo:
 * mostra só arquivo, linha, tipo e os 4 primeiros caracteres. Sai com 1 se achar algo de gravidade
 * ALTA/CRITICA.
 *
 * Por que não gitleaks/trufflehog: o ambiente da primeira execução não permitia baixar binários, e a
 * lista abaixo cobre os provedores que a TYTO usa. Se puder instalar o gitleaks, rode os dois.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.argv[2] ?? '.';
const historico = process.argv.includes('--historico');

// [id, gravidade, regex]. Ordem importa pouco; cada linha conta uma vez por regra.
const REGRAS = [
  ['chave-privada', 'CRITICA', /-----BEGIN (RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----/],
  ['service-account-firebase', 'CRITICA', /"private_key"\s*:\s*"-----BEGIN/],
  ['github-token', 'CRITICA', /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ['resend', 'CRITICA', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}\b/],
  ['aws-access-key', 'CRITICA', /\bAKIA[0-9A-Z]{16}\b/],
  ['stripe-live', 'CRITICA', /\b(sk|rk)_live_[A-Za-z0-9]{20,}\b/],
  ['slack-token', 'ALTA', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['discord-bot-token', 'CRITICA', /\b[MN][A-Za-z\d]{23,25}\.[\w-]{6}\.[\w-]{27,38}\b/],
  ['anthropic/openai', 'CRITICA', /\bsk-(ant-)?[A-Za-z0-9_-]{32,}\b/],
  ['url-com-senha', 'ALTA', /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis|amqp):\/\/[^:\s/]+:[^@\s]{4,}@(?!localhost|127\.0\.0\.1|postgres:|db:)/],
  ['clickup-token', 'ALTA', /\bpk_\d{6,}_[A-Z0-9]{32}\b/],
  ['atribuicao-generica', 'MEDIA', /\b(secret|token|password|senha|api[_-]?key|private[_-]?key|service[_-]?key)\b["']?\s*[:=]\s*["'][A-Za-z0-9+/_\-.]{16,}["']/i],
  // Chave web do Firebase é pública por desenho (restrinja por domínio no Google Cloud). Só informa.
  ['google-api-key', 'INFO', /\bAIza[0-9A-Za-z_-]{35}\b/],
];
// Valores obviamente falsos/exemplo não contam.
const FALSO_POSITIVO = /(example|exemplo|placeholder|change-?me|troque|nao-?use|dummy|fake|xxxx|your[_-]|sua[_-]|<[^>]+>|\$\{|process\.env|os\.environ|getenv|bateria-local|dev-?placeholder|test(e)?[_-]?(key|secret|token))/i;
const IGNORAR_ARQUIVO = /(^|\/)(node_modules|dist|build|\.venv|target|vendor)\/|package-lock\.json$|\.(png|jpe?g|gif|webp|ico|pdf|mp4|zip|jar|woff2?|ttf|lock)$/;

const mascara = (s) => `${s.slice(0, 4)}…(${s.length} car.)`;
const achados = [];

// Cabeçalho de chave privada só conta se vier o corpo base64 logo depois (na mesma linha, com \n
// escapado, ou na linha seguinte). Documentação com "-----BEGIN PRIVATE KEY-----\n...\n" não conta.
const CORPO_DE_CHAVE = /[A-Za-z0-9+/]{60,}/;
const ARQUIVO_DE_TESTE = /(^|\/)(tests?|__tests__|fixtures?)\/|(^|\/)test_[^/]*$|\.(test|spec)\.[a-z]+$/;

function varrerTexto(texto, onde, linhaBase = 0) {
  const linhas = texto.split('\n');
  linhas.forEach((linha, i) => {
    if (linha.length > 8000) return; // minificado/dado gerado
    for (const [id, gravidade, re] of REGRAS) {
      const m = linha.match(re);
      if (!m || FALSO_POSITIVO.test(m[0]) || FALSO_POSITIVO.test(linha.replace(m[0], ''))) continue;
      if (id === 'atribuicao-generica' && /AIza[0-9A-Za-z_-]{35}/.test(m[0])) continue; // já sai como google-api-key
      if ((id === 'chave-privada' || id === 'service-account-firebase') && !CORPO_DE_CHAVE.test(linha + (linhas[i + 1] ?? ''))) continue;
      // Fixture de teste (ex.: o teste do hook bloquear-segredos) vira INFO: confira à mão uma vez.
      const g = ARQUIVO_DE_TESTE.test(onde.split('@')[0]) ? 'INFO' : gravidade;
      achados.push({ id, gravidade: g, onde, linha: linhaBase + i + 1, amostra: mascara(m[0]) });
    }
  });
}

const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });

for (const arq of git('ls-files').split('\n').filter(Boolean)) {
  if (IGNORAR_ARQUIVO.test(arq)) continue;
  const p = join(repo, arq);
  try { if (statSync(p).size > 2_000_000) continue; } catch { continue; }
  if (/(^|\/)\.env(\.[^/]*)?$/.test(arq) && !/\.example$|\.sample$/.test(arq)) {
    // Mesmo só com valores de exemplo é risco: quem preencher o .env local commita sem perceber.
    achados.push({ id: 'arquivo-env-versionado', gravidade: 'MEDIA', onde: arq, linha: 0, amostra: '-' });
  }
  varrerTexto(readFileSync(p, 'utf8'), arq);
}

if (historico) {
  // Só linhas adicionadas (+) de cada commit; o nome do arquivo vem do cabeçalho do diff.
  const log = git('log', '-p', '--all', '--no-color', '--unified=0', '--format=COMMIT %h');
  let commit = '', arq = '';
  for (const linha of log.split('\n')) {
    if (linha.startsWith('COMMIT ')) commit = linha.slice(7);
    else if (linha.startsWith('+++ b/')) arq = linha.slice(6);
    else if (linha.startsWith('+') && !linha.startsWith('+++') && !IGNORAR_ARQUIVO.test(arq)) {
      const antes = achados.length;
      varrerTexto(linha.slice(1), `${arq}@${commit}`);
      for (const a of achados.slice(antes)) a.historico = true;
    }
  }
}

// Mesmo segredo no histórico aparece em vários commits: agrupa por (regra, arquivo, amostra).
const vistos = new Map();
for (const a of achados) {
  const k = `${a.id}|${a.onde.split('@')[0]}|${a.amostra}`;
  if (!vistos.has(k)) vistos.set(k, { ...a, ocorrencias: 0 });
  vistos.get(k).ocorrencias++;
}
const unicos = [...vistos.values()];
for (const a of unicos) console.log(`${a.gravidade.padEnd(7)} ${a.id.padEnd(24)} ${a.onde}${a.linha ? `:${a.linha}` : ''}  ${a.amostra}${a.ocorrencias > 1 ? `  (${a.ocorrencias}×)` : ''}`);
console.log(`\n${unicos.length} achado(s) de segredo em ${repo}${historico ? ' (com histórico)' : ''}.`);
if (process.env.BATERIA_SAIDA) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(process.env.BATERIA_SAIDA, JSON.stringify(unicos, null, 2));
}
process.exit(unicos.some((a) => a.gravidade === 'CRITICA' || a.gravidade === 'ALTA') ? 1 : 0);
