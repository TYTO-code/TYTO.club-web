import { describe, expect, it } from 'vitest';
import { filterGerenteTasks } from './gerenteTasks';

const tasks = [
  { id: 'a1', name: 'Integração de pagamento', url: 'https://app.clickup.com/t/a1', status: 'em andamento', concluida: false },
  { id: 'b2', name: 'Tela de login', url: 'https://app.clickup.com/t/b2', status: 'complete', concluida: true },
  { id: 'c3', name: 'Relatório mensal', url: 'https://app.clickup.com/t/c3', status: 'to do', concluida: false },
];

describe('lista de tasks do ClickUp no /gerente', () => {
  it('esconde concluídas por padrão e mostra quando pedido, abertas primeiro', () => {
    expect(filterGerenteTasks(tasks, '', false).map((t) => t.id)).toEqual(['a1', 'c3']);
    expect(filterGerenteTasks([tasks[1], ...tasks], '', true).map((t) => t.id)[0]).toBe('a1');
    expect(filterGerenteTasks(tasks, '', true)).toHaveLength(3);
  });

  it('pesquisa sem acento, por nome, status ou ID', () => {
    expect(filterGerenteTasks(tasks, 'integracao', false).map((t) => t.id)).toEqual(['a1']);
    expect(filterGerenteTasks(tasks, 'TO DO', false).map((t) => t.id)).toEqual(['c3']);
    expect(filterGerenteTasks(tasks, 'b2', true).map((t) => t.id)).toEqual(['b2']);
    expect(filterGerenteTasks(tasks, 'login', false)).toEqual([]);
  });
});
