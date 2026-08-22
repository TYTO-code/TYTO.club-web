/**
 * Registro de temas de evento — o ponto de conexão entre um tipo de evento (criado pelo
 * Tribuno/Conselheiro/Rex pelo formulário, ver `PolisEventsPanel.tsx`/`NationalEventsPanel.tsx`/
 * `GlobalEventsPanel.tsx`) e o SCSS que fica ativo enquanto ele estiver no ar.
 *
 * Pra adicionar um novo tipo de evento:
 * 1. Crie `src/styles/events/_seu-tipo.scss` com as regras, escopadas em
 *    `body.theme-event-seu-tipo { ... }` (mesmo padrão dos dois já existentes).
 * 2. Adicione `@use './seu-tipo';` em `src/styles/events/index.scss`.
 * 3. Adicione uma entrada aqui embaixo com a mesma `className` usada no SCSS.
 * Não precisa mexer em mais nada — os formulários de evento já listam qualquer tipo registrado
 * aqui automaticamente, e o overlay (`SeasonEventOverlay.tsx`) aplica a classe sozinho enquanto o
 * evento estiver dentro do período.
 */
export interface EventThemeDef {
  /** Chave gravada em `CommunityEvent.type` — estável, nunca renomear um já usado (eventos antigos referenciam por essa chave). */
  key: string;
  /** Nome mostrado no formulário de criação de evento. */
  label: string;
  /** Classe CSS aplicada ao overlay global enquanto o evento está ativo. */
  className: string;
}

export const EVENT_THEME_REGISTRY: EventThemeDef[] = [
  { key: 'torneio_ciberseguranca', label: 'Torneio de Cibersegurança', className: 'theme-event-torneio-ciberseguranca' },
  { key: 'hackathon', label: 'Hackathon', className: 'theme-event-hackathon' },
];

export function getEventThemeDef(key: string): EventThemeDef | undefined {
  return EVENT_THEME_REGISTRY.find((def) => def.key === key);
}
