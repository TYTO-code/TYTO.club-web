import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { getPreviousSemesterBounds, semesterReportId, type SemesterBounds } from '../utils/semester';
import { calculatePolisIPP, type PolisIPPResult } from '../utils/polisIPP';
import type { PolisSemesterReport, PolisSemesterReportStats } from '../types/polisSemesterReport';
import type { PolisOperationalRole } from '../types/polis';

interface ComputeStatsInput {
  polisId: string;
  bounds: SemesterBounds;
  operationalRoles: PolisOperationalRole[];
  /** Data de criação da Polis (`Polis.createdAt`) — usada só pra decidir se o sub-índice de
   * pontualidade do IPP tem prazo vencido a avaliar nesta janela (ver `calculatePolisIPP`). */
  polisCreatedAt?: unknown;
}

export interface SemesterStatsResult {
  stats: PolisSemesterReportStats;
  /** IPP calculado só com os dados deste período específico (Art. 9º §5º) — diferente do ranking
   * público em `usePolisIPPRanking.ts`, que usa mediações acumuladas de todo o histórico da Polis. */
  ipp: PolisIPPResult;
}

/** Agrega os registros já obrigatórios do semestre (Art. 7º §2º) — nada aqui exige redação manual do Tribuno. */
export async function computeSemesterStats({ polisId, bounds, operationalRoles, polisCreatedAt }: ComputeStatsInput): Promise<SemesterStatsResult> {
  const startTs = Timestamp.fromDate(bounds.start);
  const endTs = Timestamp.fromDate(bounds.end);

  const inPeriod = (polisId_: string) => [
    where('polisId', '==', polisId_),
    where('createdAt', '>=', startTs),
    where('createdAt', '<', endTs),
  ] as const;

  const previousSemester = getPreviousSemesterBounds(bounds.start);

  const [budgetSnap, missionsSnap, mediationsSnap, councilRequestsSnap, previousReport] = await Promise.all([
    getDocs(query(collection(db, 'polis_budget_requests'), ...inPeriod(polisId))),
    getDocs(query(collection(db, 'polis_missions'), ...inPeriod(polisId))),
    getDocs(query(collection(db, 'polis_mediations'), ...inPeriod(polisId))),
    getDocs(query(collection(db, 'polis_council_requests'), ...inPeriod(polisId))),
    getSemesterReport(polisId, previousSemester.year, previousSemester.half),
  ]);

  const budgetRequests = budgetSnap.docs.map((d) => d.data());
  const missions = missionsSnap.docs.map((d) => d.data());
  const mediations = mediationsSnap.docs.map((d) => d.data());
  const councilRequests = councilRequestsSnap.docs.map((d) => d.data());

  const operationalRolesNominatedCount = operationalRoles.filter((role) => {
    const nominatedAtMs = new Date(role.nominatedAt).getTime();
    return Number.isFinite(nominatedAtMs) && nominatedAtMs >= bounds.start.getTime() && nominatedAtMs < bounds.end.getTime();
  }).length;

  const stats: PolisSemesterReportStats = {
    budgetUsedDracmas: missions.reduce((sum, m) => sum + ((m.rewardDracmas as number | undefined) ?? 0), 0),
    budgetRequestsCount: budgetRequests.length,
    budgetRequestsApprovedCount: budgetRequests.filter((r) => r.status === 'approved').length,
    missionsCount: missions.length,
    missionsEngagementCount: missions.filter((m) => m.isEngagementActivity === true).length,
    missionsRewardDracmasTotal: missions.reduce((sum, m) => sum + ((m.rewardDracmas as number | undefined) ?? 0), 0),
    mediationsCount: mediations.length,
    mediationsContestedCount: mediations.filter((m) => m.contested === true).length,
    mediationsOverturnedCount: mediations.filter((m) => m.contestDecision === 'overturned').length,
    councilRequestsCount: councilRequests.length,
    councilRequestsApprovedCount: councilRequests.filter((r) => r.status === 'approved').length,
    councilRequestsDeniedCount: councilRequests.filter((r) => r.status === 'denied').length,
    councilRequestsPendingCount: councilRequests.filter((r) => r.status === 'pending_approval').length,
    operationalRolesNominatedCount,
  };

  const createdAtMs = (polisCreatedAt as Timestamp | undefined)?.toMillis?.() ?? null;
  const hasPastSemester = createdAtMs !== null && createdAtMs < previousSemester.start.getTime();
  const ipp = calculatePolisIPP({
    mediations: mediations.map((m) => ({ contestDecision: m.contestDecision as 'upheld' | 'overturned' | undefined })),
    hasPastSemester,
    lastSemesterReportSubmitted: !!previousReport,
    // Prosperidade Empresarial (Art. 9º §4º) é um snapshot de estado atual (Tiers dos Projetos ÷
    // membros ativos agora), não uma métrica "do período" como as demais — fora do escopo deste
    // relatório por ora; fica `available: false` aqui mesmo já calculada na ranking pública
    // (`usePolisIPPRanking.ts`).
    projectTiers: [],
    activeMemberCount: 0,
  });

  return { stats, ipp };
}

interface SubmitReportInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  bounds: SemesterBounds;
  tribunoUid: string;
  tribunoName: string;
  contextSummary: string;
  operationalRoles: PolisOperationalRole[];
  polisCreatedAt?: unknown;
}

/**
 * Envia a prestação de contas do semestre corrente (Art. 7º §1º/§4º) — um único
 * envio por Polis por semestre: usa um id determinístico e nunca sobrescreve
 * (`allow update: if false` nas regras), então reenviar o mesmo período falha.
 */
export async function submitSemesterReport(input: SubmitReportInput): Promise<string> {
  const id = semesterReportId(input.polisId, input.bounds.year, input.bounds.half);
  const { stats, ipp } = await computeSemesterStats({
    polisId: input.polisId,
    bounds: input.bounds,
    operationalRoles: input.operationalRoles,
    polisCreatedAt: input.polisCreatedAt,
  });

  const report: Omit<PolisSemesterReport, 'id'> = {
    polisId: input.polisId,
    polisName: input.polisName,
    countryCode: input.countryCode,
    year: input.bounds.year,
    half: input.bounds.half,
    label: input.bounds.label,
    tribunoUid: input.tribunoUid,
    tribunoName: input.tribunoName,
    ...(input.contextSummary.trim() ? { contextSummary: input.contextSummary.trim() } : {}),
    stats,
    ipp,
  };

  await setDoc(doc(db, 'polis_semester_reports', id), { ...report, submittedAt: serverTimestamp() });
  return id;
}

export async function getSemesterReport(polisId: string, year: number, half: 1 | 2): Promise<PolisSemesterReport | null> {
  const snap = await getDoc(doc(db, 'polis_semester_reports', semesterReportId(polisId, year, half)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<PolisSemesterReport, 'id'>) };
}

export async function listSemesterReports(polisId: string): Promise<PolisSemesterReport[]> {
  const snap = await getDocs(query(collection(db, 'polis_semester_reports'), where('polisId', '==', polisId)));
  const reports = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PolisSemesterReport, 'id'>) }));
  return reports.sort((a, b) => (b.year - a.year) || (b.half - a.half));
}
