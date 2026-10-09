import { describe, expect, it } from 'vitest';
import { completersOf, editsRemaining } from './mission';

describe('completersOf', () => {
  it('concluinte único (formato da API e formato antigo)', () => {
    expect(completersOf({ completedBy: { userId: 'a', name: 'Ana' } })).toEqual([{ uid: 'a', name: 'Ana' }]);
    expect(completersOf({ completedBy: { uid: 'b', name: 'Bia' } })).toEqual([{ uid: 'b', name: 'Bia' }]);
  });

  it('missão de tasks: todos que constam como autores de task concluída ou receberam do pote', () => {
    const result = completersOf({
      clickupTasks: {
        t1: { completedBy: { uid: 'a', name: 'Ana', clickupUserId: null, clickupEmail: null } },
        t2: { completedBy: null },
      } as never,
      clickupPayouts: { c: { weightDone: 1, paidDracmas: 5, paidXp: 0 }, d: { weightDone: 0, paidDracmas: 0, paidXp: 0 } },
    });
    expect(result.map((item) => item.uid)).toEqual(['a', 'c']);
  });

  it('missão sem concluinte não tem ninguém a contestar', () => {
    expect(completersOf({})).toEqual([]);
  });
});

describe('editsRemaining', () => {
  it('o limite é 2 e nunca fica negativo', () => {
    expect(editsRemaining({})).toBe(2);
    expect(editsRemaining({ editCount: 1 })).toBe(1);
    expect(editsRemaining({ editCount: 5 })).toBe(0);
  });
});
