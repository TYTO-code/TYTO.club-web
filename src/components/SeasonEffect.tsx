import PetalEffect from './PetalEffect';
import SnowEffect from './SnowEffect';
import { getCurrentSeason } from '../utils/season';

/**
 * Efeito de partículas da estação: neve no inverno, pétalas na primavera. Verão e outono não têm
 * efeito (por enquanto) e não renderizam nada.
 */
export default function SeasonEffect() {
  const season = getCurrentSeason();
  if (season === 'inverno') return <SnowEffect />;
  if (season === 'primavera') return <PetalEffect />;
  return null;
}
