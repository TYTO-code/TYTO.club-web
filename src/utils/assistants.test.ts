import { describe, expect, it } from 'vitest';
import { activeCount, bridgeBaseUrl, readAssistants, tokenHint } from './assistants';

describe('assistentes do membro', () => {
  it('lê a resposta da API de forma defensiva', () => {
    const list = readAssistants([
      { id: 'a', name: 'Zeus', scopes: ['perfil', 'admin', 'gemeo'], status: 'active', hint: 'abcd', createdAt: 1, expiresAt: 2, lastUsedAt: null },
      { id: 'b', name: 'Velho', scopes: [], status: 'expired' },
      { id: 'c', name: 'Quebrado', status: 'xyz' },
      null,
      { name: 'sem id', status: 'active' },
    ]);
    expect(list.map((a) => a.id)).toEqual(['a', 'b']);
    expect(list[0]?.scopes).toEqual(['perfil', 'gemeo']);
    expect(activeCount(list)).toBe(1);
    expect(readAssistants('lixo')).toEqual([]);
  });
  it('monta o endereço da ponte e a dica do token', () => {
    expect(bridgeBaseUrl('https://api.exemplo.com/')).toBe('https://api.exemplo.com/api/bridge');
    expect(tokenHint('abcd')).toBe('tyas_…abcd');
  });
});
