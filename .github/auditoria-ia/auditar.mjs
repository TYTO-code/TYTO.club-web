// Auditoria de código com IA — entrada do GitHub Actions (só I/O; a lógica está em nucleo.mjs).
//
// Segurança do fluxo (o workflow roda em `pull_request_target`, com o segredo da IA):
// - Este script, o config.json e os documentos de contexto vêm da checagem da BASE (main),
//   nunca do PR: um PR não consegue mudar o que roda nem as regras que a IA recebe.
// - O código do PR fica numa pasta à parte e só é LIDO pelo `git diff` (sem textconv nem diff
//   externo). Nada dele é instalado, importado ou executado.
// - A resposta da IA só vira um comentário; nunca aprova, nunca muda status, nunca falha o job.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import {
  ESQUEMA_RESPOSTA,
  MARCADOR,
  aceitaFallback,
  dividirDiff,
  lembretesPara,
  montarPedido,
  montarSistema,
  renderizarComentario,
  selecionarArquivos,
  validarResposta,
} from "./nucleo.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const raizBase = resolve(aqui, "../..");
const env = (nome, padrao = "") => (process.env[nome] ?? "").trim() || padrao;

function resumoDoJob(texto) {
  const arq = process.env.GITHUB_STEP_SUMMARY;
  if (arq) appendFileSync(arq, `${texto}\n`);
  console.log(texto);
}

function lerContexto(padroes) {
  const docs = [];
  for (const p of padroes) {
    const caminhos = [];
    if (p.endsWith("/*.md")) {
      const pasta = join(raizBase, p.slice(0, -5));
      if (existsSync(pasta)) {
        for (const f of readdirSync(pasta).sort()) if (f.endsWith(".md")) caminhos.push(`${p.slice(0, -5)}/${f}`);
      }
    } else {
      caminhos.push(p);
    }
    for (const c of caminhos) {
      const abs = join(raizBase, c);
      if (existsSync(abs)) docs.push({ caminho: c, conteudo: readFileSync(abs, "utf8") });
    }
  }
  return docs;
}

async function github(caminho, { method = "GET", body } = {}) {
  const resp = await fetch(`${env("GITHUB_API_URL", "https://api.github.com")}${caminho}`, {
    method,
    headers: {
      Authorization: `Bearer ${env("GITHUB_TOKEN")}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!resp.ok && resp.status !== 404) throw new Error(`GitHub ${method} ${caminho}: ${resp.status}`);
  return resp.status === 204 || resp.status === 404 ? null : resp.json();
}

async function publicarComentario(repo, numero, corpo) {
  for (let pagina = 1; pagina <= 10; pagina++) {
    const lista = await github(`/repos/${repo}/issues/${numero}/comments?per_page=100&page=${pagina}`);
    if (!lista || lista.length === 0) break;
    const meu = lista.find((c) => c.user?.type === "Bot" && c.body?.startsWith(MARCADOR));
    if (meu) {
      await github(`/repos/${repo}/issues/comments/${meu.id}`, { method: "PATCH", body: { body: corpo } });
      return "atualizado";
    }
    if (lista.length < 100) break;
  }
  await github(`/repos/${repo}/issues/${numero}/comments`, { method: "POST", body: { body: corpo } });
  return "criado";
}

async function main() {
  const evento = JSON.parse(readFileSync(env("GITHUB_EVENT_PATH"), "utf8"));
  const pr = evento.pull_request;
  const repo = env("GITHUB_REPOSITORY");
  const config = JSON.parse(readFileSync(join(aqui, "config.json"), "utf8"));
  const modelo = env("AUDITORIA_IA_MODELO", "claude-opus-5-5");
  const esforco = env("AUDITORIA_IA_ESFORCO", "medium");
  const rotuloRevisar = env("AUDITORIA_IA_ROTULO", "auditar-ia");
  const aCadaPush = env("AUDITORIA_IA_A_CADA_PUSH") === "true";
  const pastaPr = resolve(env("PASTA_PR", "pr"));

  // Rótulo "auditar-ia" é um pedido de uma revisão: sai logo, para poder ser posto de novo.
  if (evento.action === "labeled" && evento.label?.name === rotuloRevisar && env("AUDITORIA_IA_SIMULAR") !== "1") {
    await github(`/repos/${repo}/issues/${pr.number}/labels/${encodeURIComponent(rotuloRevisar)}`, { method: "DELETE" });
  }

  const diff = execFileSync(
    "git",
    ["-C", pastaPr, "diff", "--no-ext-diff", "--no-textconv", "--no-color", "--unified=10", "--find-renames", `${pr.base.sha}...${pr.head.sha}`],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  const selecao = selecionarArquivos(dividirDiff(diff), {
    ignorar: config.ignorar,
    prioridade: config.prioridade,
    maxCaracteres: config.maxCaracteresDiff,
  });
  if (selecao.incluidos.length === 0) {
    resumoDoJob("Auditoria IA: nenhum arquivo revisável neste PR (só gerados, binários ou apagados).");
    return;
  }
  const revisados = selecao.incluidos.map((p) => p.arquivo);
  const todosArquivos = [...revisados, ...selecao.cortados];

  const sistema = montarSistema({
    projeto: config.projeto,
    regrasDoProjeto: config.regrasDoProjeto,
    documentos: lerContexto(config.contexto),
  });
  const pedido = montarPedido({
    titulo: pr.title,
    descricao: pr.body,
    arquivos: revisados,
    diff: selecao.incluidos.map((p) => p.texto).join("\n"),
  });

  if (env("AUDITORIA_IA_SIMULAR") === "1") {
    // Simulação local: mostra o que iria para a IA, sem chamar a IA nem o GitHub.
    resumoDoJob(
      `Simulação: ${revisados.length} arquivo(s) revisado(s), ${selecao.cortados.length} cortado(s), ` +
        `${selecao.ignorados.length} ignorado(s); sistema ${sistema.length} caracteres, pedido ${pedido.length} ` +
        `(~${Math.round((sistema.length + pedido.length) / 3.5)} tokens).\n` +
        `Lembretes: ${JSON.stringify(lembretesPara(todosArquivos, config.lembretes), null, 2)}`,
    );
    return;
  }

  const cliente = new Anthropic({ apiKey: env("ANTHROPIC_API_KEY") });
  const parametros = {
    model: modelo,
    max_tokens: config.maxSaidaTokens,
    thinking: { type: "adaptive" },
    // O sistema (CLAUDE.md + regras) é igual entre PRs: cache barateia revisões próximas.
    system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: pedido }],
    output_config: { effort: esforco, format: { type: "json_schema", schema: ESQUEMA_RESPOSTA } },
  };
  if (aceitaFallback(modelo)) {
    // Código de segurança às vezes dispara o classificador por engano; o fallback tenta outro modelo.
    parametros.betas = ["server-side-fallback-2026-07-01"];
    parametros.fallbacks = "default";
  }
  const resposta = await cliente.beta.messages.stream(parametros).finalMessage();

  if (resposta.stop_reason === "refusal") throw new Error("o modelo recusou a revisão (refusal)");
  if (resposta.stop_reason === "max_tokens") throw new Error("resposta cortada (max_tokens)");
  const texto = resposta.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const resultado = validarResposta(texto, revisados);
  if (!resultado.ok) throw new Error(`resposta inválida: ${resultado.erro}`);

  const corpo = renderizarComentario({
    repo,
    sha: pr.head.sha,
    resultado,
    lembretes: lembretesPara(todosArquivos, config.lembretes),
    ignorados: selecao.ignorados,
    cortados: selecao.cortados,
    modelo: resposta.model ?? modelo,
    uso: resposta.usage,
    rotuloRevisar,
    aCadaPush,
  });
  const acao = await publicarComentario(repo, pr.number, corpo);
  const u = resposta.usage;
  resumoDoJob(
    `Auditoria IA: comentário ${acao} — ${resultado.achados.length} achado(s); ` +
      `${revisados.length} arquivo(s) revisado(s), ${selecao.cortados.length} fora por tamanho; ` +
      `tokens: entrada ${u.input_tokens}, cache lido ${u.cache_read_input_tokens ?? 0}, ` +
      `cache gravado ${u.cache_creation_input_tokens ?? 0}, saída ${u.output_tokens}.`,
  );
}

main().catch((erro) => {
  // Nunca falha o PR: avisa no log e no resumo do job e sai com sucesso.
  const msg = erro instanceof Anthropic.APIError ? `API da IA respondeu ${erro.status ?? "?"} (${erro.name})` : String(erro?.message ?? erro);
  console.log(`::warning title=Auditoria IA::${msg}`);
  resumoDoJob(`Auditoria IA não rodou: ${msg}`);
});
