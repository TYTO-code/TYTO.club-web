import type { GerenteClickUpTask } from '../types/gerente';

/** Quantas tasks a lista do `/gerente` desenha de uma vez (escopo grande tem milhares). */
export const GERENTE_TASKS_PAGE = 200;

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Filtra as tasks do ClickUp mostradas no `/gerente`: todas as palavras precisam aparecer no nome,
 * no status ou no ID (sem acento nem maiúscula). Concluídas só com `showDone`. Abertas primeiro.
 */
export function filterGerenteTasks(
  tasks: readonly GerenteClickUpTask[],
  query: string,
  showDone: boolean,
): GerenteClickUpTask[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return tasks
    .filter((t) => showDone || !t.concluida)
    .filter((t) => {
      if (words.length === 0) return true;
      const haystack = normalize(`${t.name} ${t.status} ${t.id}`);
      return words.every((w) => haystack.includes(w));
    })
    .sort((a, b) => Number(a.concluida) - Number(b.concluida));
}
