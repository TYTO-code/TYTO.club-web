import { Sparkles } from 'lucide-react';
import type { ProjectRoomContent, RecommendationCode } from '../../content/projectRoom';
import { fillTemplate, type Retrato } from '../../utils/projectRetrato';
import './RetratoAtena.css';

interface Props {
  retrato: Retrato;
  c: ProjectRoomContent;
}

/** Aba Atena: as recomendações do retrato, traduzidas. A Atena só sugere e avisa. */
export default function RetratoAtena({ retrato, c }: Props) {
  return (
    <div className="retrato-atena">
      <header className="retrato-atena__head">
        <Sparkles className="w-5 h-5 text-violet-300" />
        <div>
          <h3 className="retrato-atena__title">{c.atenaTitle}</h3>
          <p className="retrato-atena__hint">{c.atenaIntro}</p>
        </div>
      </header>

      {retrato.atena.length === 0 ? (
        <p className="retrato-atena__empty">{c.atenaEmpty}</p>
      ) : (
        <ul className="retrato-atena__list">
          {retrato.atena.map((r) => (
            <li key={r.id} className={`retrato-atena__item retrato-atena__item--${r.nivel}`}>
              <span className="retrato-atena__level">
                {c.levels[r.nivel]}
                {r.publico === 'lider' && <em> · {c.forLeader}</em>}
              </span>
              <p className="retrato-atena__text">
                {fillTemplate(c.recommendations[r.codigo as RecommendationCode] ?? r.codigo, r.dados)}
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="retrato-atena__hint">{c.atenaOnlySuggests}</p>
      <p className="retrato-atena__hint">{c.atenaChannels}</p>
    </div>
  );
}
