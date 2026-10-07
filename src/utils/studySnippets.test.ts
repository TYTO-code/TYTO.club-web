import { describe, expect, it } from 'vitest';
import { parseSnippets } from './studySnippets';

const ok = { id: '1', title: 'Hello', code: 'console.log(1)', language: 'TypeScript' };

describe('parseSnippets', () => {
  it('devolve vazio sem dado ou com JSON inválido', () => {
    expect(parseSnippets(null)).toEqual([]);
    expect(parseSnippets('')).toEqual([]);
    expect(parseSnippets('{não é json')).toEqual([]);
  });

  it('só aceita uma lista', () => {
    expect(parseSnippets(JSON.stringify({ id: '1' }))).toEqual([]);
    expect(parseSnippets('"texto"')).toEqual([]);
  });

  it('mantém snippets válidos e descarta itens fora do formato', () => {
    const raw = JSON.stringify([ok, { id: 2, title: 'x', code: 'y', language: 'z' }, null, 'lixo', { ...ok, code: undefined }]);
    expect(parseSnippets(raw)).toEqual([ok]);
  });

  it('preserva a ordem salva', () => {
    const b = { ...ok, id: '2', title: 'B' };
    expect(parseSnippets(JSON.stringify([b, ok]))).toEqual([b, ok]);
  });
});
