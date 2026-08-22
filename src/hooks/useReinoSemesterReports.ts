import { useCallback, useEffect, useState } from 'react';
import { listReinoSemesterReports } from '../services/reinoSemesterReportService';
import type { ReinoSemesterReport } from '../types/reinoSemesterReport';

/** Relatórios de atividade do Conselho já enviados (Art. 9º) — públicos, um-tiro por semestre. */
export function useReinoSemesterReports(countryCode?: string | null) {
  const [reports, setReports] = useState<ReinoSemesterReport[]>([]);
  const [loading, setLoading] = useState<boolean>(!!countryCode);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!countryCode) {
      setReports([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    listReinoSemesterReports(countryCode)
      .then((result) => setReports(result))
      .catch((error) => {
        console.error('Erro ao carregar relatórios de atividade do Conselho:', error);
        setReports([]);
      })
      .finally(() => setLoading(false));
  }, [countryCode, refreshToken]);

  const refresh = useCallback(() => setRefreshToken((token) => token + 1), []);

  return { reports, loading, refresh };
}
