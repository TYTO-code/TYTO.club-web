/** Leitura defensiva e rótulos do botão do Rex para o assistente (LLM) de vendas. Lógica pura, sem rede. */

export type AssistantReason = 'env_off' | 'no_key' | 'rex_off' | 'on';

export interface AssistantView {
  /** Botão do Rex. */
  enabled: boolean;
  /** O que de fato vale agora. */
  effective: 'llm' | 'mechanical';
  reason: AssistantReason;
  canToggle: boolean;
  updatedByName: string | null;
  updatedAt: string | null;
}

const REASONS: readonly AssistantReason[] = ['env_off', 'no_key', 'rex_off', 'on'];

export function parseAssistantView(raw: unknown): AssistantView {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const reason = REASONS.includes(o.reason as AssistantReason) ? (o.reason as AssistantReason) : 'env_off';
  return {
    enabled: o.enabled === true,
    effective: o.effective === 'llm' ? 'llm' : 'mechanical',
    reason,
    canToggle: o.canToggle === true,
    updatedByName: typeof o.updatedByName === 'string' && o.updatedByName ? o.updatedByName : null,
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : null,
  };
}

/** O botão está ligado, mas o assistente ainda não roda (falta variável ou chave no servidor). */
export function isWaitingOnServer(view: AssistantView): boolean {
  return view.enabled && view.effective === 'mechanical' && (view.reason === 'env_off' || view.reason === 'no_key');
}
