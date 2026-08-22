import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useSeasonTheme } from '../hooks/useSeasonTheme';
import { useActiveCommunityEvents } from '../hooks/useActiveCommunityEvents';
import { getEventThemeDef } from '../styles/events/registry';
import { SEASON_LABEL } from '../utils/season';

interface SeasonEventOverlayProps {
  userData: { countryCode?: string | null; polisId?: string | null } | null;
}

/**
 * Camada de tema ambiente — estação do ano (sempre ativa) + eventos da comunidade (Torneio de
 * Cibersegurança, Hackathon, e outros tipos futuros) em qualquer página, sem cada página precisar
 * saber disso. Fica fixa por cima de todo o conteúdo (`pointer-events: none`, então nunca atrapalha
 * clique em nada por baixo) — decorativa + um selo discreto avisando o que está ativo.
 */
export default function SeasonEventOverlay({ userData }: SeasonEventOverlayProps) {
  const season = useSeasonTheme();
  const activeEvents = useActiveCommunityEvents({
    countryCode: userData?.countryCode,
    polisId: userData?.polisId,
  });

  const activeEventClasses = activeEvents
    .map((event) => getEventThemeDef(event.type)?.className)
    .filter((className): className is string => Boolean(className));

  useEffect(() => {
    activeEventClasses.forEach((className) => document.body.classList.add(className));
    return () => {
      activeEventClasses.forEach((className) => document.body.classList.remove(className));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEventClasses.join(',')]);

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      {/* O `SnowEffect.tsx` (canvas) fica reservado só pras páginas de fora (Login, Hierarquia) e
          o Mercado — aqui, em toda página logada, todas as 4 estações usam a mesma textura leve em
          CSS puro (`.season-particles`), pra não pesar o app inteiro com o canvas. */}
      <div className="season-particles" />
      {activeEventClasses.map((className) => (
        <div key={className} className={`event-overlay ${className}`} />
      ))}

      {activeEvents.length > 0 && (
        <div className="fixed bottom-4 right-4 flex flex-col gap-1.5 items-end">
          {activeEvents.map((event) => (
            <span
              key={event.id}
              className="hud-corners-cyan flex items-center gap-1.5 bg-slate-950/90 border border-cyan-500/25 px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-cyan-300"
            >
              <Sparkles className="w-3 h-3" /> {event.name}
            </span>
          ))}
        </div>
      )}

      <span className="fixed bottom-4 left-4 text-[9px] font-mono uppercase tracking-widest text-slate-600">
        {SEASON_LABEL[season]}
      </span>
    </div>
  );
}
