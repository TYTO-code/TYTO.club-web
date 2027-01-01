/*
 * Reparo do pool de missão antiga (admin). A API decide tudo (`/api/missions/:id/pool-repair`); aqui só a
 * leitura defensiva da simulação e o filtro da lista de missões abertas.
 */
export interface MissionPoolRepairReport {
  missionId: string;
  title: string;
  status: string;
  rewardDracmas: number;
  rewardXp: number;
  creatorUid: string | null;
  creatorBalance: number | null;
  ledgerIncoming: number;
  ledgerOutgoing: number;
  legacyPoolTransactions: number;
  funded: number;
  canRepair: boolean;
  problems: string[];
}

export interface MissionPoolRepairResult {
  missionId: string;
  creatorUid: string;
  amount: number;
  ledgerTransactionId: string;
}

const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

export function parseRepairReport(raw: unknown): MissionPoolRepairReport {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    missionId: str(r.missionId),
    title: str(r.title),
    status: str(r.status),
    rewardDracmas: num(r.rewardDracmas),
    rewardXp: num(r.rewardXp),
    creatorUid: typeof r.creatorUid === 'string' ? r.creatorUid : null,
    creatorBalance: typeof r.creatorBalance === 'number' ? r.creatorBalance : null,
    ledgerIncoming: num(r.ledgerIncoming),
    ledgerOutgoing: num(r.ledgerOutgoing),
    legacyPoolTransactions: num(r.legacyPoolTransactions),
    funded: num(r.funded),
    canRepair: r.canRepair === true,
    problems: Array.isArray(r.problems) ? r.problems.filter((p): p is string => typeof p === 'string') : [],
  };
}

export interface OpenMissionRow {
  id: string;
  title: string;
  rewardDracmas: number;
  rewardXp: number;
}

function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Filtra por título (sem acento/caixa); busca vazia mostra tudo. Ordena pelo título. */
export function filterMissions(rows: OpenMissionRow[], search: string): OpenMissionRow[] {
  const wanted = fold(search);
  return rows
    .filter((row) => !wanted || fold(row.title).includes(wanted))
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
}

/** Frases curtas da simulação, para a tela e para a confirmação. */
export function summarizeReport(report: MissionPoolRepairReport): string[] {
  const lines = [
    `Recompensa: ${report.rewardDracmas} Ð e ${report.rewardXp} XP.`,
    `Ledger da missão: ${report.ledgerIncoming} entrada(s), ${report.ledgerOutgoing} saída(s); ${report.legacyPoolTransactions} registro(s) antigo(s) de pool.`,
    report.funded > 0 ? `Lastro encontrado: ${report.funded} Ð.` : 'Sem lastro no Ledger.',
  ];
  if (report.creatorBalance !== null) lines.push(`Saldo do criador: ${report.creatorBalance} Ð.`);
  return lines;
}
