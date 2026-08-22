import type { PolisIPPResult } from '../utils/polisIPP';

/**
 * Prestação de contas semestral do Tribuno (`docs/ADMINISTRACAO_POLIS.md` Art.
 * 7º) — composta automaticamente a partir dos registros já obrigatórios do
 * semestre (§2º); o Tribuno só complementa com um resumo de contexto opcional
 * (§3º). Guarda só agregados, nunca os registros de mediação com identificação
 * das partes — por construção já satisfaz a anonimização exigida pela versão
 * pública (§6º), sem precisar de uma segunda view.
 */
export interface PolisSemesterReportStats {
  budgetUsedDracmas: number;
  budgetRequestsCount: number;
  budgetRequestsApprovedCount: number;
  missionsCount: number;
  missionsEngagementCount: number;
  missionsRewardDracmasTotal: number;
  mediationsCount: number;
  mediationsContestedCount: number;
  mediationsOverturnedCount: number;
  councilRequestsCount: number;
  councilRequestsApprovedCount: number;
  councilRequestsDeniedCount: number;
  councilRequestsPendingCount: number;
  operationalRolesNominatedCount: number;
}

export interface PolisSemesterReport {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  year: number;
  half: 1 | 2;
  label: string;
  tribunoUid: string;
  tribunoName: string;
  contextSummary?: string;
  stats: PolisSemesterReportStats;
  /** Placar de IPP calculado com os dados só deste período (Art. 9º §5º) — instantâneo no momento
   * do envio, não recalculado depois. Ausente em relatórios enviados antes deste campo existir. */
  ipp?: PolisIPPResult;
  submittedAt?: unknown;
}
