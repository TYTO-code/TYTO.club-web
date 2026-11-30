/**
 * Estrutura do onboarding do membro novo (boas-vindas → perguntas → tour → checklist de ativação).
 *
 * As listas de status, etapas, itens e respostas são cópia de `TYTO.club-API/src/domain/onboarding.ts`
 * (quem decide e grava é a API); mudou lá, muda aqui. Os textos ficam em `src/content/onboarding.ts`.
 * `src/utils/onboarding.test.ts` confere que todo id daqui tem texto nos três idiomas.
 */

export const ONBOARDING_STATUSES = ['not_started', 'in_progress', 'completed', 'skipped'] as const;
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number];

export const ONBOARDING_STEPS = ['welcome', 'questions', 'tour', 'checklist'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** `profile` e `first_mission` a API confere; `tour` e `explore_map` o site marca. */
export const CHECKLIST_ITEMS = ['profile', 'first_mission', 'tour', 'explore_map'] as const;
export type ChecklistItem = (typeof CHECKLIST_ITEMS)[number];
export type SelfReportedItem = 'tour' | 'explore_map';

/** Ativação ("momento aha"): perfil completo + primeira missão aceita (decisão de 30/11/2026). */
export const ACTIVATION_ITEMS: readonly ChecklistItem[] = ['profile', 'first_mission'];

export const ONBOARDING_GOALS = ['learn', 'build', 'community', 'earn'] as const;
export type OnboardingGoal = (typeof ONBOARDING_GOALS)[number];
export const ONBOARDING_EXPERIENCE = ['starting', 'junior', 'experienced'] as const;
export type OnboardingExperience = (typeof ONBOARDING_EXPERIENCE)[number];

/** Onde cada item do checklist leva. `profile` abre o editor de perfil (evento, não rota). */
export const CHECKLIST_TARGETS: Record<ChecklistItem, { href?: string; action?: 'open-profile' | 'start-tour' }> = {
  profile: { action: 'open-profile' },
  first_mission: { href: '/missions' },
  tour: { action: 'start-tour' },
  explore_map: { href: '/mapa-polis' },
};

/** Próximo passo sugerido pelo objetivo escolhido nas perguntas. */
export const GOAL_SUGGESTIONS: Record<OnboardingGoal, string> = {
  learn: '/study',
  build: '/projects',
  community: '/members',
  earn: '/missions',
};

/**
 * Passos do tour guiado, no Domus (`/`). `target` é o valor de `data-onboarding` no elemento destacado;
 * se ele não estiver visível (ex.: menu escondido no celular), o passo aparece centralizado.
 */
export const TOUR_STEPS = [
  { id: 'tour-economy', target: 'economy' },
  { id: 'tour-contracts', target: 'contracts' },
  { id: 'tour-achievements', target: 'achievements' },
  { id: 'tour-shortcuts', target: 'shortcuts' },
  { id: 'tour-help', target: 'help' },
] as const;
export type TourStepId = (typeof TOUR_STEPS)[number]['id'];

/** Dicas de primeira visita: aparecem uma única vez por funcionalidade (rota). */
export const FIRST_VISIT_TIPS = [
  { id: 'missions', path: '/missions' },
  { id: 'map', path: '/mapa-polis' },
  { id: 'wallet', path: '/carteira' },
  { id: 'projects', path: '/projects' },
  { id: 'duels', path: '/duelos' },
  { id: 'study', path: '/study' },
] as const;
export type FirstVisitTipId = (typeof FIRST_VISIT_TIPS)[number]['id'];

/** Atalho do guia completo (tutorial de 11 passos em /configuracoes). */
export const FULL_GUIDE_HREF = '/configuracoes#tutorial';
