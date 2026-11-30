import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useCountryMemberCounts } from './useCountryMemberCounts';
import { isColoniaStatus } from '../utils/coloniaStatus';
import { useCountryOptions } from './useCountryOptions';
import type { Reino } from '../types/reino';

export interface ReinoStatus {
  countryCode: string;
  activeMemberCount: number;
  isColonia: boolean;
  metropoleCountryCode: string | null;
  needsMetropoleAssignment: boolean;
}

export interface ReinoStatuses {
  statuses: Record<string, ReinoStatus>;
  loading: boolean;
}

/**
 * Junta a contagem de membros ativos já existente (`useCountryMemberCounts`) com a
 * designação de Metrópole (`reinos/{countryCode}`, live) pra produzir o status
 * Colônia/pleno de cada um dos 7 países reais — nunca armazenado, sempre recalculado
 * (`docs/COLONIAS_E_METROPOLES.md` Art. 1º §3º).
 */
export function useReinoStatus(): ReinoStatuses {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { counts, loading: loadingCounts } = useCountryMemberCounts();
  const [reinos, setReinos] = useState<Record<string, Reino>>({});
  const [loadingReinos, setLoadingReinos] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'reinos'),
      (snapshot) => {
        const next: Record<string, Reino> = {};
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          next[docSnap.id] = {
            countryCode: docSnap.id,
            metropoleCountryCode: (data.metropoleCountryCode as string | undefined) ?? null,
            metropoleAssignedAt: data.metropoleAssignedAt,
            metropoleAssignedByUid: data.metropoleAssignedByUid,
          };
        });
        setReinos(next);
        setLoadingReinos(false);
      },
      (error) => {
        console.error('Erro ao carregar designações de Metrópole:', error);
        setLoadingReinos(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const statuses: Record<string, ReinoStatus> = {};
  COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').forEach((option) => {
    const activeMemberCount = counts[option.code] ?? 0;
    const isColonia = isColoniaStatus(activeMemberCount);
    const metropoleCountryCode = reinos[option.code]?.metropoleCountryCode ?? null;
    statuses[option.code] = {
      countryCode: option.code,
      activeMemberCount,
      isColonia,
      metropoleCountryCode,
      needsMetropoleAssignment: isColonia && metropoleCountryCode === null,
    };
  });

  return { statuses, loading: loadingCounts || loadingReinos };
}
