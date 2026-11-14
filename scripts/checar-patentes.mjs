#!/usr/bin/env node
/**
 * Confere que as cópias da escala de patentes concordam com a regra (docs/XP.md Art. 2º):
 * site (tiers.ts), API (TYTO.club-API), bot Atena, Elections-Services, app mobile (tyto-mobile, tiers.dart)
 * e as listas do firestore.rules.
 *
 *   node scripts/checar-patentes.mjs [pasta-dos-repositorios]   (padrão: a pasta acima deste repositório)
 *
 * Repositório ausente é avisado e pulado (não falha); divergência encontrada sai com código 1.
 * Ver .claude/rules/escala-de-patentes.md.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const raiz = resolve(process.argv[2] ?? join(aqui, '..'));
const erros = [];
const avisos = [];
const ok = (m) => console.log(`  ok  ${m}`);
const falha = (m) => {
  erros.push(m);
  console.log(`  ERRO ${m}`);
};

const ler = (repo, rel) => {
  const f = repo === 'TYTO.club' ? join(aqui, rel) : join(raiz, repo, rel);
  if (!existsSync(f)) {
    avisos.push(`${repo}/${rel} não encontrado — conferência pulada`);
    return null;
  }
  return readFileSync(f, 'utf8');
};

// -- a regra: tabela do XP.md ------------------------------------------------------------------
const xp = ler('TYTO.club', 'docs/XP.md');
const tabela = xp
  .split('\n')
  .filter((l) => /^\|\s*\d+\s*\|/.test(l))
  .map((l) => {
    const c = l.split('|').map((x) => x.trim());
    return { n: Number(c[1]), nome: c[2], minXp: Number(c[3].replace(/\./g, '').replace('+', '')) };
  });
const nomes = tabela.map((t) => t.nome);
const minXpRegra = (n) => (n <= 1 ? 0 : 400 * 4 ** (n - 2));
console.log(`Regra (docs/XP.md): ${tabela.length} patamares`);
if (tabela.length !== 19) falha(`XP.md tem ${tabela.length} patamares (esperado 19)`);
tabela.forEach((t) => {
  if (t.minXp !== minXpRegra(t.n)) falha(`XP.md: ${t.nome} = ${t.minXp}, a regra 400×4^(n−2) dá ${minXpRegra(t.n)}`);
});
if (!erros.length) ok('XP.md obedece 400 × 4^(n−2)');

const igual = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// -- API ---------------------------------------------------------------------------------------
console.log('API (TYTO.club-API/src/constants/tiers.ts)');
const api = ler('TYTO.club-API', 'src/constants/tiers.ts');
if (api) {
  const base = Number(/TIER_BASE_XP\s*=\s*(\d+)/.exec(api)?.[1]);
  const mult = Number(/TIER_MULTIPLIER\s*=\s*(\d+)/.exec(api)?.[1]);
  const bloco = /TIER_LABELS\s*=\s*\[([\s\S]*?)\]\s*as const/.exec(api)?.[1] ?? '';
  const labels = [...bloco.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  base === 400 && mult === 4 ? ok('constantes 400 / 4') : falha(`API: base=${base}, multiplicador=${mult}`);
  igual(labels, nomes) ? ok('nomes e ordem') : falha(`API: nomes divergem do XP.md\n       API: ${labels.join(', ')}`);
}

// -- Atena -------------------------------------------------------------------------------------
console.log('Atena (Athena-Oracle-Bot/src/oraculo/domain/hierarchy.py)');
const atena = ler('Athena-Oracle-Bot', 'src/oraculo/domain/hierarchy.py');
if (atena) {
  const base = Number(/^XP_BASE\s*=\s*(\d+)/m.exec(atena)?.[1]);
  const mult = Number(/^XP_MULTIPLICADOR\s*=\s*(\d+)/m.exec(atena)?.[1]);
  const patentes = [...atena.matchAll(/^[A-Z_]+ = Patente\("[^"]+", "([^"]+)", (\d+),/gm)].map((m) => ({ nome: m[1], n: Number(m[2]) }));
  base === 400 && mult === 4 ? ok('constantes 400 / 4') : falha(`Atena: XP_BASE=${base}, XP_MULTIPLICADOR=${mult}`);
  igual(patentes.map((p) => p.nome), nomes) && patentes.every((p, i) => p.n === i + 1)
    ? ok('nomes e ordem')
    : falha(`Atena: nomes/ordem divergem do XP.md\n       Atena: ${patentes.map((p) => p.nome).join(', ')}`);
}

// -- Elections-Services ------------------------------------------------------------------------
console.log('Elections-Services (MembroDocumentRules.PATENTES)');
const elei = ler('Elections-Services', 'src/main/java/club/tyto/eleicoes/adapter/firestore/MembroDocumentRules.java');
if (elei) {
  const bloco = /PATENTES\s*=\s*List\.of\(([\s\S]*?)\);/.exec(elei)?.[1] ?? '';
  const labels = [...bloco.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  igual(labels, nomes) ? ok('nomes e ordem') : falha(`Elections: nomes divergem do XP.md\n       Elections: ${labels.join(', ')}`);
}

// -- App mobile (Flutter) ----------------------------------------------------------------------
console.log('App mobile (tyto-mobile/lib/core/tiers.dart)');
// O repositório do app ainda pode estar só como pasta `tyto_mobile`; aceita os dois nomes.
const pastaMobile = ['tyto.mobile', 'tyto-mobile', 'tyto_mobile'].find((r) => existsSync(join(raiz, r, 'lib/core/tiers.dart')));
const dart = ler(pastaMobile ?? 'tyto-mobile', 'lib/core/tiers.dart');
if (dart) {
  const base = Number(/tierBaseXp\s*=\s*(\d+)/.exec(dart)?.[1]);
  const mult = Number(/tierMultiplier\s*=\s*(\d+)/.exec(dart)?.[1]);
  const bloco = /tierLabels\s*=\s*\[([\s\S]*?)\];/.exec(dart)?.[1] ?? '';
  const labels = [...bloco.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  base === 400 && mult === 4 ? ok('constantes 400 / 4') : falha(`Mobile: tierBaseXp=${base}, tierMultiplier=${mult}`);
  igual(labels, nomes) ? ok('nomes e ordem') : falha(`Mobile: nomes divergem do XP.md\n       Mobile: ${labels.join(', ')}`);
}

// -- firestore.rules ---------------------------------------------------------------------------
console.log('Regras do Firestore (listas de elegibilidade)');
const rules = ler('TYTO.club', 'firestore.rules');
if (rules) {
  const lista = (fn) => {
    const m = new RegExp(`function ${fn}\\(\\)\\s*\\{[\\s\\S]*?return \\[([\\s\\S]*?)\\];`).exec(rules);
    return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
  };
  const exigidos = {
    veteranoOuAcimaTiers: nomes.slice(3), // Veterano (4) em diante
    tribunoEligibleTiers: nomes.slice(7), // Centurião (8) em diante
    conselhoEligibleTiers: nomes.slice(8), // Comandante (9) em diante
  };
  for (const [fn, devem] of Object.entries(exigidos)) {
    const tem = lista(fn);
    if (!tem) {
      falha(`firestore.rules: função ${fn} não encontrada`);
      continue;
    }
    const faltam = devem.filter((n) => !tem.includes(n));
    // Nomes legados são aceitos (até a migração de patentes rodar); nome desconhecido não.
    const legados = ['Iniciante', 'Desafiante', 'Comandante de Linha', 'Elite', 'Barão', 'Dominador'];
    const estranhos = tem.filter((n) => !nomes.includes(n) && !legados.includes(n));
    // Uma lista de "N ou acima" não pode ter buraco: o menor da lista tem de ser seguido por todos os maiores.
    faltam.length === 0 && estranhos.length === 0
      ? ok(`${fn}: completa (${devem.length} patamares)`)
      : falha(`firestore.rules ${fn}: faltam [${faltam.join(', ')}]; desconhecidos [${estranhos.join(', ')}]`);
  }
}

console.log('');
avisos.forEach((a) => console.log(`aviso: ${a}`));
if (erros.length) {
  console.log(`\n${erros.length} divergência(s). Corrija as cópias juntas (veja .claude/rules/escala-de-patentes.md).`);
  process.exit(1);
}
console.log('Escala coerente em todas as cópias encontradas.');
