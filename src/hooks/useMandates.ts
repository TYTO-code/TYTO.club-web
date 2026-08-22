import { useEffect, useState } from 'react';
import { listMandates } from '../services/mandateService';
import type { Mandate } from '../types/mandate';

/** Histórico de mandatos (Conselheiro/Rex) de um membro — público (Art. 4º de ambos os regulamentos). */
export function useMandates(uid?: string | null) {
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [loading, setLoading] = useState<boolean>(!!uid);

  useEffect(() => {
    if (!uid) {
      setMandates([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    listMandates(uid)
      .then((result) => setMandates(result.sort((a, b) => (a.endedAt ? 1 : 0) - (b.endedAt ? 1 : 0))))
      .catch((error) => {
        console.error('Erro ao carregar histórico de mandatos:', error);
        setMandates([]);
      })
      .finally(() => setLoading(false));
  }, [uid]);

  return { mandates, loading };
}
