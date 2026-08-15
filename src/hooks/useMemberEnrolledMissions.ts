import { useEffect, useState } from 'react';
import { getMemberEnrolledOpenMissions } from '../services/duxMentoriaService';
import type { Mission } from '../types/mission';

export function useMemberEnrolledMissions(memberUid?: string | null) {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!memberUid) {
      setMissions([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    getMemberEnrolledOpenMissions(memberUid)
      .then((result) => {
        if (!cancelled) setMissions(result);
      })
      .catch((error) => {
        console.error('Erro ao carregar missões do membro:', error);
        if (!cancelled) setMissions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [memberUid]);

  return { missions, loading };
}
