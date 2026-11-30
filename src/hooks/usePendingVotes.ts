import { useCallback, useEffect, useState } from 'react';
import { fetchPendingVotes } from '../services/pendingVotesService';
import type { PendingVotes } from '../types/pendingVotes';

/*
 * Pendências de voto do Conselheiro/Rex, compartilhadas entre o menu (contador) e a seção
 * "Pendências" dos painéis: uma só requisição em voo e um resultado guardado por alguns segundos,
 * para o menu e o painel montados juntos não chamarem a API duas vezes. Atualiza a cada minuto e
 * quando a aba volta ao foco (o voto é dado em outra seção e a lista precisa encolher).
 */

const FRESH_MS = 15_000;
const REFRESH_MS = 60_000;

let cached: { data: PendingVotes; at: number } | null = null;
let inFlight: Promise<PendingVotes> | null = null;
const listeners = new Set<(data: PendingVotes) => void>();

function load(force = false): Promise<PendingVotes> {
  if (!force && cached && Date.now() - cached.at < FRESH_MS) return Promise.resolve(cached.data);
  if (inFlight) return inFlight;
  inFlight = fetchPendingVotes()
    .then((data) => {
      cached = { data, at: Date.now() };
      listeners.forEach((listener) => listener(data));
      return data;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function usePendingVotes(enabled: boolean) {
  const [data, setData] = useState<PendingVotes | null>(() => cached?.data ?? null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Só atualiza estado nos retornos assíncronos (nada síncrono dentro do efeito).
  const sync = useCallback((force: boolean) => {
    return load(force)
      .then((fresh) => {
        // Cache ainda fresco não avisa os ouvintes; quem acabou de ligar recebe o valor aqui.
        setData(fresh);
        setError(null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Não foi possível carregar as pendências.'));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    listeners.add(setData);
    void sync(false);
    const timer = window.setInterval(() => void sync(true), REFRESH_MS);
    const onFocus = () => void sync(false);
    window.addEventListener('focus', onFocus);
    return () => {
      listeners.delete(setData);
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, sync]);

  /** Botão "Atualizar": força uma nova leitura. */
  const refresh = useCallback(() => {
    if (!enabled) return;
    setRefreshing(true);
    void sync(true).finally(() => setRefreshing(false));
  }, [enabled, sync]);

  // Sem papel (ex.: perdeu a cadeira), nada aparece, mesmo com um resultado antigo guardado.
  if (!enabled) return { data: null, loading: false, error: null, refresh };
  return { data, loading: refreshing || (data === null && error === null), error, refresh };
}
