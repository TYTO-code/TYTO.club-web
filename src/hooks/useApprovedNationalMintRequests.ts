import { useEffect, useState } from 'react';
import { getApprovedNationalMintRequests } from '../services/nationalMintRequestService';
import type { NationalMintRequest } from '../types/nationalMintRequest';

/** Todas as solicitações de Mint Nacional já aprovadas — ritmo de emissão recente e total investido via Pote Nacional. */
export function useApprovedNationalMintRequests() {
  const [requests, setRequests] = useState<NationalMintRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getApprovedNationalMintRequests()
      .then((result) => {
        if (!cancelled) {
          setRequests(result);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar solicitações de mint aprovadas:', error);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { requests, loading };
}
