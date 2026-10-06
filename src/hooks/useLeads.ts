import { useCallback, useEffect, useMemo, useState } from 'react';
import { leadsService, LeadsApiError, type LeadQuery } from '../services/leadsService';
import type { LeadProject, LeadRow } from '../types/leads';

function messageOf(error: unknown): string {
  return error instanceof LeadsApiError ? error.message : 'Não foi possível carregar. Tente de novo.';
}

/** Projetos com acesso a leads. `loading` deriva de `data === null`: sem setState síncrono no efeito. */
export function useLeadProjects() {
  const [state, setState] = useState<{ data: LeadProject[] | null; error: string | null }>({
    data: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    leadsService
      .projects()
      .then((data) => !cancelled && setState({ data, error: null }))
      .catch((e) => !cancelled && setState({ data: [], error: messageOf(e) }));
    return () => {
      cancelled = true;
    };
  }, []);

  return { projects: state.data ?? [], loading: state.data === null, error: state.error };
}

interface ListState {
  key: string;
  items: LeadRow[];
  nextCursor: string | null;
  error: string | null;
  loadingMore: boolean;
}

/** Leads de um projeto com filtros e "carregar mais". Trocar projeto/filtro reinicia a lista. */
export function useLeadList(query: Omit<LeadQuery, 'cursor' | 'limite'>) {
  const key = useMemo(() => JSON.stringify(query), [query]);
  const [state, setState] = useState<ListState | null>(null);

  useEffect(() => {
    let cancelled = false;
    leadsService
      .list({ ...JSON.parse(key), limite: 50 })
      .then((page) => !cancelled && setState({ key, items: page.items, nextCursor: page.nextCursor, error: null, loadingMore: false }))
      .catch((e) => !cancelled && setState({ key, items: [], nextCursor: null, error: messageOf(e), loadingMore: false }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  const current = state?.key === key ? state : null;

  const loadMore = useCallback(async () => {
    if (!current?.nextCursor || current.loadingMore) return;
    setState({ ...current, loadingMore: true });
    try {
      const page = await leadsService.list({ ...JSON.parse(key), limite: 50, cursor: current.nextCursor });
      setState({ key, items: [...current.items, ...page.items], nextCursor: page.nextCursor, error: null, loadingMore: false });
    } catch (e) {
      setState({ ...current, error: messageOf(e), loadingMore: false });
    }
  }, [current, key]);

  return {
    items: current?.items ?? [],
    loading: current === null,
    loadingMore: current?.loadingMore ?? false,
    hasMore: Boolean(current?.nextCursor),
    error: current?.error ?? null,
    loadMore,
  };
}
