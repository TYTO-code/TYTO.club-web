import { describe, expect, it } from 'vitest';
import { TOUR_PARAM, TUTORIALS, TUTORIAL_GROUPS, type Tutorial, type TutorialId } from '../data/tutorials';
import { TUTORIALS_CONTENT } from '../content/tutorials';
import { fillCount, findTutorial, isGuideOnly, stepCount, stripTourParam, tourFromSearch, tourHref } from './tutorials';

const all = TUTORIALS as readonly Tutorial[];

describe('lista de tutoriais', () => {
  it('tem ids únicos e grupos conhecidos', () => {
    const ids = all.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of all) expect(TUTORIAL_GROUPS).toContain(t.group);
  });

  it('só um card abre o guia geral; os outros têm rota interna e passos', () => {
    expect(all.filter(isGuideOnly).map((t) => t.id)).toEqual(['overview']);
    for (const t of all.filter((x) => !isGuideOnly(x))) {
      expect(t.path?.startsWith('/')).toBe(true);
      expect(t.path?.startsWith('//')).toBe(false);
      expect(t.steps.length).toBeGreaterThan(0);
    }
  });

  it('não repete passo nem alvo dentro de um tutorial', () => {
    for (const t of all) {
      const ids = t.steps.map((s) => s.id);
      expect(new Set(ids).size, t.id).toBe(ids.length);
      const targets = t.steps.flatMap((s) => (s.target ? [s.target] : []));
      expect(new Set(targets).size, t.id).toBe(targets.length);
    }
  });

  it('o último passo nunca clica nem abre nada (o tour só acaba)', () => {
    for (const t of all) {
      const last = t.steps[t.steps.length - 1];
      if (last) {
        expect(last.click ?? false, t.id).toBe(false);
        expect(last.action, t.id).toBeUndefined();
      }
    }
  });

  it('passo que clica tem alvo', () => {
    for (const t of all) for (const s of t.steps) if (s.click) expect(s.target, `${t.id}.${s.id}`).toBeTruthy();
  });
});

describe('textos nos três idiomas', () => {
  for (const [locale, content] of Object.entries(TUTORIALS_CONTENT)) {
    it(`${locale} cobre todos os tutoriais e passos, sem texto vazio`, () => {
      for (const t of all) {
        const text = content.tutorials[t.id as TutorialId];
        expect(text, `${locale}.${t.id}`).toBeDefined();
        expect(text.title.trim(), `${locale}.${t.id}.title`).not.toBe('');
        expect(text.summary.trim(), `${locale}.${t.id}.summary`).not.toBe('');
        expect(Object.keys(text.steps).sort(), `${locale}.${t.id}.steps`).toEqual(t.steps.map((s) => s.id).sort());
        for (const [id, step] of Object.entries(text.steps)) {
          expect(step.title.trim(), `${locale}.${t.id}.${id}.title`).not.toBe('');
          expect(step.text.trim(), `${locale}.${t.id}.${id}.text`).not.toBe('');
        }
      }
      for (const g of TUTORIAL_GROUPS) expect(content.groups[g].trim()).not.toBe('');
      expect(content.page.stepsMany).toContain('{count}');
    });
  }
});

describe('link do tour', () => {
  it('monta e lê o link', () => {
    const t = findTutorial('accept-mission')!;
    expect(tourHref(t)).toBe(`/missions?${TOUR_PARAM}=accept-mission`);
    expect(tourFromSearch('?tour=accept-mission')?.id).toBe('accept-mission');
    expect(tourHref(findTutorial('overview')!)).toBeNull();
  });

  it('ignora tour desconhecido, vazio ou o guia geral', () => {
    expect(tourFromSearch('')).toBeUndefined();
    expect(tourFromSearch('?tour=nao-existe')).toBeUndefined();
    expect(tourFromSearch('?tour=overview')).toBeUndefined();
    expect(findTutorial(null)).toBeUndefined();
  });

  it('tira só o parâmetro do tour da query', () => {
    expect(stripTourParam('?tour=send-dracmas')).toBe('');
    expect(stripTourParam('?a=1&tour=send-dracmas')).toBe('?a=1');
    expect(stripTourParam('')).toBe('');
  });

  it('conta passos', () => {
    expect(stepCount(findTutorial('send-dracmas')!)).toBe(5);
    expect(fillCount('{count} passos', 4)).toBe('4 passos');
  });
});
