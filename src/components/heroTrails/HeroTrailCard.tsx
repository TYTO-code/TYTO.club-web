import type { HeroLang, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { textOf, trailPercent } from '../../utils/heroTrails';
import './HeroTrailCard.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  onOpen: () => void;
}

/** Cartão de uma trilha: nome, etapa atual e barra de itens marcados. */
export default function HeroTrailCard({ trail, progress, lang, onOpen }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const approved = progress?.approvedStages ?? 0;
  const current = trail.stages[Math.min(approved, trail.stages.length - 1)];
  const percent = trailPercent(trail, progress);
  return (
    <button type="button" className="hero-trail-card" onClick={onOpen} data-tutorial={`hero-trail-${trail.id}`}>
      <div className="hero-trail-card__head">
        <span className="hero-trail-card__title">{textOf(trail.title, lang)}</span>
        <span className="hero-trail-card__stage">
          {approved >= trail.stages.length ? c.status.approved : textOf(current?.title, lang)}
        </span>
      </div>
      <p className="hero-trail-card__desc">{textOf(trail.description, lang)}</p>
      <div className="hero-trail-card__bar" aria-hidden="true">
        <div className="hero-trail-card__fill" style={{ width: `${percent}%` }} />
      </div>
      <div className="hero-trail-card__meta">
        <span>{c.stagesDone(approved, trail.stages.length)}</span>
        <span>{c.itemsDone(percent)}</span>
      </div>
    </button>
  );
}
