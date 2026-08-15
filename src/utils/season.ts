export type Season = 'summer' | 'autumn' | 'winter' | 'spring';

const SEASON_BACKGROUNDS: Record<Season, string> = {
  summer: '/summer.png',
  autumn: '/octum.png',
  winter: '/winter.png',
  spring: '/summer.png', // ainda não há imagem própria de primavera
};

// Estações meteorológicas do Hemisfério Sul (Brasil)
export function getCurrentSeason(date: Date = new Date()): Season {
  const month = date.getMonth(); // 0 (jan) - 11 (dez)

  if (month === 11 || month === 0 || month === 1) return 'summer'; // dez-fev
  if (month >= 2 && month <= 4) return 'autumn'; // mar-mai
  if (month >= 5 && month <= 7) return 'winter'; // jun-ago
  return 'spring'; // set-nov
}

export function getSeasonBackground(date: Date = new Date()): string {
  return SEASON_BACKGROUNDS[getCurrentSeason(date)];
}
