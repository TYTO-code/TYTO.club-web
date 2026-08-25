import { useCallback, useEffect, useState } from 'react';
import { getEleicao, getEleicoesForCountry, getPendingRatifications } from '../services/electionService';
import type { Eleicao } from '../types/eleicao';

const POLL_INTERVAL_MS = 20_000;

interface UseEleicoesResult {
  eleicoes: Eleicao[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Toda eleição (Tribuno, Conselho ou Rex) de um país, sem paginação — agora
 * via API externa (não mais `onSnapshot`), com polling leve pra manter a
 * lista e o badge da navbar (`useHasActionableEleicoes`) razoavelmente
 * atualizados sem depender de push do Firestore.
 */
export function useEleicoesForCountry(countryCode?: string): UseEleicoesResult {
  const [eleicoes, setEleicoes] = useState<Eleicao[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!countryCode) {
      setEleicoes([]);
      setLoading(false);
      return;
    }
    try {
      const data = await getEleicoesForCountry(countryCode);
      setEleicoes(data);
      setError(null);
    } catch (err) {
      console.error('Erro ao carregar eleições:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar eleições.');
    } finally {
      setLoading(false);
    }
  }, [countryCode]);

  useEffect(() => {
    setLoading(true);
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refresh]);

  return { eleicoes, loading, error, refresh };
}

interface UseEleicaoResult {
  eleicao: Eleicao | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useEleicao(eleicaoId?: string): UseEleicaoResult {
  const [eleicao, setEleicao] = useState<Eleicao | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!eleicaoId) {
      setEleicao(null);
      setLoading(false);
      return;
    }
    try {
      const data = await getEleicao(eleicaoId);
      setEleicao(data);
      setError(null);
    } catch (err) {
      console.error('Erro ao carregar eleição:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar eleição.');
    } finally {
      setLoading(false);
    }
  }, [eleicaoId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refresh]);

  return { eleicao, loading, error, refresh };
}

interface UsePendingRatificationsResult {
  pending: Eleicao[];
  loading: boolean;
  refresh: () => Promise<void>;
}

/** Eleições de vacância total aguardando ratificação do Dominatium, cross-país — uso admin (`VacanciaTotalPanel`). */
export function usePendingRatifications(): UsePendingRatificationsResult {
  const [pending, setPending] = useState<Eleicao[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getPendingRatifications();
      setPending(data);
    } catch (err) {
      console.error('Erro ao carregar ratificações pendentes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refresh]);

  return { pending, loading, refresh };
}
