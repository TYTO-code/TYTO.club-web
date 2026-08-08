import { useEffect, useState } from 'react';
import { getMonetarySnapshots, type MonetarySnapshot } from '../services/economyService';

export interface EconomicHistoryResult {
  history: MonetarySnapshot[];
  loading: boolean;
  /** false quando o endpoint pendente do Backend ainda não existe — a UI deve
   * mostrar um estado vazio explícito, nunca inventar tendência. */
  hasBackendSupport: boolean;
}

/** Ver docs/CMT_DASHBOARD.md "Pendência de Backend" — degrada graciosamente até o endpoint existir. */
export function useEconomicHistory(days = 90): EconomicHistoryResult {
  const [history, setHistory] = useState<MonetarySnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasBackendSupport, setHasBackendSupport] = useState(true);

  useEffect(() => {
    let cancelled = false;

    getMonetarySnapshots(days)
      .then((data) => {
        if (!cancelled) {
          setHistory(data);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error('Endpoint de histórico econômico indisponível (esperado até o Backend implementar):', error);
        if (!cancelled) {
          setHistory([]);
          setHasBackendSupport(false);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [days]);

  return { history, loading, hasBackendSupport };
}
