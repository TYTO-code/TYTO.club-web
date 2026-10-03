import { useEffect, useState } from 'react';
import { getProjects, type ProjectStatsWithId } from '../services/projectService';
import type { ProjectFinancialsSnapshot } from '../types/projectFinancials';

function extractSnapshot(project: ProjectStatsWithId): ProjectFinancialsSnapshot {
  return {
    financials: project.financials,
    productMetrics: project.productMetrics,
    cac: project.cac,
    ltv: project.ltv,
    roi: project.roi,
    healthScore: project.healthScore,
    financialsHistory: project.financialsHistory,
    productMetricsHistory: project.productMetricsHistory,
  };
}

/**
 * Enriquece uma lista de Projetos já resolvida por território (`useCountryProjects.ts`/
 * `usePolisProjects.ts`, sempre disponível via Firestore) com os campos financeiros do backend
 * externo de Projetos quando ele estiver acessível. Decisão explícita do dono do produto: o
 * Firestore é a base que sempre funciona; o backend externo (fora deste repo, `CLAUDE.md`) é um
 * enriquecimento opcional, nunca uma dependência dura — se a chamada falhar (backend fora do ar,
 * não configurado neste ambiente), os projetos originais continuam intactos, sem erro visível.
 */
export function useEnrichedProjectFinancials<T extends { id: string } & ProjectFinancialsSnapshot>(
  projects: T[]
): { projects: T[]; externalDataAvailable: boolean } {
  const [externalById, setExternalById] = useState<Map<string, ProjectFinancialsSnapshot> | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProjects()
      .then((externalProjects) => {
        if (cancelled) return;
        const map = new Map<string, ProjectFinancialsSnapshot>();
        externalProjects.forEach((project) => map.set(project.id, extractSnapshot(project)));
        setExternalById(map);
      })
      .catch(() => {
        if (!cancelled) setExternalById(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!externalById) return { projects, externalDataAvailable: false };

  const enriched = projects.map((project) => {
    const external = externalById.get(project.id);
    if (!external) return project;
    return {
      ...project,
      financials: external.financials ?? project.financials,
      productMetrics: external.productMetrics ?? project.productMetrics,
      cac: external.cac ?? project.cac,
      ltv: external.ltv ?? project.ltv,
      roi: external.roi ?? project.roi,
      healthScore: external.healthScore ?? project.healthScore,
      financialsHistory: external.financialsHistory ?? project.financialsHistory,
      productMetricsHistory: external.productMetricsHistory ?? project.productMetricsHistory,
    };
  });

  return { projects: enriched, externalDataAvailable: true };
}
