import { useMemo, useState } from 'react';
import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { textOf } from '../../utils/heroTrails';
import { MAP, skillMapLayout } from '../../utils/skillMap';
import './SkillMap.css';

interface Props {
  trails: HeroTrail[];
  progress: HeroTrailProgress[];
  lang: HeroLang;
  /** Abre a trilha na aba de habilidades. */
  onOpen: (trailId: string) => void;
}

const BRANCH_LABEL_MAX = 14;
const short = (text: string) => (text.length <= BRANCH_LABEL_MAX ? text : `${text.slice(0, BRANCH_LABEL_MAX - 1).trimEnd()}…`);

/** Mapa geral: as seis trilhas em leque, cada uma com os seus ramos; tocar num ramo abre a trilha. */
export default function SkillMap({ trails, progress, lang, onOpen }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const layout = useMemo(() => skillMapLayout(trails), [trails]);
  const trailById = useMemo(() => new Map(trails.map((t) => [t.id, t])), [trails]);
  const doneOf = (trailId: string) => new Set(progress.find((p) => p.trailId === trailId)?.skills ?? []);
  const [selected, setSelected] = useState<{ trailId: string; branchId: string } | null>(null);

  const totals = trails.reduce(
    (sum, t) => ({ done: sum.done + (t.skills ?? []).filter((s) => doneOf(t.id).has(s.id)).length, total: sum.total + (t.skills ?? []).length }),
    { done: 0, total: 0 }
  );
  const branchIndex = (trailId: string, branchId: string) => trailById.get(trailId)?.skillBranches?.findIndex((x) => x.id === branchId) ?? 0;
  if (layout.trails.length === 0) return null;

  const info = (() => {
    if (!selected) return null;
    const trail = trailById.get(selected.trailId);
    const branch = trail?.skillBranches?.find((b) => b.id === selected.branchId);
    if (!trail || !branch) return null;
    const skills = (trail.skills ?? []).filter((s) => s.branch === branch.id);
    const done = skills.filter((s) => doneOf(trail.id).has(s.id)).length;
    return { trail, branch, done, total: skills.length };
  })();

  return (
    <section className="skill-map" aria-label={c.mapLabel}>
      <div className="skill-map__scroll">
        <svg className="skill-map__svg" viewBox={`0 0 ${MAP.width} ${MAP.height}`} width={MAP.width} height={MAP.height} role="group">
          {[200, 340, 480, 620].map((r) => (
            <path key={r} className="skill-map__ring" d={`M ${MAP.hubX - r} ${MAP.hubY} A ${r} ${r} 0 0 1 ${MAP.hubX + r} ${MAP.hubY}`} />
          ))}
          {layout.trails.map((t) => (
            <line key={`hub-${t.trailId}`} className="skill-map__spoke" data-trail={t.trailId} x1={MAP.hubX} y1={MAP.hubY} x2={t.x} y2={t.y} />
          ))}
          {layout.branches.map((b) => {
            const root = layout.trails.find((t) => t.trailId === b.trailId)!;
            return <line key={`e-${b.trailId}-${b.branchId}`} className="skill-map__edge" data-trail={b.trailId} x1={root.x} y1={root.y} x2={b.x} y2={b.y} />;
          })}
          {layout.trails.map((t) => {
            const trail = trailById.get(t.trailId)!;
            const done = (trail.skills ?? []).filter((s) => doneOf(t.trailId).has(s.id)).length;
            // O nome fica do lado do centro, longe do leque de ramos.
            const dx = MAP.hubX - t.x;
            const dy = MAP.hubY - t.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const nameAnchor = ux > 0.45 ? 'start' : ux < -0.45 ? 'end' : 'middle';
            const nx = t.x + (nameAnchor === 'middle' ? 0 : Math.sign(ux) * (MAP.trailR + 12));
            const ny = nameAnchor === 'middle' ? t.y + MAP.trailR + 22 : t.y + 5;
            return (
              <g key={`t-${t.trailId}`} className="skill-map__trail" data-trail={t.trailId} role="button" tabIndex={0} aria-label={textOf(trail.title, lang)} onClick={() => onOpen(t.trailId)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(t.trailId); } }}>
                <circle className="skill-map__root" cx={t.x} cy={t.y} r={MAP.trailR} />
                <text className="skill-map__root-title" x={t.x} y={t.y + 5} textAnchor="middle">
                  {textOf(trail.title, lang).slice(0, 3).toUpperCase()}
                </text>
                <text className="skill-map__trail-name" x={nx} y={ny} textAnchor={nameAnchor}>
                  {textOf(trail.title, lang)}
                  <tspan className="skill-map__trail-count"> {done}/{(trail.skills ?? []).length}</tspan>
                </text>
              </g>
            );
          })}
          {layout.branches.map((b) => {
            const trail = trailById.get(b.trailId)!;
            const branch = trail.skillBranches!.find((x) => x.id === b.branchId)!;
            const skills = (trail.skills ?? []).filter((s) => s.branch === b.branchId);
            const done = skills.filter((s) => doneOf(b.trailId).has(s.id)).length;
            const circ = 2 * Math.PI * MAP.branchR;
            const frac = skills.length === 0 ? 0 : done / skills.length;
            const isSelected = selected?.trailId === b.trailId && selected.branchId === b.branchId;
            const rad = (b.angle * Math.PI) / 180;
            // Rótulos alternados (um mais afastado) para não se empilharem no topo do leque.
            const gap = MAP.branchR + 8 + (branchIndex(b.trailId, b.branchId) % 2 === 1 ? 12 : 0);
            const lx = b.x + Math.cos(rad) * gap;
            const ly = b.y - Math.sin(rad) * gap;
            const anchor = Math.cos(rad) > 0.3 ? 'start' : Math.cos(rad) < -0.3 ? 'end' : 'middle';
            return (
              <g
                key={`b-${b.trailId}-${b.branchId}`}
                className={`skill-map__branch ${isSelected ? 'skill-map__branch--selected' : ''}`}
                data-trail={b.trailId}
                role="button"
                tabIndex={0}
                aria-label={`${textOf(trail.title, lang)} — ${textOf(branch.title, lang)}: ${done}/${skills.length}`}
                onMouseEnter={() => setSelected({ trailId: b.trailId, branchId: b.branchId })}
                onFocus={() => setSelected({ trailId: b.trailId, branchId: b.branchId })}
                onClick={() => {
                  setSelected({ trailId: b.trailId, branchId: b.branchId });
                  onOpen(b.trailId);
                }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(b.trailId); } }}
              >
                <title>{`${textOf(branch.title, lang)} — ${done}/${skills.length}`}</title>
                <circle className="skill-map__disc" cx={b.x} cy={b.y} r={MAP.branchR} />
                <circle className="skill-map__progress" cx={b.x} cy={b.y} r={MAP.branchR} strokeDasharray={`${circ * frac} ${circ}`} transform={`rotate(-90 ${b.x} ${b.y})`} />
                <text className="skill-map__label" x={lx} y={ly + 3} textAnchor={anchor}>
                  {short(textOf(branch.title, lang))}
                </text>
              </g>
            );
          })}
          <circle className="skill-map__hub" cx={MAP.hubX} cy={MAP.hubY} r={34} />
          <text className="skill-map__hub-number" x={MAP.hubX} y={MAP.hubY + 12} textAnchor="middle">
            {totals.done}
          </text>
        </svg>
      </div>
      <div className="skill-map__foot">
        <span className="skill-map__total">{c.pointsOf(totals.done, totals.total)}</span>
        <span className="skill-map__hint">{c.mapHint}</span>
      </div>
      {info && (
        <div className="skill-map__info" role="status">
          <h3 className="skill-map__info-title">{textOf(info.branch.title, lang)}</h3>
          <p className="skill-map__info-sub">
            {textOf(info.trail.title, lang)} · {c.pointsOf(info.done, info.total)}
          </p>
        </div>
      )}
    </section>
  );
}
