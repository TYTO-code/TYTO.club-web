import { useMemo, useState } from 'react';

/**
 * Paginação 100% client-side — tanto o extrato (`getTransactions()`, backend
 * externo fora deste repo) quanto o histórico de transferências não expõem
 * parâmetros de página/limite hoje, então a única via viável é paginar sobre
 * a lista já carregada, não fazer uma nova busca por página.
 */
export function usePagination<T>(items: T[], pageSize: number) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const pageItems = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );

  return {
    page: safePage,
    totalPages,
    pageItems,
    goToPage: (target: number) => setPage(Math.min(Math.max(1, target), totalPages)),
    goNext: () => setPage((current) => Math.min(current + 1, totalPages)),
    goPrev: () => setPage((current) => Math.max(current - 1, 1)),
    resetPage: () => setPage(1),
  };
}
