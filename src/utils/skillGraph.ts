import type { HeroSkill, HeroSkillBranch } from '../types/heroTrails';

/**
 * Árvore de habilidades: cada ramo é uma mini-árvore que cresce para cima a partir de um centro
 * (o título do ramo); os ramos ficam lado a lado e quebram de linha. Só desenho: nada é bloqueado.
 */
export const GRAPH = { leaf: 70, gapX: 28, rowGap: 36, depth: 50, hubH: 46, titleH: 22, maxWidth: 820, nodeR: 9 } as const;

export interface GraphNode {
  id: string;
  branch: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Nó de destino (para pintar de "marcado" quando ele e a origem estão marcados). */
  toId: string;
  fromId: string | null;
}

export interface GraphCluster {
  id: string;
  x: number;
  y: number; // centro do hub
  titleX: number;
  titleY: number;
}

export interface SkillGraphLayout {
  width: number;
  height: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  clusters: GraphCluster[];
}

interface Placed {
  skill: HeroSkill;
  children: Placed[];
  depth: number;
  x: number;
}

function buildTree(skills: HeroSkill[]): Placed[] {
  const byId = new Map<string, Placed>();
  for (const skill of skills) byId.set(skill.id, { skill, children: [], depth: 0, x: 0 });
  const roots: Placed[] = [];
  for (const node of byId.values()) {
    const parent = node.skill.parent ? byId.get(node.skill.parent) : undefined;
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

function leafCount(node: Placed): number {
  return node.children.length === 0 ? 1 : node.children.reduce((sum, c) => sum + leafCount(c), 0);
}

function maxDepth(nodes: Placed[], depth = 0): number {
  return nodes.reduce((m, n) => Math.max(m, maxDepth(n.children, depth + 1)), depth - 1 + (nodes.length ? 1 : 0));
}

/** Posiciona x (folhas em sequência, pai centrado nos filhos) e profundidade. */
function placeX(node: Placed, depth: number, cursor: { x: number }): void {
  node.depth = depth;
  if (node.children.length === 0) {
    node.x = cursor.x + GRAPH.leaf / 2;
    cursor.x += GRAPH.leaf;
    return;
  }
  for (const child of node.children) placeX(child, depth + 1, cursor);
  node.x = (node.children[0]!.x + node.children[node.children.length - 1]!.x) / 2;
}

export function skillGraphLayout(branches: HeroSkillBranch[], skills: HeroSkill[]): SkillGraphLayout {
  const trees = branches.map((branch) => {
    const roots = buildTree(skills.filter((s) => s.branch === branch.id));
    const width = Math.max(roots.reduce((sum, r) => sum + leafCount(r), 0), 2) * GRAPH.leaf;
    const depth = maxDepth(roots);
    return { branch, roots, width, depth };
  });

  // Quebra de linha dos ramos.
  const rows: Array<typeof trees> = [];
  let current: typeof trees = [];
  let used = 0;
  for (const tree of trees) {
    if (current.length > 0 && used + tree.width + GRAPH.gapX > GRAPH.maxWidth) {
      rows.push(current);
      current = [];
      used = 0;
    }
    current.push(tree);
    used += tree.width + GRAPH.gapX;
  }
  if (current.length > 0) rows.push(current);

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const clusters: GraphCluster[] = [];
  let width = 0;
  let top = 0;

  for (const row of rows) {
    const rowDepth = Math.max(...row.map((t) => t.depth));
    const rowHeight = GRAPH.titleH + (rowDepth + 1) * GRAPH.depth + GRAPH.hubH;
    const hubY = top + rowHeight - GRAPH.hubH / 2;
    let left = 0;
    for (const tree of row) {
      const cursor = { x: left };
      for (const root of tree.roots) placeX(root, 0, cursor);
      const hub = { x: left + tree.width / 2, y: hubY };
      // Se os ramos têm menos folhas que a largura mínima, centraliza.
      const usedWidth = cursor.x - left;
      const shift = (tree.width - usedWidth) / 2;
      const walk = (node: Placed, parent: { id: string | null; x: number; y: number }) => {
        const x = node.x + shift;
        const y = hubY - GRAPH.hubH / 2 - node.depth * GRAPH.depth;
        nodes.push({ id: node.skill.id, branch: tree.branch.id, x, y });
        edges.push({ from: { x: parent.x, y: parent.y }, to: { x, y }, toId: node.skill.id, fromId: parent.id });
        for (const child of node.children) walk(child, { id: node.skill.id, x, y });
      };
      for (const root of tree.roots) walk(root, { id: null, x: hub.x, y: hub.y });
      clusters.push({ id: tree.branch.id, x: hub.x, y: hub.y, titleX: hub.x, titleY: hubY + GRAPH.hubH / 2 - 4 });
      left += tree.width + GRAPH.gapX;
    }
    width = Math.max(width, left - GRAPH.gapX);
    top += rowHeight + GRAPH.rowGap;
  }
  return { width: Math.max(width, 1), height: Math.max(top - GRAPH.rowGap, 1), nodes, edges, clusters };
}

/** Rótulo curto para caber sob o nó (a descrição completa vai no painel). */
export function shortLabel(name: string, max = 22): string {
  return name.length <= max ? name : `${name.slice(0, max - 1).trimEnd()}…`;
}

/** Quebra o rótulo em até três linhas, por palavra. */
export function labelLines(name: string, perLine = 13): string[] {
  const words = shortLabel(name, perLine * 3).split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line && `${line} ${word}`.length > perLine) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}
