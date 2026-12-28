import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Maximize2 } from 'lucide-react';
import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { textOf } from '../../utils/heroTrails';
import {
  FORCE,
  TRAIL_NODE_ID,
  branchNodeId,
  buildSkillForceGraph,
  fitView,
  isRunning,
  neighborhood,
  pinNode,
  releaseNode,
  settle,
  tick,
  zoomAt,
  type ForceGraph,
} from '../../utils/forceGraph';
import './SkillForceGraph.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  selectedId: string | null;
  onSelect: (skillId: string) => void;
}

type View = { x: number; y: number; k: number };
type Drag =
  | { type: 'node'; id: string; startX: number; startY: number; moved: boolean }
  | { type: 'pan'; lastX: number; lastY: number }
  | null;

const HEIGHT = 520;
const CLICK_SLOP = 4;
const hue = (index: number) => (index * 47 + 190) % 360;

/**
 * Grafo de habilidades da trilha, no estilo do grafo do Obsidian: nós flutuantes que se repelem e se
 * puxam por molas. Arraste um nó e os vizinhos reagem; arraste o fundo para mover e use a roda (ou
 * pinça) para o zoom. Tocar numa habilidade a seleciona; nada é bloqueado.
 */
export default function SkillForceGraph({ trail, progress, lang, selectedId, onSelect }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const branches = useMemo(() => trail.skillBranches ?? [], [trail.skillBranches]);
  const skills = useMemo(() => trail.skills ?? [], [trail.skills]);
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  // O grafo é uma só instância mutável (o pai usa `key={trail.id}`): a física muda as posições no lugar.
  const [graph] = useState<ForceGraph>(() => {
    const g = buildSkillForceGraph(branches, skills);
    settle(g, reduced ? 400 : 120);
    if (!reduced) g.alpha = 0.25;
    return g;
  });
  const [view, setView] = useState<View>({ x: 300, y: HEIGHT / 2, k: 1 });
  const [, setFrame] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag>(null);
  const wakeRef = useRef<() => void>(() => {});
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<number | null>(null);

  const done = useMemo(() => new Set(progress?.skills ?? []), [progress?.skills]);
  const nameOf = useMemo(() => new Map(skills.map((s) => [s.id, textOf(s.name, lang)])), [skills, lang]);
  const branchIndex = useMemo(() => new Map(branches.map((b, i) => [b.id, i])), [branches]);
  const count = skills.filter((s) => done.has(s.id)).length;

  const fit = useCallback(() => {
    const el = svgRef.current;
    if (el) setView(fitView(graph.nodes, el.clientWidth || 600, HEIGHT));
  }, [graph]);

  // Animação: um quadro por vez enquanto a simulação está quente; dorme quando esfria e acorda ao arrastar.
  useEffect(() => {
    let id: number | null = null;
    const step = () => {
      id = null;
      if (!isRunning(graph)) return;
      tick(graph);
      setFrame((n) => (n + 1) % 1_000_000);
      id = requestAnimationFrame(step);
    };
    wakeRef.current = () => {
      if (reduced) {
        settle(graph, 30);
        setFrame((n) => (n + 1) % 1_000_000);
      } else if (id === null) {
        id = requestAnimationFrame(step);
      }
    };
    wakeRef.current();
    return () => {
      if (id !== null) cancelAnimationFrame(id);
    };
  }, [graph, reduced]);

  // Enquadra quando a largura real é conhecida e quando a janela muda de tamanho.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        setView(fitView(graph.nodes, el.clientWidth || 600, HEIGHT));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [graph]);

  // Roda do mouse: zoom em torno do cursor (precisa de listener não passivo).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      setView((v) => zoomAt(v, event.clientX - rect.left, event.clientY - rect.top, event.deltaY < 0 ? 1.12 : 1 / 1.12));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  function toGraph(event: { clientX: number; clientY: number }) {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k };
  }

  function onNodeDown(event: ReactPointerEvent, id: string) {
    event.stopPropagation();
    svgRef.current?.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    dragRef.current = { type: 'node', id, startX: event.clientX, startY: event.clientY, moved: false };
    const p = toGraph(event);
    pinNode(graph, id, p.x, p.y);
    wakeRef.current();
  }

  function onBackgroundDown(event: ReactPointerEvent) {
    svgRef.current?.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      dragRef.current = null;
      return;
    }
    dragRef.current = { type: 'pan', lastX: event.clientX, lastY: event.clientY };
  }

  function onMove(event: ReactPointerEvent) {
    if (pointersRef.current.has(event.pointerId)) pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const rect = svgRef.current!.getBoundingClientRect();
      const ratio = dist / pinchRef.current;
      setView((v) => zoomAt(v, (a!.x + b!.x) / 2 - rect.left, (a!.y + b!.y) / 2 - rect.top, ratio));
      pinchRef.current = dist;
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.type === 'node') {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > CLICK_SLOP) drag.moved = true;
      const p = toGraph(event);
      pinNode(graph, drag.id, p.x, p.y);
      wakeRef.current();
    } else {
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  }

  function onUp(event: ReactPointerEvent) {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.type !== 'node') return;
    releaseNode(graph, drag.id);
    if (!drag.moved && !drag.id.startsWith('__')) onSelect(drag.id);
    wakeRef.current();
  }

  const v = view;
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const focus = hover ? neighborhood(graph.links, hover) : null;
  const colorOf = (branch: string | null) => (branch === null ? 'hsl(190 90% 70%)' : `hsl(${hue(branchIndex.get(branch) ?? 0)} 75% 62%)`);

  return (
    <div className="skill-force">
      <div className="skill-force__bar">
        <span className="skill-force__hint">{c.forceHint}</span>
        <button type="button" className="skill-force__fit" onClick={fit} aria-label={c.forceFit} title={c.forceFit}>
          <Maximize2 size={14} />
        </button>
      </div>
      <svg
        ref={svgRef}
        className="skill-force__svg"
        height={HEIGHT}
        role="group"
        aria-label={c.skillsLabel}
        onPointerDown={onBackgroundDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <g transform={`translate(${v.x} ${v.y}) scale(${v.k})`}>
          {graph.links.map((l) => {
            const s = byId.get(l.source);
            const t = byId.get(l.target);
            if (!s || !t) return null;
            const both = t.kind === 'skill' && done.has(t.id) && (s.kind !== 'skill' || done.has(s.id));
            const dim = focus && !(focus.has(l.source) && focus.has(l.target));
            return (
              <line
                key={`${l.source}>${l.target}`}
                className={`skill-force__link ${both ? 'skill-force__link--done' : ''} ${dim ? 'skill-force__dim' : ''}`}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
              />
            );
          })}
          {graph.nodes.map((n) => {
            const isSkill = n.kind === 'skill';
            const isDone = isSkill && done.has(n.id);
            const isSelected = n.id === selectedId;
            const dim = focus && !focus.has(n.id);
            const branch = n.kind === 'branch' ? branches.find((b) => branchNodeId(b.id) === n.id) : undefined;
            const label = n.id === TRAIL_NODE_ID ? textOf(trail.title, lang) : branch ? textOf(branch.title, lang) : (nameOf.get(n.id) ?? '');
            const showLabel = !isSkill || isSelected || hover === n.id || v.k >= 1.6;
            const r = FORCE.radius[n.kind];
            return (
              <g
                key={n.id}
                className={`skill-force__node skill-force__node--${n.kind} ${isDone ? 'skill-force__node--done' : ''} ${isSelected ? 'skill-force__node--selected' : ''} ${dim ? 'skill-force__dim' : ''}`}
                style={{ ['--node-color' as string]: colorOf(n.branch) }}
                transform={`translate(${n.x} ${n.y})`}
                role={isSkill ? 'button' : undefined}
                tabIndex={isSkill ? 0 : undefined}
                aria-pressed={isSkill ? isDone : undefined}
                aria-label={isSkill ? `${label} — ${isDone ? c.skillDone : c.skillTodo}` : undefined}
                onPointerDown={(event) => onNodeDown(event, n.id)}
                onPointerEnter={() => setHover(n.id)}
                onPointerLeave={() => setHover((h) => (h === n.id ? null : h))}
                onKeyDown={(event) => {
                  if (isSkill && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onSelect(n.id);
                  }
                }}
              >
                {isSelected && <circle className="skill-force__halo" r={r + 4} />}
                <circle className="skill-force__disc" r={r} />
                {showLabel && label && (
                  <text className="skill-force__label" y={r + 11 / Math.max(v.k, 0.6)} textAnchor="middle" style={{ fontSize: `${11 / Math.max(v.k, 0.6)}px` }}>
                    {label}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="skill-force__points">
        <span className="skill-force__points-number">{count}</span>
        <span className="skill-force__points-label">
          {c.points}: {c.pointsOf(count, skills.length)}
        </span>
      </div>
    </div>
  );
}
