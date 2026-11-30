/**
 * Regras puras dos tutoriais com tour (sem React nem DOM): achar o tutorial, montar e ler o link que
 * inicia o tour, e contar os passos. O desenho do tour (Driver.js) fica em `TutorialTourRunner`.
 */
import { TOUR_PARAM, TUTORIALS, type Tutorial } from '../data/tutorials';

export function findTutorial(id: string | null | undefined): Tutorial | undefined {
  if (!id) return undefined;
  return (TUTORIALS as readonly Tutorial[]).find((tutorial) => tutorial.id === id);
}

/** Tutorial que abre o guia geral (modal) em vez de um tour. */
export function isGuideOnly(tutorial: Tutorial): boolean {
  return !tutorial.path || tutorial.steps.length === 0;
}

/** Link que inicia o tour: a rota do tutorial com `?tour=<id>`. `null` para o guia geral. */
export function tourHref(tutorial: Tutorial): string | null {
  if (isGuideOnly(tutorial) || !tutorial.path) return null;
  return `${tutorial.path}?${TOUR_PARAM}=${encodeURIComponent(tutorial.id)}`;
}

/** Tutorial pedido pela URL (`?tour=...`), ou `undefined` se não houver ou não existir. */
export function tourFromSearch(search: string): Tutorial | undefined {
  const tutorial = findTutorial(new URLSearchParams(search).get(TOUR_PARAM));
  return tutorial && !isGuideOnly(tutorial) ? tutorial : undefined;
}

/** A mesma query sem o parâmetro do tour (o resto fica), com `?` na frente ou vazia. */
export function stripTourParam(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(TOUR_PARAM);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

export function stepCount(tutorial: Tutorial): number {
  return tutorial.steps.length;
}

/** "3 passos" / "1 passo": o texto vem de `{count}`. */
export function fillCount(text: string, count: number): string {
  return text.replace('{count}', String(count));
}
