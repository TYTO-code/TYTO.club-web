import { useEffect } from 'react';
import { getCurrentSeason, type Season } from '../utils/season';

const SEASON_CLASSES: Record<Season, string> = {
  verao: 'theme-season-verao',
  outono: 'theme-season-outono',
  inverno: 'theme-season-inverno',
  primavera: 'theme-season-primavera',
};

/** Aplica a classe da estação atual (`src/styles/seasons/`) no `<body>`, sozinho, em qualquer página. */
export function useSeasonTheme(): Season {
  const season = getCurrentSeason();

  useEffect(() => {
    const className = SEASON_CLASSES[season];
    document.body.classList.add(className);
    return () => {
      document.body.classList.remove(className);
    };
  }, [season]);

  return season;
}
