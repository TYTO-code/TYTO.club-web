import type { Product, ProductCategory, ProductStatus } from '../data/products';

export const STATUS_LABEL: Record<ProductStatus, string> = {
  disponivel: 'Disponível',
  beta: 'Em beta',
  desenvolvimento: 'Em desenvolvimento',
};

export type StatusFilter = ProductStatus | 'todos';

/** Agrupa na ordem das categorias; categoria sem produto (depois do filtro) some. */
export function groupProducts(
  products: Product[],
  categories: { id: ProductCategory }[],
  status: StatusFilter = 'todos',
): { category: ProductCategory; products: Product[] }[] {
  const visible = status === 'todos' ? products : products.filter((product) => product.status === status);
  return categories
    .map(({ id }) => ({ category: id, products: visible.filter((product) => product.category === id) }))
    .filter((group) => group.products.length > 0);
}

export function countByStatus(products: Product[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = { todos: products.length, disponivel: 0, beta: 0, desenvolvimento: 0 };
  for (const product of products) counts[product.status] += 1;
  return counts;
}

/** Rota interna (`/x`) usa o roteador; `https://` abre fora; qualquer outra coisa não vira link. */
export function linkKind(href: string): 'internal' | 'external' | null {
  if (/^\/(?!\/)/.test(href)) return 'internal';
  if (/^https:\/\//i.test(href)) return 'external';
  return null;
}
