import { describe, expect, it } from 'vitest';
import { TUTORIAL_STEPS } from '../data/tutorial';
import { translations } from '../config/locales';
import {
  clampStep,
  isFirstStep,
  isInternalHref,
  fillTemplate,
  isLastStep,
  shouldOpenFromHash,
  stepProgress,
} from './tutorial';

describe('navegação do tutorial', () => {
  it('mantém o índice dentro dos passos', () => {
    expect(clampStep(-3, 5)).toBe(0);
    expect(clampStep(2, 5)).toBe(2);
    expect(clampStep(9, 5)).toBe(4);
    expect(clampStep(1.7, 5)).toBe(1);
    expect(clampStep(Number.NaN, 5)).toBe(0);
    expect(clampStep(3, 0)).toBe(0);
  });

  it('sabe o primeiro e o último passo', () => {
    expect(isFirstStep(0)).toBe(true);
    expect(isFirstStep(1)).toBe(false);
    expect(isLastStep(4, 5)).toBe(true);
    expect(isLastStep(3, 5)).toBe(false);
  });

  it('mostra o progresso', () => {
    expect(stepProgress(4, 5)).toBe(1);
    expect(stepProgress(0, 4)).toBe(0.25);
    expect(stepProgress(0, 0)).toBe(0);
  });

  it('abre pelo #tutorial', () => {
    expect(shouldOpenFromHash('#tutorial')).toBe(true);
    expect(shouldOpenFromHash('#TUTORIAL')).toBe(true);
    expect(shouldOpenFromHash('')).toBe(false);
    expect(shouldOpenFromHash('#sons')).toBe(false);
  });

  it('aceita só link interno', () => {
    expect(isInternalHref('/missions')).toBe(true);
    expect(isInternalHref('//evil.example')).toBe(false);
    expect(isInternalHref('https://example.com')).toBe(false);
  });
});

describe('fillTemplate', () => {
  it('troca as chaves conhecidas e deixa as outras', () => {
    expect(fillTemplate('{current} de {total}', { current: 2, total: 11 })).toBe('2 de 11');
    expect(fillTemplate('de {first} a {x}', { first: 'Neófito' })).toBe('de Neófito a {x}');
  });
});

describe('passos do tutorial', () => {
  const locales = Object.entries(translations);

  it('tem ids únicos e começa nas boas-vindas', () => {
    const ids = TUTORIAL_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('welcome');
  });

  it('tem texto em todos os idiomas, com rótulo onde há link', () => {
    for (const [lang, t] of locales) {
      for (const step of TUTORIAL_STEPS) {
        const text = t.tutorial.steps[step.id];
        expect(text, `${lang}.${step.id}`).toBeDefined();
        expect(text.title.trim(), `${lang}.${step.id}.title`).not.toBe('');
        expect(text.body.length, `${lang}.${step.id}.body`).toBeGreaterThan(0);
        for (const paragraph of text.body) expect(paragraph.trim()).not.toBe('');
        expect(text.link.trim() !== '', `${lang}.${step.id}.link`).toBe(Boolean(step.href));
      }
    }
  });

  it('não sobra passo sem estrutura nos textos', () => {
    const ids = new Set<string>(TUTORIAL_STEPS.map((s) => s.id));
    for (const [, t] of locales) {
      for (const key of Object.keys(t.tutorial.steps)) expect(ids.has(key)).toBe(true);
    }
  });

  it('só aponta para rotas internas', () => {
    for (const step of TUTORIAL_STEPS) {
      if (step.href) expect(isInternalHref(step.href)).toBe(true);
    }
  });
});
