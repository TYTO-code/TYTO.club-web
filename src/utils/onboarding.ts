/**
 * Regras puras do onboarding no site (sem React nem rede): leitura da resposta da API e o que mostrar
 * em cada momento. Quem decide elegibilidade e o checklist conferido é a `TYTO.club-API`.
 */
import {
  ACTIVATION_ITEMS,
  CHECKLIST_ITEMS,
  FIRST_VISIT_TIPS,
  GOAL_SUGGESTIONS,
  ONBOARDING_EXPERIENCE,
  ONBOARDING_GOALS,
  ONBOARDING_STATUSES,
  ONBOARDING_STEPS,
  type ChecklistItem,
  type FirstVisitTipId,
  type OnboardingExperience,
  type OnboardingGoal,
  type OnboardingStatus,
  type OnboardingStep,
} from '../data/onboarding';

export interface OnboardingView {
  eligible: boolean;
  status: OnboardingStatus;
  currentStep: OnboardingStep;
  answers: { goal?: OnboardingGoal; experience?: OnboardingExperience };
  checklist: Array<{ id: ChecklistItem; done: boolean }>;
  checklistDismissed: boolean;
  tipsSeen: string[];
  activated: boolean;
}

const includes = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

/** Lê `data` de `GET/PATCH /api/onboarding/me`; resposta estranha vira "não elegível" (nada aparece). */
export function parseOnboardingView(raw: unknown): OnboardingView | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.eligible !== 'boolean') return null;
  const answers = (data.answers && typeof data.answers === 'object' ? data.answers : {}) as Record<string, unknown>;
  const checklistRaw = Array.isArray(data.checklist) ? data.checklist : [];
  const doneById = new Map<string, boolean>();
  for (const entry of checklistRaw) {
    if (entry && typeof entry === 'object' && includes(CHECKLIST_ITEMS, (entry as { id?: unknown }).id)) {
      doneById.set((entry as { id: string }).id, (entry as { done?: unknown }).done === true);
    }
  }
  const checklist = CHECKLIST_ITEMS.map((id) => ({ id, done: doneById.get(id) ?? false }));
  return {
    eligible: data.eligible,
    status: includes(ONBOARDING_STATUSES, data.status) ? data.status : 'not_started',
    currentStep: includes(ONBOARDING_STEPS, data.currentStep) ? data.currentStep : 'welcome',
    answers: {
      ...(includes(ONBOARDING_GOALS, answers.goal) ? { goal: answers.goal } : {}),
      ...(includes(ONBOARDING_EXPERIENCE, answers.experience) ? { experience: answers.experience } : {}),
    },
    checklist,
    checklistDismissed: data.checklistDismissed === true,
    tipsSeen: Array.isArray(data.tipsSeen) ? data.tipsSeen.filter((tip): tip is string => typeof tip === 'string') : [],
    activated: ACTIVATION_ITEMS.every((id) => doneById.get(id) === true) || data.activated === true,
  };
}

/** O Domus é a casa do onboarding: boas-vindas e tour só começam lá. */
export function isHomePath(pathname: string): boolean {
  return pathname === '/' || pathname === '/dashboard';
}

/**
 * Qual tela do modal de boas-vindas abrir agora (ou nenhuma). Só conta elegível, no Domus, e só
 * enquanto o fluxo não foi concluído nem pulado. Quem parou no tour volta direto para ele.
 */
export function welcomeScreenFor(view: OnboardingView | null, pathname: string): 'welcome' | 'questions' | 'tour' | null {
  if (!view?.eligible || !isHomePath(pathname)) return null;
  if (view.status === 'completed' || view.status === 'skipped') return null;
  if (view.status === 'not_started') return 'welcome';
  if (view.currentStep === 'questions') return 'questions';
  if (view.currentStep === 'tour' || view.currentStep === 'checklist') return 'tour';
  return 'welcome';
}

export function checklistProgress(view: OnboardingView): { done: number; total: number; fraction: number } {
  const total = view.checklist.length;
  const done = view.checklist.filter((item) => item.done).length;
  return { done, total, fraction: total === 0 ? 0 : done / total };
}

/** Checklist aparece para conta elegível até ser escondido ou ficar todo feito. */
export function shouldShowChecklist(view: OnboardingView | null): boolean {
  if (!view?.eligible || view.checklistDismissed) return false;
  const { done, total } = checklistProgress(view);
  return done < total;
}

/** Dica de primeira visita para esta rota, se o membro elegível ainda não a viu. */
export function tipForPath(view: OnboardingView | null, pathname: string): FirstVisitTipId | null {
  if (!view?.eligible) return null;
  const path = pathname.replace(/\/+$/, '') || '/';
  const tip = FIRST_VISIT_TIPS.find((entry) => entry.path === path);
  if (!tip || view.tipsSeen.includes(tip.id)) return null;
  return tip.id;
}

/** Rota sugerida pelo objetivo escolhido nas perguntas (nenhuma se pulou). */
export function suggestionFor(view: OnboardingView | null): string | null {
  const goal = view?.answers.goal;
  return goal ? GOAL_SUGGESTIONS[goal] : null;
}

/** Troca `{chave}` pelo valor; chave desconhecida fica como está. */
export function fillText(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}
