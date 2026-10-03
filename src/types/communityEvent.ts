/**
 * Evento da comunidade (Torneio de Cibersegurança, Hackathon, e outros tipos futuros) — enquanto
 * está no ar, o visual do site ganha um tema complementar ligado ao `type` do evento (ver
 * `src/styles/events/registry.ts`). Três escopos, cada um com seu próprio painel de criação:
 * Polis (Tribuno, `PolisEventsPanel.tsx`), Nacional/reino (Conselheiro, `NationalEventsPanel.tsx`)
 * e Global (qualquer Rex, `GlobalEventsPanel.tsx` — decisão explícita do dono do produto: sem um
 * corpo institucional "dono" de evento global na Carta hoje, a autoridade fica com o Dominatium).
 */
export type CommunityEventScope = 'global' | 'national' | 'polis';

export interface CommunityEvent {
  id: string;
  /** Chave que liga este evento a um `EventThemeDef` (`src/styles/events/registry.ts`). */
  type: string;
  name: string;
  scope: CommunityEventScope;
  /** Obrigatório quando `scope !== 'global'`. */
  countryCode?: string;
  /** Obrigatório quando `scope === 'polis'`. */
  polisId?: string;
  polisName?: string;
  /** Datas em formato `yyyy-mm-dd`, comparadas como string (ISO ordena léxico corretamente). */
  startDate: string;
  /** Inclusiva — o evento fica ativo até o fim do dia de `endDate`. */
  endDate: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
}
