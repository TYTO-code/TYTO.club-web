import { useMemo } from 'react';
import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { textOf } from '../../utils/heroTrails';
import { HUB, skillHubLayout } from '../../utils/skillHub';
import './SkillHub.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  onOpenBranch: (branchId: string) => void;
}

/** Hub da trilha: a trilha no centro e os ramos ao redor; tocar num ramo abre só aquele ramo. */
export default function SkillHub({ trail, progress, lang, onOpenBranch }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const branches = useMemo(() => trail.skillBranches ?? [], [trail.skillBranches]);
  const skills = useMemo(() => trail.skills ?? [], [trail.skills]);
  const nodes = useMemo(() => skillHubLayout(branches), [branches]);
  const done = new Set(progress?.skills ?? []);
  const total = skills.length;
  const count = skills.filter((s) => done.has(s.id)).length;
  const circ = 2 * Math.PI * HUB.nodeR;

  return (
    <div className="skill-hub">
      <div className="skill-hub__scroll">
        <svg className="skill-hub__svg" width={HUB.width} height={HUB.height} viewBox={`0 0 ${HUB.width} ${HUB.height}`} role="group" aria-label={c.hubLabel}>
          {nodes.map((n) => (
            <line key={`l-${n.branchId}`} className="skill-hub__edge" x1={HUB.cx} y1={HUB.cy} x2={n.x} y2={n.y} />
          ))}
          <circle className="skill-hub__core" cx={HUB.cx} cy={HUB.cy} r={HUB.hubR} />
          <text className="skill-hub__count" x={HUB.cx} y={HUB.cy + 2} textAnchor="middle">{count}</text>
          <text className="skill-hub__total" x={HUB.cx} y={HUB.cy + 16} textAnchor="middle">/ {total}</text>
          {nodes.map((n) => {
            const branch = branches.find((b) => b.id === n.branchId);
            if (!branch) return null;
            const inBranch = skills.filter((s) => s.branch === branch.id);
            const got = inBranch.filter((s) => done.has(s.id)).length;
            const frac = inBranch.length ? got / inBranch.length : 0;
            const title = textOf(branch.title, lang);
            const below = Math.sin((n.angle * Math.PI) / 180) > 0.3;
            return (
              <g
                key={n.branchId}
                className="skill-hub__branch"
                role="button"
                tabIndex={0}
                aria-label={`${title}: ${got}/${inBranch.length}`}
                onClick={() => onOpenBranch(n.branchId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenBranch(n.branchId);
                  }
                }}
              >
                <title>{`${title} — ${got}/${inBranch.length}`}</title>
                <circle className="skill-hub__disc" cx={n.x} cy={n.y} r={HUB.nodeR} />
                <circle className="skill-hub__progress" cx={n.x} cy={n.y} r={HUB.nodeR} strokeDasharray={`${circ * frac} ${circ}`} transform={`rotate(-90 ${n.x} ${n.y})`} />
                <text className="skill-hub__num" x={n.x} y={n.y + 4} textAnchor="middle">{got}/{inBranch.length}</text>
                <text className="skill-hub__label" x={n.x} y={below ? n.y + HUB.nodeR + 14 : n.y - HUB.nodeR - 8} textAnchor="middle">{title}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
