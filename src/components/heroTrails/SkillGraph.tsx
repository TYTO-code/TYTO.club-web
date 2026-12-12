import { useMemo } from 'react';
import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { textOf } from '../../utils/heroTrails';
import { GRAPH, labelLines, skillGraphLayout } from '../../utils/skillGraph';
import './SkillGraph.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  selectedId: string | null;
  onSelect: (skillId: string) => void;
  /** Mostra só este ramo (vindo do hub). */
  branchId?: string | null;
}

/** Árvore de habilidades da trilha: ramos lado a lado, cada um uma mini-árvore; nenhum nó é bloqueado. */
export default function SkillGraph({ trail, progress, lang, selectedId, onSelect, branchId = null }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const branches = useMemo(() => (trail.skillBranches ?? []).filter((b) => !branchId || b.id === branchId), [trail.skillBranches, branchId]);
  const skills = useMemo(() => (trail.skills ?? []).filter((s) => !branchId || s.branch === branchId), [trail.skills, branchId]);
  const layout = useMemo(() => skillGraphLayout(branches, skills), [branches, skills]);
  const done = new Set(progress?.skills ?? []);
  const nameOf = new Map(skills.map((s) => [s.id, textOf(s.name, lang)]));
  const total = skills.length;
  const count = skills.filter((s) => done.has(s.id)).length;
  const PAD = 12;

  return (
    <div className="skill-graph">
      <div className="skill-graph__scroll">
        <svg
          className="skill-graph__svg"
          width={layout.width + PAD * 2}
          height={layout.height + PAD * 2}
          viewBox={`${-PAD} ${-PAD} ${layout.width + PAD * 2} ${layout.height + PAD * 2}`}
          role="group"
          aria-label={c.skillsLabel}
        >
          {layout.edges.map((edge) => {
            const both = done.has(edge.toId) && (edge.fromId === null || done.has(edge.fromId));
            const midY = (edge.from.y + edge.to.y) / 2;
            return (
              <path
                key={`e-${edge.toId}`}
                className={`skill-graph__edge ${both ? 'skill-graph__edge--done' : ''}`}
                d={`M ${edge.from.x} ${edge.from.y} C ${edge.from.x} ${midY}, ${edge.to.x} ${midY}, ${edge.to.x} ${edge.to.y}`}
              />
            );
          })}
          {layout.clusters.map((cluster) => {
            const branch = branches.find((b) => b.id === cluster.id);
            return (
              <g key={`c-${cluster.id}`}>
                <circle className="skill-graph__hub" cx={cluster.x} cy={cluster.y} r={5} />
                <text className="skill-graph__title" x={cluster.titleX} y={cluster.titleY} textAnchor="middle">
                  {branch ? textOf(branch.title, lang) : cluster.id}
                </text>
              </g>
            );
          })}
          {layout.nodes.map((node) => {
            const name = nameOf.get(node.id) ?? node.id;
            const isDone = done.has(node.id);
            const isSelected = node.id === selectedId;
            return (
              <g
                key={node.id}
                className={`skill-graph__node ${isDone ? 'skill-graph__node--done' : ''} ${isSelected ? 'skill-graph__node--selected' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={isDone}
                aria-label={`${name} — ${isDone ? c.skillDone : c.skillTodo}`}
                onClick={() => onSelect(node.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(node.id);
                  }
                }}
              >
                <title>{name}</title>
                {isSelected && <circle className="skill-graph__halo" cx={node.x} cy={node.y} r={GRAPH.nodeR + 3.5} />}
                <circle className="skill-graph__disc" cx={node.x} cy={node.y} r={GRAPH.nodeR} />
                {isDone && (
                  <text className="skill-graph__check" x={node.x} y={node.y + 3.5} textAnchor="middle">
                    ✓
                  </text>
                )}
                {labelLines(name).map((line, i) => (
                  <text key={i} className="skill-graph__name" x={node.x} y={node.y + GRAPH.nodeR + 10 + i * 9} textAnchor="middle">
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="skill-graph__points">
        <span className="skill-graph__points-number">{count}</span>
        <span className="skill-graph__points-label">
          {c.points}: {c.pointsOf(count, total)}
        </span>
      </div>
    </div>
  );
}
