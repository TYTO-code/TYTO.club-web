import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export interface ReinoIPREntry {
  countryCode: string;
  /** Soma do ARR (`financials.arr`) dos Projetos cujo líder técnico pertence ao país — território
   * derivado, mesmo princípio de `useCountryProjects.ts`. */
  arrAgregado: number;
  projectCount: number;
}

/**
 * IPR — Índice de Prosperidade Régia (`docs/ADMINISTRACAO_REINO.md` Art. 8º) — "soma do IPT e do
 * ARR de todos os projetos do reino". v1: só o componente de ARR. O IPT depende de
 * `docs/CMT_DASHBOARD.md`, que **não existe neste repositório** — não é dado faltando, é a própria
 * fórmula que nunca foi escrita — então fica de fora em vez de estimado.
 */
export function useReinoIPR() {
  const [entries, setEntries] = useState<ReinoIPREntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [projectsSnap, usersSnap] = await Promise.all([getDocs(collection(db, 'project_stats')), getDocs(collection(db, 'users'))]);

        const countryByUid = new Map<string, string | undefined>();
        usersSnap.docs.forEach((d) => countryByUid.set(d.id, d.data().countryCode as string | undefined));

        const byCountry = new Map<string, { arr: number; count: number }>();
        projectsSnap.docs.forEach((d) => {
          const data = d.data() as { members?: Record<string, string>; financials?: { arr?: number } };
          const leaderUid = Object.entries(data.members ?? {}).find(([, role]) => role === 'leader')?.[0];
          if (!leaderUid) return;
          const countryCode = countryByUid.get(leaderUid);
          if (!countryCode) return;

          const current = byCountry.get(countryCode) ?? { arr: 0, count: 0 };
          current.arr += data.financials?.arr ?? 0;
          current.count += 1;
          byCountry.set(countryCode, current);
        });

        if (!cancelled) {
          setEntries(
            Array.from(byCountry.entries())
              .map(([countryCode, { arr, count }]) => ({ countryCode, arrAgregado: arr, projectCount: count }))
              .sort((a, b) => b.arrAgregado - a.arrAgregado)
          );
          setLoading(false);
        }
      } catch (error) {
        console.error('Erro ao calcular IPR por reino:', error);
        if (!cancelled) {
          setEntries([]);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { entries, loading };
}
