import { useEffect, useState } from 'react';
import { collection, getDocs, query, Timestamp, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { usePolisList } from './usePolisList';
import { calculatePolisIPP, type PolisIPPResult } from '../utils/polisIPP';
import { calculateProjectIpt, tierFromIpt } from '../utils/companyTier';
import { parseProjectFinancialsSnapshot } from '../types/projectFinancials';
import { getPreviousSemesterBounds } from '../utils/semester';
import { getSemesterReport } from '../services/polisSemesterReportService';
import type { Polis } from '../types/polis';

/** Tier "piso" atribuído a um Projeto sem métricas financeiras suficientes pra calcular IPT — ver `calculateProsperidadeEmpresarialScore` em `utils/polisIPP.ts`. */
const FLOOR_TIER = 1;

export interface PolisIPPRankingEntry extends Polis {
  ipp: PolisIPPResult;
}

/** Ranking das Polis pelo IPP parcial (`docs/ADMINISTRACAO_POLIS.md` Art. 9º §5º — página pública, tempo real). */
export function usePolisIPPRanking() {
  const { polisList, loading: loadingPolis } = usePolisList();
  const [rankings, setRankings] = useState<PolisIPPRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const polisIds = polisList.map((polis) => polis.id).join(',');

  useEffect(() => {
    if (loadingPolis) return;

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const previousSemester = getPreviousSemesterBounds();

        const [usersSnap, projectsSnap] = await Promise.all([getDocs(collection(db, 'users')), getDocs(collection(db, 'project_stats'))]);

        const polisByUid = new Map<string, string | undefined>();
        const activeMemberCountByPolis = new Map<string, number>();
        usersSnap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          const polisId = data.polisId as string | undefined;
          polisByUid.set(docSnap.id, polisId);
          if (polisId && data.accountType !== 'merchant' && data.suspended !== true) {
            activeMemberCountByPolis.set(polisId, (activeMemberCountByPolis.get(polisId) ?? 0) + 1);
          }
        });

        const tiersByPolis = new Map<string, number[]>();
        projectsSnap.docs.forEach((docSnap) => {
          const data = docSnap.data() as { members?: Record<string, string> } & Record<string, unknown>;
          const leaderUid = Object.entries(data.members ?? {}).find(([, role]) => role === 'leader')?.[0];
          const polisId = leaderUid ? polisByUid.get(leaderUid) : undefined;
          if (!polisId) return;
          const { ipt } = calculateProjectIpt(parseProjectFinancialsSnapshot(data));
          const tier = tierFromIpt(ipt)?.tier ?? FLOOR_TIER;
          tiersByPolis.set(polisId, [...(tiersByPolis.get(polisId) ?? []), tier]);
        });

        const results = await Promise.all(
          polisList.map(async (polis) => {
            const [mediationsSnap, previousReport] = await Promise.all([
              getDocs(query(collection(db, 'polis_mediations'), where('polisId', '==', polis.id))),
              getSemesterReport(polis.id, previousSemester.year, previousSemester.half),
            ]);
            const mediations = mediationsSnap.docs.map((docSnap) => ({
              contestDecision: docSnap.data().contestDecision as 'upheld' | 'overturned' | undefined,
            }));

            const createdAtMs = (polis.createdAt as Timestamp | undefined)?.toMillis?.() ?? null;
            const hasPastSemester = createdAtMs !== null && createdAtMs < previousSemester.start.getTime();

            return {
              ...polis,
              ipp: calculatePolisIPP({
                mediations,
                hasPastSemester,
                lastSemesterReportSubmitted: !!previousReport,
                projectTiers: tiersByPolis.get(polis.id) ?? [],
                activeMemberCount: activeMemberCountByPolis.get(polis.id) ?? 0,
              }),
            };
          })
        );

        if (cancelled) return;
        results.sort((a, b) => (b.ipp.partialScore ?? -1) - (a.ipp.partialScore ?? -1));
        setRankings(results);
        setLoading(false);
      } catch (error) {
        console.error('Erro ao calcular o ranking de IPP das Polis:', error);
        if (!cancelled) {
          setRankings([]);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingPolis, polisIds]);

  return { rankings, loading };
}
