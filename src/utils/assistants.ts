/*
 * Assistentes virtuais do membro (ponte de dados). Lógica de exibição pura: quem valida, guarda e
 * decide o que cada assistente vê é a TYTO.club-API (`/api/assistants`, `/api/bridge`). Aqui só rótulos
 * de escopo, estado e a leitura defensiva da resposta.
 */

export const ASSISTANT_SCOPES = ['perfil', 'tasks', 'projetos', 'gemeo'] as const;
export type AssistantScope = (typeof ASSISTANT_SCOPES)[number];
export type AssistantStatus = 'active' | 'revoked' | 'expired';

export interface MemberAssistant {
  id: string;
  name: string;
  scopes: AssistantScope[];
  status: AssistantStatus;
  hint: string;
  createdAt: number;
  expiresAt: number;
  lastUsedAt: number | null;
}

export const TTL_OPTIONS = [30, 90, 180, 365] as const;
export const MAX_ACTIVE_ASSISTANTS = 5;

const isScope = (v: unknown): v is AssistantScope => ASSISTANT_SCOPES.includes(v as AssistantScope);
const isStatus = (v: unknown): v is AssistantStatus => v === 'active' || v === 'revoked' || v === 'expired';

/** Leitura defensiva: item fora do formato some em vez de quebrar a tela. */
export function readAssistants(raw: unknown): MemberAssistant[] {
  if (!Array.isArray(raw)) return [];
  const out: MemberAssistant[] = [];
  for (const item of raw) {
    const a = (item ?? {}) as Record<string, unknown>;
    if (typeof a.id !== 'string' || typeof a.name !== 'string' || !isStatus(a.status)) continue;
    out.push({
      id: a.id,
      name: a.name,
      scopes: Array.isArray(a.scopes) ? a.scopes.filter(isScope) : [],
      status: a.status,
      hint: typeof a.hint === 'string' ? a.hint : '',
      createdAt: Number(a.createdAt) || 0,
      expiresAt: Number(a.expiresAt) || 0,
      lastUsedAt: typeof a.lastUsedAt === 'number' ? a.lastUsedAt : null,
    });
  }
  return out;
}

export const activeCount = (list: readonly MemberAssistant[]): number => list.filter((a) => a.status === 'active').length;

/** Endereço base da ponte que o membro cola na API do assistente. */
export const bridgeBaseUrl = (apiUrl: string): string => `${apiUrl.replace(/\/+$/, '')}/api/bridge`;

/** Só os 4 últimos caracteres, para reconhecer o token na lista (nunca o token inteiro). */
export const tokenHint = (hint: string): string => (hint ? `tyas_…${hint}` : 'tyas_…');
