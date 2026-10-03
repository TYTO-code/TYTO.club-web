/** Extrai o Workspace ID (chamado de `team_id` na API v2) do primeiro segmento numérico logo após
 * `app.clickup.com/` em qualquer URL do ClickUp (lista, board, espaço, home) — se o texto colado não
 * for uma URL do ClickUp, devolve o próprio texto sem alteração, permitindo colar o ID já pronto. */
export function extractClickUpWorkspaceId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/clickup\.com\/(\d+)/);
  return match ? match[1] : trimmed;
}
