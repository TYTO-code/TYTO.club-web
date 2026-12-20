/*
 * Regras puras da aba Gestão da página de projetos: status do projeto (vindo do PR #139) e o
 * formulário das métricas de negócio que alimentam o IPT (`calculateProjectIpt`).
 */

/** Status que o líder (ou admin) pode dar ao projeto; os mesmos rótulos que o site já grava em `project_stats.status`. */
export const PROJECT_STATUS_OPTIONS = ['Active', 'Development', 'Research', 'On Hold'] as const;

export type ProjectStatusOption = (typeof PROJECT_STATUS_OPTIONS)[number];

export function isProjectStatusOption(value: unknown): value is ProjectStatusOption {
  return typeof value === 'string' && (PROJECT_STATUS_OPTIONS as readonly string[]).includes(value);
}

/** Só líder ou admin mexe no status (mesma regra do `firestore.rules` para `project_stats`). */
export function canEditProjectStatus(isProjectLeader: boolean, isAdmin: boolean): boolean {
  return isProjectLeader || isAdmin;
}

export const METRIC_KEYS = ['mrr', 'arr', 'growth', 'retentionRate', 'roi', 'cac', 'ltv', 'burnRate', 'runwayMonths'] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];
export type MetricsForm = Record<MetricKey, string>;

type Bag = Record<string, unknown>;

function bag(value: unknown): Bag {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {};
}

function text(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

/** Valores atuais do projeto no formulário (campo sem dado fica vazio, não "0"). */
export function metricsFormFrom(project: Bag): MetricsForm {
  const f = bag(project.financials);
  const p = bag(project.productMetrics);
  return {
    mrr: text(f.mrr),
    arr: text(f.arr),
    growth: text(f.growth),
    retentionRate: text(p.retentionRate),
    roi: text(project.roi),
    cac: text(project.cac),
    ltv: text(project.ltv),
    burnRate: text(f.burnRate),
    runwayMonths: text(f.runwayMonths),
  };
}

/** "1.500,5" ou "1500.5" → número; vazio ou inválido → `undefined` (o campo não é gravado). */
export function parseMetric(value: string): number | undefined {
  const raw = value.trim();
  if (!raw) return undefined;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Campos a gravar em `project_stats` (merge). Só entra o que foi preenchido: deixar em branco não zera
 * uma métrica (zero inventado puxaria o IPT para baixo).
 */
export function metricsPatch(form: MetricsForm, project: Bag): Bag {
  const financials: Bag = { ...bag(project.financials) };
  const productMetrics: Bag = { ...bag(project.productMetrics) };
  const patch: Bag = {};
  const set = (target: Bag, key: string, value: string) => {
    const n = parseMetric(value);
    if (n !== undefined) target[key] = n;
  };
  set(financials, 'mrr', form.mrr);
  set(financials, 'arr', form.arr);
  set(financials, 'growth', form.growth);
  set(financials, 'burnRate', form.burnRate);
  set(financials, 'runwayMonths', form.runwayMonths);
  set(productMetrics, 'retentionRate', form.retentionRate);
  set(patch, 'roi', form.roi);
  set(patch, 'cac', form.cac);
  set(patch, 'ltv', form.ltv);
  return { ...patch, financials, productMetrics };
}
