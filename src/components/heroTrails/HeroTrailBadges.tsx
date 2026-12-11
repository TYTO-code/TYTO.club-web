import { useEffect, useState } from 'react';
import type { HeroTrailPublic } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { getMemberHeroTrails } from '../../services/heroTrailService';
import { useTranslation } from '../../hooks/useTranslation';
import { textOf } from '../../utils/heroTrails';
import './HeroTrailBadges.css';


/** Trilhas em que o membro tem etapa confirmada ("Web 2/5"). Falha da API só esconde a seção. */
export default function HeroTrailBadges({ uid }: { uid: string }) {
  const { locale } = useTranslation();
  const c = HERO_TRAILS_CONTENT[locale];
  const [progress, setProgress] = useState<HeroTrailPublic[] | null>(null);

  useEffect(() => {
    let alive = true;
    getMemberHeroTrails(uid)
      .then((data) => alive && setProgress(data.progress))
      .catch(() => alive && setProgress(null));
    return () => {
      alive = false;
    };
  }, [uid]);

  if (!progress) return null;
  const started = progress.filter((p) => p.approvedStages > 0);
  return (
    <div className="hero-trail-badges">
      <span className="hero-trail-badges__title">{c.memberTrailsTitle}</span>
      {started.length === 0 ? (
        <span className="hero-trail-badges__empty">{c.memberTrailsEmpty}</span>
      ) : (
        <div className="hero-trail-badges__list">
          {started.map((p) => (
            <span key={p.trailId} className="hero-trail-badges__chip">
              {textOf(p.title, locale) || p.trailId} {p.approvedStages}/{p.totalStages}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
