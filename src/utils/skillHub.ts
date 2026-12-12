import type { HeroSkillBranch } from '../types/heroTrails';

/** Hub de uma trilha: o centro é a trilha e cada ramo é um nó ao redor (só desenho, nada bloqueado). */
export const HUB = { width: 640, height: 460, cx: 320, cy: 230, ring: 160, nodeR: 22, hubR: 38 } as const;

export interface HubNode {
  branchId: string;
  x: number;
  y: number;
  angle: number;
}

/** Ramos em círculo, o primeiro no topo, no sentido horário. */
export function skillHubLayout(branches: HeroSkillBranch[]): HubNode[] {
  const n = branches.length;
  return branches.map((branch, i) => {
    const angle = -90 + (360 / Math.max(n, 1)) * i;
    const rad = (angle * Math.PI) / 180;
    return { branchId: branch.id, x: HUB.cx + Math.cos(rad) * HUB.ring, y: HUB.cy + Math.sin(rad) * HUB.ring, angle };
  });
}
