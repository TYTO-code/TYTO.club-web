/**
 * Estação do ano — v1, Hemisfério Sul fixo pra todos os membros (decisão explícita do dono do
 * produto: plataforma em português, maioria provável de membros no Brasil; não varia por
 * país/Polis do usuário). Estações meteorológicas (não astronômicas): Verão Dez-Fev, Outono
 * Mar-Mai, Inverno Jun-Ago, Primavera Set-Nov.
 */
export type Season = 'verao' | 'outono' | 'inverno' | 'primavera';

const SEASON_BY_MONTH: Season[] = [
  'verao', // Jan (0)
  'verao', // Fev (1)
  'outono', // Mar (2)
  'outono', // Abr (3)
  'outono', // Mai (4)
  'inverno', // Jun (5)
  'inverno', // Jul (6)
  'inverno', // Ago (7)
  'primavera', // Set (8)
  'primavera', // Out (9)
  'primavera', // Nov (10)
  'verao', // Dez (11)
];

export function getCurrentSeason(date: Date = new Date()): Season {
  return SEASON_BY_MONTH[date.getMonth()];
}

export const SEASON_LABEL: Record<Season, string> = {
  verao: 'Verão',
  outono: 'Outono',
  inverno: 'Inverno',
  primavera: 'Primavera',
};

/**
 * Imagem de fundo por estação, usada na tela de login (`Login.tsx`). Só existe arte pronta pra
 * Verão e Inverno (`public/summer.png`/`public/winter.png`) — Outono e Primavera usam a imagem da
 * estação vizinha mais próxima (Outono → Inverno, Primavera → Verão) até existir arte própria,
 * em vez de deixar sem imagem nenhuma.
 */
const SEASON_BACKGROUND: Record<Season, string> = {
  verao: '/summer.png',
  outono: '/winter.png',
  inverno: '/winter.png',
  primavera: '/summer.png',
};

export function getSeasonBackground(date: Date = new Date()): string {
  return SEASON_BACKGROUND[getCurrentSeason(date)];
}
