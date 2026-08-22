import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { potAccountId } from '../types/ledger';
import { semesterReportId, type SemesterBounds } from '../utils/semester';
import type { ReinoSemesterReport, ReinoSemesterReportStats } from '../types/reinoSemesterReport';

interface ComputeStatsInput {
  countryCode: string;
  bounds: SemesterBounds;
}

/** Agrega os registros já obrigatórios do semestre (Art. 9º §1º) — sem redação manual do Conselho. */
export async function computeReinoSemesterStats({ countryCode, bounds }: ComputeStatsInput): Promise<ReinoSemesterReportStats> {
  const startTs = Timestamp.fromDate(bounds.start);
  const endTs = Timestamp.fromDate(bounds.end);

  const [tribunoMandatesSnap, resolvedDisputesSnap, ledgerSnap, mintDecidedSnap, resolvedEconomicDisputesSnap, dominatiumCasesSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, 'mandates'),
        where('role', '==', 'tribuno'),
        where('countryCode', '==', countryCode),
        where('startedAt', '>=', startTs),
        where('startedAt', '<', endTs)
      )
    ),
    getDocs(query(collection(db, 'disputes'), where('resolvedAt', '>=', startTs), where('resolvedAt', '<', endTs))),
    getDocs(
      query(
        collection(db, 'ledger'),
        where('origin', '==', potAccountId(countryCode)),
        where('timestamp', '>=', startTs),
        where('timestamp', '<', endTs)
      )
    ),
    getDocs(
      query(
        collection(db, 'national_mint_requests'),
        where('countryCode', '==', countryCode),
        where('decidedAt', '>=', startTs),
        where('decidedAt', '<', endTs)
      )
    ),
    getDocs(query(collection(db, 'economic_disputes'), where('resolvedAt', '>=', startTs), where('resolvedAt', '<', endTs))),
    getDocs(query(collection(db, 'dominatium_cases'), where('resolvedAt', '>=', startTs), where('resolvedAt', '<', endTs))),
  ]);

  const disputesForCountry = resolvedDisputesSnap.docs
    .map((d) => d.data())
    .filter((data) => Array.isArray(data.targetCountries) && data.targetCountries.includes(countryCode));

  const rexEconomicDisputesCount = resolvedEconomicDisputesSnap.docs
    .map((d) => d.data())
    .filter((data) => data.raisedByCountryCode === countryCode || data.targetCountryCode === countryCode).length;

  const rexDominatiumCasesCount = dominatiumCasesSnap.docs.filter((d) => d.data().proposedByCountryCode === countryCode).length;

  return {
    tribunosNomeadosCount: tribunoMandatesSnap.size,
    disputasJulgadasCount: disputesForCountry.length,
    disputasRevertidasCount: disputesForCountry.filter((d) => d.status === 'resolved_uphold').length,
    poteRegiaoUsadoDracmas: ledgerSnap.docs.reduce((sum, d) => sum + ((d.data().amount as number | undefined) ?? 0), 0),
    mintAprovadoCount: mintDecidedSnap.docs.filter((d) => d.data().status === 'approved').length,
    rexDecisionsCount: mintDecidedSnap.size + rexEconomicDisputesCount + rexDominatiumCasesCount,
  };
}

interface SubmitReportInput {
  countryCode: string;
  bounds: SemesterBounds;
  submittedByUid: string;
  submittedByName: string;
  contextSummary: string;
}

/** Um envio por país por semestre — mesma trava de `polisSemesterReportService.ts` (id determinístico + `update: false`). */
export async function submitReinoSemesterReport(input: SubmitReportInput): Promise<string> {
  const id = semesterReportId(input.countryCode, input.bounds.year, input.bounds.half);
  const stats = await computeReinoSemesterStats({ countryCode: input.countryCode, bounds: input.bounds });

  const report: Omit<ReinoSemesterReport, 'id'> = {
    countryCode: input.countryCode,
    year: input.bounds.year,
    half: input.bounds.half,
    label: input.bounds.label,
    submittedByUid: input.submittedByUid,
    submittedByName: input.submittedByName,
    ...(input.contextSummary.trim() ? { contextSummary: input.contextSummary.trim() } : {}),
    stats,
  };

  await setDoc(doc(db, 'reino_semester_reports', id), { ...report, submittedAt: serverTimestamp() });
  return id;
}

export async function getReinoSemesterReport(countryCode: string, year: number, half: 1 | 2): Promise<ReinoSemesterReport | null> {
  const snap = await getDoc(doc(db, 'reino_semester_reports', semesterReportId(countryCode, year, half)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<ReinoSemesterReport, 'id'>) };
}

export async function listReinoSemesterReports(countryCode: string): Promise<ReinoSemesterReport[]> {
  const snap = await getDocs(query(collection(db, 'reino_semester_reports'), where('countryCode', '==', countryCode)));
  const reports = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReinoSemesterReport, 'id'>) }));
  return reports.sort((a, b) => b.year - a.year || b.half - a.half);
}
