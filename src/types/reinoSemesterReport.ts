/**
 * Relatório de Atividade do Conselho (`docs/ADMINISTRACAO_REINO.md` Art. 9º) — composto
 * automaticamente a partir dos registros já obrigatórios do semestre. Espelha
 * `polisSemesterReport.ts` em escala de reino.
 */
export interface ReinoSemesterReportStats {
  tribunosNomeadosCount: number;
  disputasJulgadasCount: number;
  disputasRevertidasCount: number;
  poteRegiaoUsadoDracmas: number;
  mintAprovadoCount: number;
  /** Volume de decisões do Rex no período (mint + disputas econômicas + casos plenários), nunca o
   * conteúdo do voto — mesmo princípio de sigilo do Registro de Conselheiro (Art. II, "Prestação de contas"). */
  rexDecisionsCount: number;
}

export interface ReinoSemesterReport {
  id: string;
  countryCode: string;
  year: number;
  half: 1 | 2;
  label: string;
  submittedByUid: string;
  submittedByName: string;
  contextSummary?: string;
  stats: ReinoSemesterReportStats;
  submittedAt?: unknown;
}
