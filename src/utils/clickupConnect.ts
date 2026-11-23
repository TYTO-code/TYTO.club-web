import type { ClickUpConnectSuggestion } from '../services/clickupService';

/*
 * O ID do ClickUp cadastrado no `/gerente` pré-preenche a conexão do projeto no Dashboard de
 * Projetos, mas não a substitui: conectar exige o token do líder. O campo aceita o link do ClickUp
 * (lista, pasta, space ou workspace) ou o ID de uma lista; quem lê o link e decide o escopo é a API.
 */

const KIND_LABEL = { workspace: 'workspace', space: 'space', folder: 'pasta', list: 'lista' } as const;
const SEGMENT = { space: 's', folder: 'f', list: 'li' } as const;

/**
 * Valor do campo a partir do cadastro: o ID, se for lista; senão um link do nível cadastrado, no
 * formato que a API lê (`/<workspace>/v/f/<pasta>`, `/v/s/<space>`, `/<workspace>`).
 */
export function suggestionValue(suggestion: ClickUpConnectSuggestion): string {
  if (suggestion.listId) return suggestion.listId;
  if (suggestion.kind === 'workspace') return `https://app.clickup.com/${suggestion.id}`;
  if (suggestion.kind === 'list') return suggestion.id;
  if (!suggestion.workspaceId) return '';
  return `https://app.clickup.com/${suggestion.workspaceId}/v/${SEGMENT[suggestion.kind]}/${suggestion.id}`;
}

/** Só preenche o que ainda está vazio: nunca sobrescreve o que o líder digitou. */
export function prefillFromSuggestion(
  current: { list: string; workspace: string },
  suggestion: ClickUpConnectSuggestion | null
): { list: string; workspace: string } {
  if (!suggestion) return current;
  return {
    list: current.list.trim() ? current.list : suggestionValue(suggestion),
    workspace: current.workspace.trim() ? current.workspace : suggestion.workspaceId ?? '',
  };
}

/** O que vai para a API: link colado vira `url` (a API acha o nível); número continua `listId`. */
export function connectTarget(value: string): { url: string } | { listId: string } {
  const text = value.trim();
  return /^https?:\/\//i.test(text) ? { url: text } : { listId: text };
}

/** Texto do aviso: o que foi cadastrado e o que ainda falta fazer. */
export function suggestionNotice(suggestion: ClickUpConnectSuggestion): string {
  const what = `${KIND_LABEL[suggestion.kind]} ${suggestion.nome ? `"${suggestion.nome}" ` : ''}(${suggestion.id})`;
  return suggestionValue(suggestion)
    ? `Cadastrado no /gerente: ${what}. Já preenchi o campo; falta autorizar a conexão. Todas as tasks desse nível ficam disponíveis para as missões.`
    : `Cadastrado no /gerente: ${what}. Cole o link da pasta, space ou lista do projeto e autorize a conexão.`;
}
