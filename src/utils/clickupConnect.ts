import type { ClickUpConnectSuggestion } from '../services/clickupService';

/*
 * O ID do ClickUp cadastrado no `/gerente` pré-preenche a conexão do projeto no Dashboard de
 * Projetos, mas não a substitui: conectar exige o token do líder e uma LISTA (o webhook das
 * missões é por lista).
 */

const KIND_LABEL = { workspace: 'workspace', space: 'space', folder: 'pasta', list: 'lista' } as const;

/** Só preenche o que ainda está vazio: nunca sobrescreve o que o líder digitou. */
export function prefillFromSuggestion(
  current: { list: string; workspace: string },
  suggestion: ClickUpConnectSuggestion | null
): { list: string; workspace: string } {
  if (!suggestion) return current;
  return {
    list: current.list.trim() ? current.list : suggestion.listId ?? '',
    workspace: current.workspace.trim() ? current.workspace : suggestion.workspaceId ?? '',
  };
}

/** Texto do aviso: o que foi cadastrado e o que ainda falta fazer. */
export function suggestionNotice(suggestion: ClickUpConnectSuggestion): string {
  const what = `${KIND_LABEL[suggestion.kind]} ${suggestion.nome ? `"${suggestion.nome}" ` : ''}(${suggestion.id})`;
  return suggestion.listId
    ? `Cadastrado no /gerente: ${what}. Já preenchi a lista e o workspace; falta autorizar a conexão.`
    : `Cadastrado no /gerente: ${what}. Esse cadastro não é de uma lista, e as missões contam as tasks de uma lista: informe a lista do projeto e autorize a conexão.`;
}
