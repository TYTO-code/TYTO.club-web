import { describe, expect, it } from 'vitest';
import { PRODUCTS, PRODUCT_CATEGORIES, type Product } from '../data/products';
import { countByStatus, groupProducts, linkKind } from './products';

const make = (id: string, category: Product['category'], status: Product['status']): Product => ({
  id,
  name: id,
  tagline: '',
  description: '',
  category,
  status,
  highlights: [],
});

describe('groupProducts', () => {
  const list = [make('a', 'comercial', 'beta'), make('b', 'plataforma', 'disponivel'), make('c', 'plataforma', 'beta')];

  it('segue a ordem das categorias e omite as vazias', () => {
    const groups = groupProducts(list, PRODUCT_CATEGORIES);
    expect(groups.map((g) => g.category)).toEqual(['plataforma', 'comercial']);
    expect(groups[0].products.map((p) => p.id)).toEqual(['b', 'c']);
  });

  it('filtra por status', () => {
    const groups = groupProducts(list, PRODUCT_CATEGORIES, 'beta');
    expect(groups.flatMap((g) => g.products.map((p) => p.id))).toEqual(['c', 'a']);
  });
});

describe('countByStatus', () => {
  it('conta cada status e o total', () => {
    const counts = countByStatus([make('a', 'comercial', 'beta'), make('b', 'comercial', 'beta'), make('c', 'comercial', 'disponivel')]);
    expect(counts).toEqual({ todos: 3, disponivel: 1, beta: 2, desenvolvimento: 0 });
  });
});

describe('linkKind', () => {
  it('distingue rota interna, URL externa e o resto', () => {
    expect(linkKind('/mapa')).toBe('internal');
    expect(linkKind('https://tyto.club')).toBe('external');
    expect(linkKind('//evil.example')).toBeNull();
    expect(linkKind('javascript:alert(1)')).toBeNull();
    expect(linkKind('http://inseguro.example')).toBeNull();
  });
});

describe('catálogo', () => {
  it('tem ids únicos, categoria conhecida e links válidos', () => {
    const ids = PRODUCTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const categories = new Set(PRODUCT_CATEGORIES.map((c) => c.id));
    for (const product of PRODUCTS) {
      expect(categories.has(product.category)).toBe(true);
      if (product.link) expect(linkKind(product.link.href)).not.toBeNull();
    }
  });
});
