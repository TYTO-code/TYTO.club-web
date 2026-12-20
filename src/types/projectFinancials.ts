/** Recorte financeiro de um Projeto, lido direto do documento `project_stats/{id}` no Firestore —
 * mesmos campos definidos em `ProjectStatsWithId` (`src/services/projectService.ts`), mas essa
 * cópia local evita acoplar os hooks de território (`useCountryProjects.ts`/`usePolisProjects.ts`)
 * ao backend externo. Nem todo campo está necessariamente presente — depende do que já foi
 * escrito no Firestore pra este Projeto. */
/** Resumo de cliente que a TYTO.club-API espelha em `project_stats.clients` (clientes do projeto) — tipo local de
 * propósito pra não criar dependência de um tipo de página dentro de um módulo de tipos compartilhado. */
export interface ProjectClientSnapshot {
  name: string;
  description: string;
  size: string;
  segment: string;
  budget: number;
  status: string;
  createdAt?: unknown;
}

export interface ProjectFinancialsSnapshot {
  financials?: {
    mrr?: number;
    arr?: number;
    growth?: number;
    burnRate?: number;
    runwayMonths?: number;
  };
  productMetrics?: {
    dau?: number;
    mau?: number;
    retentionRate?: number;
    churnRate?: number;
  };
  cac?: number;
  ltv?: number;
  roi?: number;
  healthScore?: number;
  financialsHistory?: Record<string, unknown>[];
  productMetricsHistory?: Record<string, unknown>[];
  /** Resumo dos clientes do projeto (a API espelha `project_clients` aqui, sem contato) — sempre lido do Firestore
   * (`project_stats.clients`), nunca do backend externo, que não escreve este campo. */
  clients?: ProjectClientSnapshot[];
}

/** Extrai o recorte financeiro de um doc bruto do Firestore — sem exigir nenhum campo (tudo opcional). */
export function parseProjectFinancialsSnapshot(data: Record<string, unknown>): ProjectFinancialsSnapshot {
  return {
    financials: data.financials as ProjectFinancialsSnapshot['financials'],
    productMetrics: data.productMetrics as ProjectFinancialsSnapshot['productMetrics'],
    cac: data.cac as number | undefined,
    ltv: data.ltv as number | undefined,
    roi: data.roi as number | undefined,
    healthScore: data.healthScore as number | undefined,
    financialsHistory: data.financialsHistory as Record<string, unknown>[] | undefined,
    productMetricsHistory: data.productMetricsHistory as Record<string, unknown>[] | undefined,
    clients: data.clients as ProjectClientSnapshot[] | undefined,
  };
}
