import { useEffect, useState } from 'react';
import { Loader2, Map as MapIcon } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import HeroTrailCard from '../components/heroTrails/HeroTrailCard';
import SkillMap from '../components/heroTrails/SkillMap';
import HeroTrailDetail from '../components/heroTrails/HeroTrailDetail';
import { HERO_TRAILS_CONTENT } from '../content/heroTrails';
import { useTranslation } from '../hooks/useTranslation';
import { getMyHeroTrails } from '../services/heroTrailService';
import type { HeroTrailProgress, HeroTrailsMine } from '../types/heroTrails';
import './HeroTrails.css';

/**
 * Trilhas do herói por área. Catálogo e progresso vêm da TYTO.club-API (`/api/hero-trails`): o membro
 * marca os itens da etapa aberta e a conclui; evidência é opcional e ninguém precisa validar.
 */
export default function HeroTrailsPage() {
  const { locale } = useTranslation();
  const c = HERO_TRAILS_CONTENT[locale];
  const [data, setData] = useState<HeroTrailsMine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openTrail, setOpenTrail] = useState<string | null>(null);
  const [openView, setOpenView] = useState<'journey' | 'skills'>('journey');

  useEffect(() => {
    getMyHeroTrails()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : c.loadError));
  }, [c.loadError]);

  function updateProgress(next: HeroTrailProgress) {
    setData((current) =>
      current
        ? { ...current, progress: current.progress.map((p) => (p.trailId === next.trailId ? next : p)) }
        : current
    );
  }

  const selected = data?.trails.find((t) => t.id === openTrail) ?? null;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="bg-grid-fade" />
      <Navbars />
      <main className="container mx-auto px-4 py-12">
        <div className="hero-trails-page__head">
          <MapIcon className="w-7 h-7 text-cyan-400" />
          <h1 className="hero-trails-page__title">{c.title}</h1>
        </div>
        <p className="hero-trails-page__lead">{c.lead}</p>
        <p className="hero-trails-page__note">{c.noRewardNote}</p>

        {!data && !error && (
          <p className="hero-trails-page__status">
            <Loader2 size={16} className="animate-spin" /> {c.loading}
          </p>
        )}
        {error && <p className="hero-trails-page__error">{error}</p>}

        {data && selected && (
          <HeroTrailDetail
            key={`${selected.id}-${openView}`}
            initialView={openView}
            trail={selected}
            progress={data.progress.find((p) => p.trailId === selected.id)}
            lang={locale}
            onBack={() => setOpenTrail(null)}
            onProgress={updateProgress}
          />
        )}

        {data && !selected && (
          <SkillMap
            trails={data.trails}
            progress={data.progress}
            lang={locale}
            onOpen={(id) => {
              setOpenView('skills');
              setOpenTrail(id);
            }}
          />
        )}

        {data && !selected && (
          <div className="hero-trails-page__grid">
            {data.trails.map((trail) => (
              <HeroTrailCard
                key={trail.id}
                trail={trail}
                progress={data.progress.find((p) => p.trailId === trail.id)}
                lang={locale}
                onOpen={() => {
                  setOpenView('journey');
                  setOpenTrail(trail.id);
                }}
              />
            ))}
          </div>
        )}

      </main>
    </div>
  );
}
