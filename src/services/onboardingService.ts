import { API_URL } from './api';
import { auth } from './firebase';
import type { ChecklistItem, OnboardingExperience, OnboardingGoal, OnboardingStatus, OnboardingStep } from '../data/onboarding';
import { parseOnboardingView, type OnboardingView } from '../utils/onboarding';

/*
 * Onboarding do membro novo. Quem decide quem vê (conta nova), confere o checklist (perfil e missão)
 * e grava o progresso é a TYTO.club-API (`/api/onboarding`, `onboarding_progress/{uid}`).
 */

export interface OnboardingPatch {
  status?: Exclude<OnboardingStatus, 'not_started'>;
  currentStep?: OnboardingStep;
  answers?: { goal?: OnboardingGoal | null; experience?: OnboardingExperience | null };
  doneItem?: Extract<ChecklistItem, 'tour' | 'explore_map'>;
  checklistDismissed?: boolean;
  tipSeen?: string;
}

export type OnboardingEvent = 'step_viewed' | 'step_skipped';

async function request(path: string, init: { method?: string; body?: unknown } = {}): Promise<unknown> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/onboarding${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });

  let body: { success?: boolean; data?: unknown; message?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success) throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  return body.data;
}

function toView(data: unknown): OnboardingView {
  const view = parseOnboardingView(data);
  if (!view) throw new Error('Resposta de onboarding inválida.');
  return view;
}

export async function getOnboarding(): Promise<OnboardingView> {
  return toView(await request('/me'));
}

export async function updateOnboarding(patch: OnboardingPatch): Promise<OnboardingView> {
  return toView(await request('/me', { method: 'PATCH', body: patch }));
}

/** Recomeça do zero (e passa a mostrar o onboarding mesmo para conta antiga). */
export async function resetOnboarding(): Promise<OnboardingView> {
  return toView(await request('/me', { method: 'DELETE' }));
}

/** Evento de funil por passo. Métrica não pode atrapalhar o membro: falha é ignorada. */
export function trackOnboardingEvent(event: OnboardingEvent, step: string): void {
  request('/events', { method: 'POST', body: { event, step } }).catch(() => undefined);
}
