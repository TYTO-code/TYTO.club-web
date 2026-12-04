/**
 * Tutoriais com tour guiado (página `/tutoriais`). Aqui fica só a estrutura: qual tutorial existe, em que
 * tela roda e quais elementos destaca. Os textos ficam em `src/content/tutorials.ts` (pt, en e es).
 *
 * Alvo de um passo = valor de `data-tutorial="..."` no elemento da tela. Passo sem alvo (ou com o alvo
 * escondido, como no celular) aparece centralizado. `click: true` faz o "Próximo" clicar no alvo antes de
 * avançar — só para ABRIR algo (formulário, modal), nunca para confirmar uma ação: o tour não envia
 * Dracmas, não aceita missão nem desafia ninguém por conta própria.
 *
 * Tutorial novo = uma entrada em `TUTORIALS` + `data-tutorial` nas telas + texto nos três idiomas
 * (`src/utils/tutorials.test.ts` confere ids, textos e rotas).
 */

export const TUTORIAL_GROUPS = ['dracmas', 'missions', 'community', 'leadership', 'account'] as const;
export type TutorialGroup = (typeof TUTORIAL_GROUPS)[number];

export type TutorialIconName =
  | 'overview'
  | 'send'
  | 'accept'
  | 'finish'
  | 'statement'
  | 'duel'
  | 'map'
  | 'notes'
  | 'profile'
  | 'palette'
  | 'project'
  | 'launch'
  | 'manager';

export interface TourStep {
  /** Chave do texto do passo em `content.tutorials[id].steps`. */
  id: string;
  /** Valor de `data-tutorial` do elemento destacado. */
  target?: string;
  /** O "Próximo" clica no alvo (só para abrir formulário ou modal) antes de avançar. */
  click?: boolean;
  /** O "Próximo" abre algo que não depende de um alvo visível (ex.: o editor de perfil, que no celular fica dentro do menu). */
  action?: 'open-profile';
}

export interface Tutorial {
  id: string;
  group: TutorialGroup;
  icon: TutorialIconName;
  /** Rota onde o tour roda. Sem `path`/`steps`, o card abre o guia geral (modal de 11 passos). */
  path?: string;
  steps: TourStep[];
}

export const TUTORIALS = [
  { id: 'overview', group: 'account', icon: 'overview', steps: [] },
  {
    id: 'send-dracmas',
    group: 'dracmas',
    icon: 'send',
    path: '/',
    steps: [
      { id: 'balance', target: 'wallet-balance' },
      { id: 'open', target: 'transfer-open', click: true },
      { id: 'recipient', target: 'transfer-recipient' },
      { id: 'amount', target: 'transfer-amount' },
      { id: 'review', target: 'transfer-review' },
    ],
  },
  {
    id: 'wallet-statement',
    group: 'dracmas',
    icon: 'statement',
    path: '/carteira',
    steps: [
      { id: 'balance', target: 'wallet-page-balance' },
      { id: 'forecast', target: 'wallet-page-forecast' },
      { id: 'statement', target: 'wallet-page-statement' },
    ],
  },
  {
    id: 'accept-mission',
    group: 'missions',
    icon: 'accept',
    path: '/missions',
    steps: [
      { id: 'scope', target: 'mission-scope' },
      { id: 'search', target: 'mission-search' },
      { id: 'card', target: 'mission-card', click: true },
      { id: 'accept', target: 'mission-accept' },
    ],
  },
  {
    id: 'finish-mission',
    group: 'missions',
    icon: 'finish',
    path: '/',
    steps: [
      { id: 'contracts', target: 'active-contracts' },
      { id: 'finish', target: 'contract-finish' },
      { id: 'review' },
    ],
  },
  {
    id: 'challenge-duel',
    group: 'community',
    icon: 'duel',
    path: '/members',
    steps: [
      { id: 'search', target: 'members-search' },
      { id: 'card', target: 'member-card', click: true },
      { id: 'challenge', target: 'member-challenge' },
      { id: 'flow' },
    ],
  },
  {
    id: 'polis-map',
    group: 'community',
    icon: 'map',
    path: '/mapa-polis',
    steps: [
      { id: 'globe', target: 'map-globe' },
      { id: 'list', target: 'map-list' },
      { id: 'polis', target: 'map-polis-item', click: true },
      { id: 'card', target: 'map-card' },
    ],
  },
  {
    id: 'study-links',
    group: 'community',
    icon: 'notes',
    path: '/study',
    steps: [
      { id: 'links', target: 'study-links' },
      { id: 'notes', target: 'study-notes' },
      { id: 'snippets', target: 'study-snippets' },
    ],
  },
  {
    id: 'lead-project-panel',
    group: 'leadership',
    icon: 'project',
    path: '/project-dashboard',
    steps: [
      { id: 'project', target: 'project-select' },
      { id: 'ipt', target: 'project-ipt' },
      { id: 'metrics', target: 'project-metrics' },
      { id: 'clickup', target: 'project-clickup' },
      { id: 'team', target: 'project-tab-team', click: true },
      { id: 'members', target: 'project-team-manage' },
      { id: 'business', target: 'project-tab-business', click: true },
      { id: 'clients', target: 'project-clients' },
      { id: 'products', target: 'project-tab-products', click: true },
      { id: 'productsPanel', target: 'project-products' },
      { id: 'sellers', target: 'project-tab-sellers', click: true },
      { id: 'sellersPanel', target: 'project-sellers' },
    ],
  },
  {
    id: 'lead-create-mission',
    group: 'leadership',
    icon: 'launch',
    path: '/missions',
    steps: [
      { id: 'launch', target: 'mission-launch', click: true },
      { id: 'visibility', target: 'mission-visibility' },
      { id: 'xp', target: 'mission-xp' },
      { id: 'pool', target: 'mission-pool' },
      { id: 'tasks' },
      { id: 'override' },
    ],
  },
  {
    id: 'lead-gerente',
    group: 'leadership',
    icon: 'manager',
    path: '/gerente',
    steps: [
      { id: 'scope', target: 'gerente-scope' },
      { id: 'sections', target: 'gerente-sections' },
      { id: 'project', target: 'gerente-project' },
      { id: 'clickup', target: 'gerente-clickup' },
      { id: 'links' },
    ],
  },
  {
    id: 'edit-profile',
    group: 'account',
    icon: 'profile',
    path: '/',
    steps: [
      { id: 'avatar', target: 'profile-avatar', action: 'open-profile' },
      { id: 'name', target: 'profile-name' },
      { id: 'stack', target: 'profile-stack' },
      { id: 'save', target: 'profile-save' },
    ],
  },
  {
    id: 'customize',
    group: 'account',
    icon: 'palette',
    path: '/configuracoes',
    steps: [
      { id: 'theme', target: 'settings-theme' },
      { id: 'background', target: 'settings-background' },
      { id: 'language', target: 'settings-language' },
      { id: 'sounds', target: 'settings-sounds' },
      { id: 'email', target: 'settings-email' },
    ],
  },
] as const satisfies readonly Tutorial[];

export type TutorialId = (typeof TUTORIALS)[number]['id'];

/** Parâmetro de URL que inicia um tour: `/missions?tour=accept-mission`. */
export const TOUR_PARAM = 'tour';

/** Página que lista os tutoriais. */
export const TUTORIALS_HREF = '/tutoriais';
