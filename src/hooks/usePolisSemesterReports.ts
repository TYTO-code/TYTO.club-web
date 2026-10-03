import { useCallback, useEffect, useState } from 'react';
import { listSemesterReports } from '../services/polisSemesterReportService';
import type { PolisSemesterReport } from '../types/polisSemesterReport';

/** Relatórios semestrais já enviados de uma Polis (Art. 7º) — públicos, um-tiro por período. */
export function usePolisSemesterReports(polisId?: string | null) {
  const [reports, setReports] = useState<PolisSemesterReport[]>([]);
  const [loading, setLoading] = useState<boolean>(!!polisId);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!polisId) {
      setReports([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    listSemesterReports(polisId)
      .then((result) => setReports(result))
      .catch((error) => {
        console.error('Erro ao carregar prestações de contas:', error);
        setReports([]);
      })
      .finally(() => setLoading(false));
  }, [polisId, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((token) => token + 1), []);

  return { reports, loading, refresh };
}
