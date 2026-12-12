import type { HeroTrail } from '../types/heroTrails';

/**
 * Mapa geral das trilhas (constelação): um centro embaixo, as trilhas em leque, cada uma com os seus ramos
 * ao redor. Só desenho: nada é bloqueado. Ordem das trilhas, da esquerda para a direita.
 */
export const MAP = { width: 1400, height: 850, hubX: 700, hubY: 760, fanFrom: 166, fanTo: 14, ring: 104, branchR: 11, trailR: 22 } as const;

export const TRAIL_ORDER = ['seguranca', 'ia', 'web', 'mobile', 'dados', 'infra'] as const;

export interface MapTrailNode {
  trailId: string;
  x: number;
  y: number;
  angle: number; // graus, 0 = direita, 90 = cima
}

export interface MapBranchNode {
  trailId: string;
  branchId: string;
  x: number;
  y: number;
  angle: number;
}

export interface SkillMapLayout {
  trails: MapTrailNode[];
  branches: MapBranchNode[];
}

/** Com as seis trilhas, o meio ganha mais espaço (Web e Mobile têm muitos ramos e rótulos). */
const FAN_SIX = [170, 146, 114, 66, 34, 10];

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Trilhas na ordem do mapa; ids desconhecidos entram no fim (catálogo novo não quebra a tela). */
export function orderedTrails<T extends { id: string }>(trails: T[]): T[] {
  const rank = (id: string) => {
    const i = (TRAIL_ORDER as readonly string[]).indexOf(id);
    return i === -1 ? TRAIL_ORDER.length : i;
  };
  return [...trails].sort((a, b) => rank(a.id) - rank(b.id));
}

export function skillMapLayout(trails: Pick<HeroTrail, 'id' | 'skillBranches'>[]): SkillMapLayout {
  const list = orderedTrails(trails.filter((t) => (t.skillBranches?.length ?? 0) > 0));
  const out: SkillMapLayout = { trails: [], branches: [] };
  list.forEach((trail, i) => {
    const t = list.length === 1 ? 0.5 : i / (list.length - 1);
    const angle = list.length === FAN_SIX.length ? FAN_SIX[i]! : MAP.fanFrom + (MAP.fanTo - MAP.fanFrom) * t;
    // Mais perto do centro nas pontas, mais alto no meio (formato de arco).
    const r = 560 - Math.abs(angle - 90) * 2.4;
    const x = MAP.hubX + r * Math.cos(rad(angle));
    const y = MAP.hubY - r * Math.sin(rad(angle));
    out.trails.push({ trailId: trail.id, x, y, angle });
    const branches = trail.skillBranches ?? [];
    const span = Math.min(132, 17 * Math.max(branches.length - 1, 1));
    branches.forEach((branch, j) => {
      const a = branches.length === 1 ? angle : angle + span / 2 - (span * j) / (branches.length - 1);
      out.branches.push({
        trailId: trail.id,
        branchId: branch.id,
        x: x + MAP.ring * Math.cos(rad(a)),
        y: y - MAP.ring * Math.sin(rad(a)),
        angle: a,
      });
    });
  });
  return out;
}
