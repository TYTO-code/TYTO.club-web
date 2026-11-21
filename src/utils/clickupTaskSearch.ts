import type { AvailableClickUpTask } from '../services/clickupService';

/** Quantas tasks o seletor desenha de uma vez: escopo grande (milhares) trava a tela se for tudo. */
export const TASK_PICKER_PAGE = 200;

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Filtra as tasks do seletor da missão pelo que o líder digitou: todas as palavras precisam aparecer
 * no nome, no status ou no ID da task (sem acento, sem diferença de maiúscula). Busca vazia = tudo.
 * Tasks já marcadas (`keep`) nunca somem da lista, para não parecer que a seleção foi perdida.
 */
export function filterAvailableTasks(
  tasks: readonly AvailableClickUpTask[],
  query: string,
  keep: ReadonlySet<string> = new Set(),
): AvailableClickUpTask[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...tasks];
  return tasks.filter((task) => {
    if (keep.has(task.id)) return true;
    const haystack = normalize(`${task.name} ${task.status} ${task.id}`);
    return words.every((word) => haystack.includes(word));
  });
}
