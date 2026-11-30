import { describe, expect, it } from 'vitest';
import { ONBOARDING_CONTENT } from '../content/onboarding';
import {
  CHECKLIST_ITEMS,
  CHECKLIST_TARGETS,
  FIRST_VISIT_TIPS,
  GOAL_SUGGESTIONS,
  ONBOARDING_EXPERIENCE,
  ONBOARDING_GOALS,
  TOUR_STEPS,
} from '../data/onboarding';
import {
  checklistProgress,
  fillText,
  parseOnboardingView,
  shouldShowChecklist,
  suggestionFor,
  tipForPath,
  welcomeScreenFor,
  type OnboardingView,
} from './onboarding';

const base: OnboardingView = {
  eligible: true,
  status: 'not_started',
  currentStep: 'welcome',
  answers: {},
  checklist: CHECKLIST_ITEMS.map((id) => ({ id, done: false })),
  checklistDismissed: false,
  tipsSeen: [],
  activated: false,
};

describe('conteúdo do onboarding', () => {
  it.each(['pt', 'en', 'es'] as const)('tem todos os textos em %s', (locale) => {
    const c = ONBOARDING_CONTENT[locale];
    for (const step of TOUR_STEPS) {
      expect(c.tour.steps[step.id].title.trim()).not.toBe('');
      expect(c.tour.steps[step.id].text.trim()).not.toBe('');
    }
    for (const item of CHECKLIST_ITEMS) {
      expect(c.checklist.items[item].title.trim()).not.toBe('');
      expect(c.checklist.items[item].cta.trim()).not.toBe('');
    }
    for (const tip of FIRST_VISIT_TIPS) expect(c.tips[tip.id].text.trim()).not.toBe('');
    for (const goal of ONBOARDING_GOALS) expect(c.questions.goals[goal].trim()).not.toBe('');
    for (const level of ONBOARDING_EXPERIENCE) expect(c.questions.experience[level].trim()).not.toBe('');
  });

  it('o tour tem de 3 a 5 passos e ids únicos', () => {
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(3);
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(5);
    expect(new Set(TOUR_STEPS.map((s) => s.id)).size).toBe(TOUR_STEPS.length);
  });

  it('todo item do checklist e toda sugestão levam a algum lugar interno', () => {
    for (const item of CHECKLIST_ITEMS) {
      const target = CHECKLIST_TARGETS[item];
      expect(Boolean(target.href || target.action)).toBe(true);
      if (target.href) expect(target.href.startsWith('/')).toBe(true);
    }
    for (const href of Object.values(GOAL_SUGGESTIONS)) expect(href.startsWith('/')).toBe(true);
  });
});

describe('parseOnboardingView', () => {
  it('resposta inválida não mostra nada', () => {
    expect(parseOnboardingView(null)).toBeNull();
    expect(parseOnboardingView({})).toBeNull();
  });

  it('normaliza valores desconhecidos e completa o checklist', () => {
    const view = parseOnboardingView({
      eligible: true,
      status: 'x',
      currentStep: 'tour',
      answers: { goal: 'build', experience: 'zzz' },
      checklist: [{ id: 'profile', done: true }, { id: 'hack', done: true }],
      tipsSeen: ['map', 3],
    });
    expect(view?.status).toBe('not_started');
    expect(view?.currentStep).toBe('tour');
    expect(view?.answers).toEqual({ goal: 'build' });
    expect(view?.checklist.map((i) => i.id)).toEqual([...CHECKLIST_ITEMS]);
    expect(view?.checklist.find((i) => i.id === 'profile')?.done).toBe(true);
    expect(view?.tipsSeen).toEqual(['map']);
    expect(view?.activated).toBe(false);
  });
});

describe('welcomeScreenFor', () => {
  it('conta antiga (não elegível) não vê nada', () => {
    expect(welcomeScreenFor({ ...base, eligible: false }, '/')).toBeNull();
    expect(welcomeScreenFor(null, '/')).toBeNull();
  });

  it('só abre no Domus', () => {
    expect(welcomeScreenFor(base, '/')).toBe('welcome');
    expect(welcomeScreenFor(base, '/dashboard')).toBe('welcome');
    expect(welcomeScreenFor(base, '/missions')).toBeNull();
  });

  it('retoma de onde parou e some depois de concluir ou pular', () => {
    expect(welcomeScreenFor({ ...base, status: 'in_progress', currentStep: 'questions' }, '/')).toBe('questions');
    expect(welcomeScreenFor({ ...base, status: 'in_progress', currentStep: 'tour' }, '/')).toBe('tour');
    expect(welcomeScreenFor({ ...base, status: 'completed' }, '/')).toBeNull();
    expect(welcomeScreenFor({ ...base, status: 'skipped' }, '/')).toBeNull();
  });
});

describe('checklist', () => {
  it('conta o progresso', () => {
    const view = { ...base, checklist: base.checklist.map((i, n) => ({ ...i, done: n < 2 })) };
    expect(checklistProgress(view)).toEqual({ done: 2, total: 4, fraction: 0.5 });
  });

  it('some quando escondido, todo feito ou conta não elegível', () => {
    expect(shouldShowChecklist(base)).toBe(true);
    expect(shouldShowChecklist({ ...base, checklistDismissed: true })).toBe(false);
    expect(shouldShowChecklist({ ...base, eligible: false })).toBe(false);
    expect(shouldShowChecklist({ ...base, checklist: base.checklist.map((i) => ({ ...i, done: true })) })).toBe(false);
  });
});

describe('tipForPath', () => {
  it('mostra a dica uma única vez por rota', () => {
    expect(tipForPath(base, '/missions')).toBe('missions');
    expect(tipForPath(base, '/missions/')).toBe('missions');
    expect(tipForPath({ ...base, tipsSeen: ['missions'] }, '/missions')).toBeNull();
    expect(tipForPath(base, '/configuracoes')).toBeNull();
    expect(tipForPath({ ...base, eligible: false }, '/missions')).toBeNull();
  });
});

describe('suggestionFor e fillText', () => {
  it('sugere pelo objetivo', () => {
    expect(suggestionFor({ ...base, answers: { goal: 'build' } })).toBe('/projects');
    expect(suggestionFor(base)).toBeNull();
  });

  it('preenche o modelo', () => {
    expect(fillText('{current} de {total} {x}', { current: 1, total: 5 })).toBe('1 de 5 {x}');
  });
});
