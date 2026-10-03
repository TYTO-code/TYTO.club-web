import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import { calculateProjectIpt } from '../utils/companyTier';
import { parseProjectFinancialsSnapshot } from '../types/projectFinancials';

export interface ReinoIPREntry {
  countryCode: string;
  /** Soma do ARR (`financials.arr`) dos Projetos cujo líder técnico pertence ao país — território
   * derivado, mesmo princípio de `useCountryProjects.ts`. */
  arrAgregado: number;
  /** Soma do IPT v1 (`utils/companyTier.ts`, não ratificado) só dos Projetos com dado suficiente
   * pra calculá-lo — diferente do `arrAgregado`, não conta Projetos sem métrica alguma como zero
   * (evitaria penalizar reinos com Projetos recém-cadastrados sem financeiro ainda sincronizado). */
  iptAgregado: number;
  /** Quantos dos `projectCount` Projetos entraram no `iptAgregado` — quão completo esse número é. */
  projectsWithIpt: number;
  projectCount: number;
}

/**
 * IPR — Índice de Prosperidade Régia (`docs/ADMINISTRACAO_REINO.md` Art. 8º) — "soma do IPT e do
 * ARR de todos os projetos do reino". v1: o IPT usado é a proposta não ratificada de
 * `utils/companyTier.ts` (escrita porque `docs/CMT_DASHBOARD.md`, citado como fonte oficial em toda
 * a Carta, **nunca existiu neste repositório** — não é dado faltando, é a própria fórmula que
 * faltava). `iptAgregado` e `arrAgregado` continuam expostos separados, nunca somados num único
 * número — unidades diferentes (score 0-100 vs. Reais), a soma literal do §1º renderia um número
 * sem leitura útil.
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

        const byCountry = new Map<string, { arr: number; ipt: number; projectsWithIpt: number; count: number }>();
        projectsSnap.docs.forEach((d) => {
          const data = d.data() as { members?: Record<string, string> } & Record<string, unknown>;
          const leaderUid = Object.entries(data.members ?? {}).find(([, role]) => role === 'leader')?.[0];
          if (!leaderUid) return;
          const countryCode = countryByUid.get(leaderUid);
          if (!countryCode) return;

          const financials = parseProjectFinancialsSnapshot(data);
          const { ipt } = calculateProjectIpt(financials);

          const current = byCountry.get(countryCode) ?? { arr: 0, ipt: 0, projectsWithIpt: 0, count: 0 };
          current.arr += financials.financials?.arr ?? 0;
          if (ipt !== null) {
            current.ipt += ipt;
            current.projectsWithIpt += 1;
          }
          current.count += 1;
          byCountry.set(countryCode, current);
        });

        if (!cancelled) {
          setEntries(
            Array.from(byCountry.entries())
              .map(([countryCode, { arr, ipt, projectsWithIpt, count }]) => ({
                countryCode,
                arrAgregado: arr,
                iptAgregado: Math.round(ipt * 10) / 10,
                projectsWithIpt,
                projectCount: count,
              }))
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
