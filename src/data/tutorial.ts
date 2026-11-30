/**
 * Passos do tutorial da plataforma (botão "Ver tutorial" em /configuracoes).
 *
 * Aqui fica só a estrutura (ordem, ícone e tela de cada passo); o texto fica em `src/config/locales.ts`
 * (`tutorial.steps.<id>`, em pt, en e es) e descreve só o que já existe nas telas. Passo novo = uma
 * entrada aqui + o texto nos três idiomas. `src/utils/tutorial.test.ts` confere ids, textos e links.
 */

export type TutorialIcon =
  | 'welcome'
  | 'home'
  | 'profile'
  | 'missions'
  | 'tiers'
  | 'dracmas'
  | 'duels'
  | 'projects'
  | 'map'
  | 'study'
  | 'settings';

export type TutorialStepId =
  | 'welcome'
  | 'domus'
  | 'profile'
  | 'missions'
  | 'tiers'
  | 'dracmas'
  | 'duels'
  | 'projects'
  | 'map'
  | 'study'
  | 'settings';

export interface TutorialStep {
  id: TutorialStepId;
  icon: TutorialIcon;
  /** Atalho para a tela do passo (rota interna do site); o rótulo vem do texto do passo. */
  href?: string;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  { id: 'welcome', icon: 'welcome' },
  { id: 'domus', icon: 'home', href: '/' },
  { id: 'profile', icon: 'profile' },
  { id: 'missions', icon: 'missions', href: '/missions' },
  { id: 'tiers', icon: 'tiers', href: '/hierarquia' },
  { id: 'dracmas', icon: 'dracmas', href: '/carteira' },
  { id: 'duels', icon: 'duels', href: '/duelos' },
  { id: 'projects', icon: 'projects', href: '/projects' },
  { id: 'map', icon: 'map', href: '/mapa-polis' },
  { id: 'study', icon: 'study', href: '/study' },
  { id: 'settings', icon: 'settings' },
];
