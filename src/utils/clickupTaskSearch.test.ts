import { describe, expect, it } from 'vitest';
import type { AvailableClickUpTask } from '../services/clickupService';
import { filterAvailableTasks } from './clickupTaskSearch';

function task(id: string, name: string, status = 'em andamento'): AvailableClickUpTask {
  return { id, name, url: `https://app.clickup.com/t/${id}`, status, statusType: 'custom', weight: 1, started: true, linked: false };
}

const TASKS = [task('abc1', 'Tela de Avaliação'), task('abc2', 'API de pagamento', 'a fazer'), task('xyz9', 'Revisão de contrato')];

describe('filterAvailableTasks', () => {
  it('busca vazia devolve tudo', () => {
    expect(filterAvailableTasks(TASKS, '  ')).toHaveLength(3);
  });

  it('ignora acento e maiúscula e exige todas as palavras', () => {
    expect(filterAvailableTasks(TASKS, 'avaliacao').map((t) => t.id)).toEqual(['abc1']);
    expect(filterAvailableTasks(TASKS, 'API pagamento').map((t) => t.id)).toEqual(['abc2']);
    expect(filterAvailableTasks(TASKS, 'api contrato')).toHaveLength(0);
  });

  it('acha por status e por ID', () => {
    expect(filterAvailableTasks(TASKS, 'a fazer').map((t) => t.id)).toEqual(['abc2']);
    expect(filterAvailableTasks(TASKS, 'xyz9').map((t) => t.id)).toEqual(['xyz9']);
  });

  it('mantém as já marcadas mesmo fora da busca', () => {
    expect(filterAvailableTasks(TASKS, 'contrato', new Set(['abc1'])).map((t) => t.id)).toEqual(['abc1', 'xyz9']);
  });
});
