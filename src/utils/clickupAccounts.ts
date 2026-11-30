/*
 * Conta do ClickUp autorizada por OAuth no `/gerente` (só admin). Quem decide tudo é a
 * `TYTO.club-API`; aqui só a leitura do resultado que o callback deixa na URL.
 */

export type ClickUpAccountRedirect =
  | { status: 'authorized'; workspaces: number }
  | { status: 'connected' }
  | { status: 'error'; message: string | null };

/** Lê `?clickup=authorized&workspaces=N`, `?clickup=connected` ou `?clickup=error&message=…`. */
export function readClickUpRedirect(search: string): ClickUpAccountRedirect | null {
  const params = new URLSearchParams(search);
  const status = params.get('clickup');
  if (status === 'authorized') {
    const n = Number.parseInt(params.get('workspaces') ?? '', 10);
    return { status: 'authorized', workspaces: Number.isFinite(n) && n >= 0 ? n : 0 };
  }
  if (status === 'connected') return { status: 'connected' };
  if (status === 'error') {
    const message = (params.get('message') ?? '').trim().slice(0, 300);
    return { status: 'error', message: message || null };
  }
  return null;
}

/** A mesma query sem os parâmetros do callback (para limpar a barra de endereço). */
export function withoutClickUpRedirect(search: string): string {
  const params = new URLSearchParams(search);
  for (const key of ['clickup', 'workspaces', 'message', 'projectId']) params.delete(key);
  const query = params.toString();
  return query ? `?${query}` : '';
}
