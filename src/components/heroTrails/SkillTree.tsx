import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { stageStatus, textOf } from '../../utils/heroTrails';
import { skillPoints, skillTreeNodes, stageChecked } from '../../utils/skillTree';
import './SkillTree.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  selectedId: string;
  onSelect: (stageId: string) => void;
}

const NODE_R = 4.2;
const BRANCH_LABELS = [
  { branch: 'prep', x: 14, y: 20 },
  { branch: 'trial', x: 38, y: 12 },
  { branch: 'return', x: 86, y: 20 },
] as const;

/** Árvore de habilidades da trilha: um nó por etapa, ligados por ramos; nenhum nó é bloqueado. */
export default function SkillTree({ trail, progress, lang, selectedId, onSelect }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const nodes = skillTreeNodes(trail.stages);
  const byId = new Map(nodes.map((n) => [n.stageId, n]));
  const points = skillPoints(trail, progress);

  return (
    <div className="skill-tree">
      <svg className="skill-tree__svg" viewBox="0 0 100 100" role="group" aria-label={c.treeLabel}>
        {BRANCH_LABELS.map((b) => (
          <text key={b.branch} className="skill-tree__branch" x={b.x} y={b.y} textAnchor="middle">
            {c.branches[b.branch]}
          </text>
        ))}
        {nodes.map((n) => {
          const parent = n.parent ? byId.get(n.parent) : undefined;
          if (!parent) return null;
          const done = stageStatus(progress, n.stageId) === 'approved' && stageStatus(progress, parent.stageId) === 'approved';
          const midY = (parent.y + n.y) / 2;
          return (
            <path
              key={`edge-${n.stageId}`}
              className={`skill-tree__edge ${done ? 'skill-tree__edge--done' : ''}`}
              d={`M ${parent.x} ${parent.y} C ${parent.x} ${midY}, ${n.x} ${midY}, ${n.x} ${n.y}`}
            />
          );
        })}
        {trail.stages.map((stage, index) => {
          const n = byId.get(stage.id);
          if (!n) return null;
          const status = stageStatus(progress, stage.id);
          const got = stageChecked(stage, progress);
          const state = status === 'approved' ? 'done' : got > 0 ? 'partial' : 'empty';
          const isSelected = stage.id === selectedId;
          return (
            <g
              key={stage.id}
              className={`skill-tree__node skill-tree__node--${state} ${isSelected ? 'skill-tree__node--selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${index + 1}. ${textOf(stage.title, lang)} — ${c.status[status]}, ${c.itemsOfStage(got, stage.tasks.length)}`}
              onClick={() => onSelect(stage.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(stage.id);
                }
              }}
            >
              {isSelected && <circle className="skill-tree__halo" cx={n.x} cy={n.y} r={NODE_R + 1.8} />}
              <circle className="skill-tree__disc" cx={n.x} cy={n.y} r={NODE_R} />
              <text className="skill-tree__index" x={n.x} y={n.y + 1.3} textAnchor="middle">
                {state === 'done' ? '✓' : index + 1}
              </text>
              <text className="skill-tree__name" x={n.x} y={n.y + NODE_R + 3.6} textAnchor="middle">
                {textOf(stage.title, lang)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="skill-tree__points">
        <span className="skill-tree__points-number">{points.done}</span>
        <span className="skill-tree__points-label">
          {c.points}: {c.pointsOf(points.done, points.total)}
        </span>
      </div>
    </div>
  );
}
