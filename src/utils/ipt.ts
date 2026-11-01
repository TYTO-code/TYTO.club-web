import type { ProjectStatsWithId } from '../services/projectService';
import { hasNumber } from './projectDashboardFormat';

export interface ProjectIPTBreakdown {
  arrScore: number;
  growthScore: number;
  retentionScore: number;
  roiScore: number;
  cacLtvScore: number;
  efficiencyScore: number;
}

export interface ProjectIPTResult {
  projectId: string;
  ipt: number;
  breakdown: ProjectIPTBreakdown;
}

// Média ponderada normalizada: cada métrica é normalizada (0-100) em relação
// ao maior valor entre todos os projetos, depois combinada com estes pesos.
const WEIGHTS = {
  arr: 0.25,
  growth: 0.2,
  retention: 0.2,
  roi: 0.15,
  cacLtv: 0.1,
  efficiency: 0.1,
};

function maxOf(projects: ProjectStatsWithId[], getValue: (project: ProjectStatsWithId) => number): number {
  return Math.max(0, ...projects.map((project) => getValue(project) || 0));
}

// Métricas onde "maior é melhor" (ARR, growth, retenção, ROI, LTV, runway).
function normalize(value: number, max: number): number {
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(max) || max <= 0) return 0;
  return Math.min(100, (value / max) * 100);
}

// Métricas onde "menor é melhor" (CAC, burn rate) — invertida em torno do maior valor. `value`
// não registrado (nunca `?? 0`, que confundiria "nunca gravado" com "gravado como zero") não pode
// pontuar como o melhor caso possível — sem dado, pontua 0, igual às demais métricas do IPT.
function normalizeInverse(value: unknown, max: number): number {
  if (!hasNumber(value) || value < 0) return 0;
  if (!Number.isFinite(max) || max <= 0) return 0;
  return Math.max(0, 100 - (value / max) * 100);
}

export function calculateIPTScores(projects: ProjectStatsWithId[]): ProjectIPTResult[] {
  const maxArr = maxOf(projects, (p) => p.financials?.arr ?? 0);
  const maxGrowth = maxOf(projects, (p) => p.financials?.growth ?? 0);
  const maxRetention = maxOf(projects, (p) => p.productMetrics?.retentionRate ?? 0);
  const maxRoi = maxOf(projects, (p) => p.roi ?? 0);
  const maxCac = maxOf(projects, (p) => p.cac ?? 0);
  const maxLtv = maxOf(projects, (p) => p.ltv ?? 0);
  const maxBurn = maxOf(projects, (p) => p.financials?.burnRate ?? 0);
  const maxRunway = maxOf(projects, (p) => p.financials?.runwayMonths ?? 0);

  return projects.map((project) => {
    const arrScore = normalize(project.financials?.arr ?? 0, maxArr);
    const growthScore = normalize(project.financials?.growth ?? 0, maxGrowth);
    const retentionScore = normalize(project.productMetrics?.retentionRate ?? 0, maxRetention);
    const roiScore = normalize(project.roi ?? 0, maxRoi);
    const cacScore = normalizeInverse(project.cac, maxCac);
    const ltvScore = normalize(project.ltv ?? 0, maxLtv);
    const cacLtvScore = (cacScore + ltvScore) / 2;
    const burnScore = normalizeInverse(project.financials?.burnRate, maxBurn);
    const runwayScore = normalize(project.financials?.runwayMonths ?? 0, maxRunway);
    const efficiencyScore = (burnScore + runwayScore) / 2;

    const ipt =
      arrScore * WEIGHTS.arr +
      growthScore * WEIGHTS.growth +
      retentionScore * WEIGHTS.retention +
      roiScore * WEIGHTS.roi +
      cacLtvScore * WEIGHTS.cacLtv +
      efficiencyScore * WEIGHTS.efficiency;

    return {
      projectId: project.id,
      ipt: Math.round(ipt * 10) / 10,
      breakdown: { arrScore, growthScore, retentionScore, roiScore, cacLtvScore, efficiencyScore },
    };
  });
}
