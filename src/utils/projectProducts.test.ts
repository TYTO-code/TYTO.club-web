import { describe, expect, it } from 'vitest';
import { groupByProject, parsePublicProjectProducts, payloadFromForm, splitHighlights } from './projectProducts';

describe('splitHighlights', () => {
  it('separa por vírgula, limpa espaços e tira repetidos', () => {
    expect(splitHighlights(' IA,  Relatórios , ia,,')).toEqual(['IA', 'Relatórios']);
    expect(splitHighlights('')).toEqual([]);
  });
});

describe('payloadFromForm', () => {
  it('converte o formulário no corpo da API', () => {
    expect(
      payloadFromForm({ name: ' App ', tagline: ' t ', description: '', status: 'beta', highlights: 'a, b', url: ' https://x.com ', public: false }),
    ).toEqual({ name: 'App', tagline: 't', description: '', status: 'beta', highlights: ['a', 'b'], url: 'https://x.com', public: false });
  });
});

describe('parsePublicProjectProducts', () => {
  it('descarta itens inválidos e links que não são https', () => {
    const body = {
      data: {
        products: [
          { id: '1', projectId: 'p', projectTitle: 'EngScan', name: 'App', status: 'beta', highlights: ['IA', 3], url: 'javascript:alert(1)' },
          { id: '2', projectId: 'p', name: 'Sem status' },
          { id: '3', projectId: 'q', name: 'Site', status: 'disponivel', url: 'https://x.com' },
          null,
        ],
      },
    };
    const result = parsePublicProjectProducts(body);
    expect(result.map((p) => p.id)).toEqual(['1', '3']);
    expect(result[0]).toMatchObject({ highlights: ['IA'], url: '' });
    expect(result[1]).toMatchObject({ projectTitle: 'Projeto', url: 'https://x.com' });
    expect(parsePublicProjectProducts({})).toEqual([]);
  });
});

describe('groupByProject', () => {
  it('agrupa mantendo a ordem', () => {
    const make = (id: string, projectId: string) => ({ id, projectId, projectTitle: projectId, name: id, tagline: '', description: '', status: 'beta' as const, highlights: [], url: '' });
    const groups = groupByProject([make('a', 'p1'), make('b', 'p2'), make('c', 'p1')]);
    expect(groups.map((g) => [g.projectId, g.products.map((p) => p.id)])).toEqual([['p1', ['a', 'c']], ['p2', ['b']]]);
  });
});
