import type { HeroStage, HeroTrail, HeroTrailProgress } from '../types/heroTrails';

export type SkillBranch = 'root' | 'prep' | 'trial' | 'return';

export interface SkillNodeSpec {
  x: number;
  y: number;
  parent: string | null;
  branch: SkillBranch;
}

/**
 * Posição de cada etapa na árvore (viewBox 100×100, raiz embaixo). Ramos: Preparação (esquerda),
 * Provação (centro) e Retorno (direita). Só desenho: a ordem é sugestão e nenhum nó é bloqueado.
 */
export const SKILL_TREE_LAYOUT: Record<string, SkillNodeSpec> = {
  mundo: { x: 50, y: 90, parent: null, branch: 'root' },
  chamado: { x: 50, y: 76, parent: 'mundo', branch: 'root' },
  mentor: { x: 30, y: 66, parent: 'chamado', branch: 'prep' },
  aliados: { x: 18, y: 50, parent: 'mentor', branch: 'prep' },
  aproximacao: { x: 26, y: 32, parent: 'aliados', branch: 'prep' },
  travessia: { x: 50, y: 58, parent: 'chamado', branch: 'trial' },
  provacao: { x: 50, y: 42, parent: 'travessia', branch: 'trial' },
  suprema: { x: 50, y: 26, parent: 'provacao', branch: 'trial' },
  conquista: { x: 70, y: 66, parent: 'chamado', branch: 'return' },
  retorno: { x: 82, y: 50, parent: 'conquista', branch: 'return' },
  ressurreicao: { x: 74, y: 32, parent: 'retorno', branch: 'return' },
  mestre: { x: 62, y: 12, parent: 'ressurreicao', branch: 'return' },
};

export interface SkillNode {
  stageId: string;
  x: number;
  y: number;
  branch: SkillBranch;
  parent: string | null;
}

/** Nós da trilha. Etapa fora do mapa (catálogo novo) entra numa fileira no topo, ligada à raiz, sem quebrar. */
export function skillTreeNodes(stages: Pick<HeroStage, 'id'>[]): SkillNode[] {
  const unknown = stages.filter((s) => !SKILL_TREE_LAYOUT[s.id]);
  const root = stages.find((s) => SKILL_TREE_LAYOUT[s.id]?.parent === null)?.id ?? null;
  return stages.map((s) => {
    const spec = SKILL_TREE_LAYOUT[s.id];
    if (spec) {
      const parent = spec.parent && stages.some((o) => o.id === spec.parent) ? spec.parent : spec.parent ? root : null;
      return { stageId: s.id, x: spec.x, y: spec.y, branch: spec.branch, parent };
    }
    const i = unknown.findIndex((u) => u.id === s.id);
    return { stageId: s.id, x: 10 + ((i + 0.5) * 80) / unknown.length, y: 4, branch: 'trial' as const, parent: root };
  });
}

/** Pontos = itens marcados da trilha (de todas as etapas) / total de itens. */
export function skillPoints(trail: HeroTrail, progress: HeroTrailProgress | undefined): { done: number; total: number } {
  const ids = new Set(trail.stages.flatMap((s) => s.tasks.map((t) => t.id)));
  const done = (progress?.checked ?? []).filter((id) => ids.has(id)).length;
  return { done, total: ids.size };
}

/** Itens marcados da etapa (0..tasks.length). */
export function stageChecked(stage: HeroStage, progress: HeroTrailProgress | undefined): number {
  const checked = new Set(progress?.checked ?? []);
  return stage.tasks.filter((t) => checked.has(t.id)).length;
}
