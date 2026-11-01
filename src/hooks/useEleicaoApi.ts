import { useCallback, useEffect, useRef, useState } from 'react';
import { getElection, listElections } from '../services/eleicaoApiService';
import { EleicoesApiError } from '../services/eleicoesApi';
import type { ElectionResponse, ListElectionsFilters } from '../types/eleicaoApi';

// Cada consulta acorda o eleicoes-service (e cobra CPU dele); prazos de eleição são de dias,
// então 1 min basta. Com a aba em segundo plano não consulta: volta a consultar ao reabrir.
const POLL_INTERVAL_MS = 60000;

/** Chama `tick` a cada `POLL_INTERVAL_MS` só com a aba visível, e de imediato ao voltar para ela. */
function pollWhileVisible(tick: () => void): () => void {
  const interval = setInterval(() => {
    if (document.visibilityState === 'visible') tick();
  }, POLL_INTERVAL_MS);
  const onVisibility = () => {
    if (document.visibilityState === 'visible') tick();
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof EleicoesApiError) return error.message;
  return error instanceof Error ? error.message : 'Erro inesperado ao falar com a API de eleições.';
}

/**
 * O contrato só documenta o efeito colateral de auto-resolução por prazo vencido em
 * `GET /eleicoes/{id}`, não na listagem — então, pra cada eleição não resolvida cujo prazo já
 * passou, refazemos o GET individual (que pode virar RESOLVIDA/2º turno) e usamos essa versão
 * atualizada em vez da que veio da listagem.
 */
async function reconcileOverdue(elections: ElectionResponse[]): Promise<ElectionResponse[]> {
  const now = Date.now();
  return Promise.all(
    elections.map(async (election) => {
      const isOverdue =
        election.status !== 'RESOLVIDA' && new Date(election.currentRoundDeadline).getTime() <= now;
      if (!isOverdue) return election;
      try {
        return await getElection(election.id);
      } catch {
        return election;
      }
    })
  );
}

/**
 * Lista de eleições (Tribuno + Conselho) de um reino via eleicoes-service, com polling — cada
 * GET pode resolver eleições vencidas como efeito colateral no backend, então repetir esta
 * chamada periodicamente já é suficiente pra UI refletir isso sem socket/webhook.
 */
export function useEleicoesApiList(filters: ListElectionsFilters) {
  const [elections, setElections] = useState<ElectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const filtersKey = JSON.stringify(filters);

  const refetch = useCallback(async () => {
    try {
      const result = await listElections(filters);
      setElections(await reconcileOverdue(result));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  useEffect(() => {
    if (!filters.reinoId) {
      setElections([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    void refetch();

    return pollWhileVisible(() => void refetch());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.reinoId, filtersKey]);

  return { elections, loading, error, refetch };
}

/** Uma única eleição, com polling — para de repetir assim que ela chega em RESOLVIDA. */
export function useEleicaoApi(id?: string) {
  const [election, setElection] = useState<ElectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<string | null>(null);

  const refetch = useCallback(async () => {
    if (!id) return;
    try {
      const result = await getElection(id);
      setElection(result);
      statusRef.current = result.status;
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) {
      setElection(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    void refetch();

    return pollWhileVisible(() => {
      if (statusRef.current !== 'RESOLVIDA') void refetch();
    });
  }, [id, refetch]);

  return { election, loading, error, refetch };
}
