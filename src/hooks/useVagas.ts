import { useCallback, useEffect, useState } from 'react';
import { listVagas } from '../services/vagaService';
import type { Vaga } from '../types/vaga';

interface UseVagasResult {
  vagas: Vaga[];
  loading: boolean;
  error: string | null;
  refreshVagas: () => Promise<void>;
}

export function useVagas(): UseVagasResult {
  const [vagas, setVagas] = useState<Vaga[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshVagas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await listVagas();
      setVagas(data);
    } catch (loadError) {
      console.error('Erro ao carregar vagas:', loadError);
      setVagas([]);
      setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar vagas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshVagas();
  }, [refreshVagas]);

  return { vagas, loading, error, refreshVagas };
}
