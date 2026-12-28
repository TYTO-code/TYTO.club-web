import type { HeroSkill, HeroSkillBranch } from '../types/heroTrails';

/**
 * Grafo de habilidades com física, no estilo do grafo do Obsidian: os nós se repelem, as ligações
 * puxam como molas e tudo é atraído levemente para o centro. Só matemática pura (sem DOM): o componente
 * `SkillForceGraph` chama `tick` a cada quadro e desenha as posições. Nada aqui bloqueia habilidade.
 */

export type ForceNodeKind = 'trail' | 'branch' | 'skill';

export interface ForceNode {
  id: string;
  kind: ForceNodeKind;
  /** Ramo do nó (para a cor e o destaque); o nó da trilha não tem. */
  branch: string | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Posição presa (enquanto o membro arrasta o nó). */
  fx: number | null;
  fy: number | null;
}

export interface ForceLink {
  source: string;
  target: string;
}

export interface ForceGraph {
  nodes: ForceNode[];
  links: ForceLink[];
  /** "Temperatura" da simulação: cai a cada passo; arrastar reaquece. Abaixo de `FORCE.alphaMin` para. */
  alpha: number;
}

export const FORCE = {
  /** Repulsão entre todos os pares (quanto maior, mais espalhado). */
  charge: 1400,
  /** Comprimento de repouso das molas, por tipo da ponta mais externa. */
  linkLength: { branch: 120, skill: 46 } as Record<'branch' | 'skill', number>,
  linkStrength: 0.08,
  /** Atração para o centro (0,0). */
  gravity: 0.012,
  /** Fração da velocidade perdida a cada passo (atrito). */
  velocityDecay: 0.42,
  alphaDecay: 0.0228,
  alphaMin: 0.002,
  /** Reaquecimento ao arrastar. */
  alphaDrag: 0.3,
  /** Distância mínima entre centros (evita nós sobrepostos). */
  collide: 16,
  /** Teto de velocidade por passo, para nada "explodir" num quadro lento. */
  maxSpeed: 40,
  radius: { trail: 15, branch: 9, skill: 5.5 } as Record<ForceNodeKind, number>,
} as const;

export const TRAIL_NODE_ID = '__trail__';
export const branchNodeId = (branchId: string) => `__branch__${branchId}`;

/**
 * Monta o grafo da trilha: a trilha no centro, os ramos ligados a ela e cada habilidade ligada ao seu
 * pré-requisito sugerido (ou ao ramo, se não tiver). Posições iniciais determinísticas: ramos num
 * círculo, habilidades em espiral ao redor do ramo — o mesmo grafo sempre nasce igual.
 */
export function buildSkillForceGraph(branches: HeroSkillBranch[], skills: HeroSkill[]): ForceGraph {
  const nodes: ForceNode[] = [node(TRAIL_NODE_ID, 'trail', null, 0, 0)];
  const links: ForceLink[] = [];
  const branchIds = new Set(branches.map((b) => b.id));
  const skillIds = new Set(skills.map((s) => s.id));
  const branchPos = new Map<string, { x: number; y: number }>();

  branches.forEach((branch, i) => {
    const angle = (2 * Math.PI * i) / Math.max(branches.length, 1) - Math.PI / 2;
    const x = Math.cos(angle) * FORCE.linkLength.branch;
    const y = Math.sin(angle) * FORCE.linkLength.branch;
    branchPos.set(branch.id, { x, y });
    nodes.push(node(branchNodeId(branch.id), 'branch', branch.id, x, y));
    links.push({ source: TRAIL_NODE_ID, target: branchNodeId(branch.id) });
  });

  const perBranch = new Map<string, number>();
  for (const skill of skills) {
    if (!branchIds.has(skill.branch)) continue;
    const k = perBranch.get(skill.branch) ?? 0;
    perBranch.set(skill.branch, k + 1);
    const base = branchPos.get(skill.branch)!;
    const angle = k * 2.39996; // ângulo áureo: espalha sem coincidir
    const r = 22 + 7 * Math.sqrt(k);
    nodes.push(node(skill.id, 'skill', skill.branch, base.x + Math.cos(angle) * r, base.y + Math.sin(angle) * r));
    const parentOk = skill.parent && skill.parent !== skill.id && skillIds.has(skill.parent);
    links.push({ source: parentOk ? skill.parent! : branchNodeId(skill.branch), target: skill.id });
  }

  // Ligação cujo pai foi descartado (ramo inexistente) não entra.
  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, links: links.filter((l) => ids.has(l.source) && ids.has(l.target)), alpha: 1 };
}

function node(id: string, kind: ForceNodeKind, branch: string | null, x: number, y: number): ForceNode {
  return { id, kind, branch, x, y, vx: 0, vy: 0, fx: null, fy: null };
}

/** Um passo da simulação (muda o grafo no lugar, para não alocar a cada quadro). */
export function tick(graph: ForceGraph): void {
  const { nodes, links } = graph;
  const alpha = graph.alpha;
  const index = new Map<string, ForceNode>();
  for (const n of nodes) index.set(n.id, n);

  // Repulsão entre todos os pares (n ≤ ~100, O(n²) basta) + colisão.
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]!;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 0.01) {
        // Nós no mesmo ponto: empurra numa direção fixa pelo índice (determinístico).
        dx = ((i - j) % 3) + 0.5;
        dy = ((j + i) % 2) - 0.5;
        d2 = dx * dx + dy * dy;
      }
      const d = Math.sqrt(d2);
      let f = (FORCE.charge * alpha) / Math.max(d2, 100);
      if (d < FORCE.collide) f += ((FORCE.collide - d) / d) * 0.5;
      const ux = (dx / d) * f;
      const uy = (dy / d) * f;
      a.vx -= ux;
      a.vy -= uy;
      b.vx += ux;
      b.vy += uy;
    }
  }

  // Molas.
  for (const link of links) {
    const s = index.get(link.source);
    const t = index.get(link.target);
    if (!s || !t) continue;
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const rest = t.kind === 'branch' ? FORCE.linkLength.branch : FORCE.linkLength.skill;
    const f = ((d - rest) / d) * FORCE.linkStrength * alpha * 10;
    const ux = dx * f * 0.5;
    const uy = dy * f * 0.5;
    s.vx += ux;
    s.vy += uy;
    t.vx -= ux;
    t.vy -= uy;
  }

  for (const n of nodes) {
    n.vx -= n.x * FORCE.gravity * alpha;
    n.vy -= n.y * FORCE.gravity * alpha;
    if (n.fx !== null && n.fy !== null) {
      n.x = n.fx;
      n.y = n.fy;
      n.vx = 0;
      n.vy = 0;
      continue;
    }
    n.vx *= 1 - FORCE.velocityDecay;
    n.vy *= 1 - FORCE.velocityDecay;
    const speed = Math.hypot(n.vx, n.vy);
    if (speed > FORCE.maxSpeed) {
      n.vx = (n.vx / speed) * FORCE.maxSpeed;
      n.vy = (n.vy / speed) * FORCE.maxSpeed;
    }
    n.x += n.vx;
    n.y += n.vy;
  }

  graph.alpha = Math.max(0, alpha - alpha * FORCE.alphaDecay);
}

/** Roda passos até a simulação esfriar (ou `max` passos). Usado com movimento reduzido e nos testes. */
export function settle(graph: ForceGraph, max = 400): void {
  for (let i = 0; i < max && graph.alpha > FORCE.alphaMin; i++) tick(graph);
}

export const isRunning = (graph: ForceGraph) => graph.alpha > FORCE.alphaMin;

/** Prende o nó numa posição (arrasto) e reaquece a simulação para os vizinhos reagirem. */
export function pinNode(graph: ForceGraph, id: string, x: number, y: number): void {
  const n = graph.nodes.find((m) => m.id === id);
  if (!n) return;
  n.fx = x;
  n.fy = y;
  n.x = x;
  n.y = y;
  graph.alpha = Math.max(graph.alpha, FORCE.alphaDrag);
}

/** Solta o nó: ele volta a flutuar com os outros (como no Obsidian). */
export function releaseNode(graph: ForceGraph, id: string): void {
  const n = graph.nodes.find((m) => m.id === id);
  if (!n) return;
  n.fx = null;
  n.fy = null;
}

/** O nó e os vizinhos diretos (para destacar ao passar o mouse). */
export function neighborhood(links: ForceLink[], id: string): Set<string> {
  const out = new Set([id]);
  for (const l of links) {
    if (l.source === id) out.add(l.target);
    if (l.target === id) out.add(l.source);
  }
  return out;
}

/** Caixa que contém todos os nós (para enquadrar o grafo na tela). */
export function bounds(nodes: ForceNode[]): { minX: number; minY: number; maxX: number; maxY: number } {
  if (nodes.length === 0) return { minX: -1, minY: -1, maxX: 1, maxY: 1 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x);
    maxY = Math.max(maxY, n.y);
  }
  return { minX, minY, maxX, maxY };
}

/** Zoom e deslocamento para caber o grafo numa área `width`×`height` com margem. */
export function fitView(nodes: ForceNode[], width: number, height: number, margin = 40): { x: number; y: number; k: number } {
  const b = bounds(nodes);
  const w = Math.max(b.maxX - b.minX, 1);
  const h = Math.max(b.maxY - b.minY, 1);
  const k = clampZoom(Math.min((width - margin * 2) / w, (height - margin * 2) / h));
  return { k, x: width / 2 - ((b.minX + b.maxX) / 2) * k, y: height / 2 - ((b.minY + b.maxY) / 2) * k };
}

export const ZOOM = { min: 0.3, max: 3 } as const;
export const clampZoom = (k: number) => Math.min(ZOOM.max, Math.max(ZOOM.min, k));

/** Zoom em torno de um ponto da tela (o ponto sob o cursor fica parado). */
export function zoomAt(view: { x: number; y: number; k: number }, px: number, py: number, factor: number) {
  const k = clampZoom(view.k * factor);
  const gx = (px - view.x) / view.k;
  const gy = (py - view.y) / view.k;
  return { k, x: px - gx * k, y: py - gy * k };
}
