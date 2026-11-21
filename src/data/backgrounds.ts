/*
 * Galeria de planos de fundo que o membro escolhe em /configuracoes. Só imagens publicadas pelo
 * próprio site: a conta guarda o id (via TYTO.club-API, `PUT /api/users/me/background`), nunca uma URL.
 * Os ids têm cópia na API (`src/domain/userBackground.ts`): id novo entra nos dois, senão a API recusa.
 * Miniaturas (320px) em `public/backgrounds/thumbs/`, para a galeria não baixar as imagens grandes.
 */

export const BACKGROUND_GALLERY_IDS = [
  'estacao',
  'verao',
  'outono',
  'inverno',
  'primavera',
  'sala-engenharia',
  'sala-reuniao',
  'octum',
  'salao-castelo',
] as const;
export type BackgroundGalleryId = (typeof BACKGROUND_GALLERY_IDS)[number];

export interface BackgroundGalleryItem {
  id: BackgroundGalleryId;
  name: string;
  /** Imagem em tela cheia. `null` = resolvida na hora (estação do ano). */
  image: string | null;
  thumb: string | null;
}

export const BACKGROUND_GALLERY: readonly BackgroundGalleryItem[] = [
  { id: 'estacao', name: 'Estação do ano', image: null, thumb: null },
  { id: 'verao', name: 'Verão', image: '/summer.webp', thumb: '/backgrounds/thumbs/verao.webp' },
  { id: 'outono', name: 'Outono', image: '/outono.webp', thumb: '/backgrounds/thumbs/outono.webp' },
  { id: 'inverno', name: 'Inverno', image: '/winter.webp', thumb: '/backgrounds/thumbs/inverno.webp' },
  { id: 'primavera', name: 'Primavera', image: '/spring.webp', thumb: '/backgrounds/thumbs/primavera.webp' },
  { id: 'sala-engenharia', name: 'Sala de engenharia', image: '/engnierRoom.webp', thumb: '/backgrounds/thumbs/sala-engenharia.webp' },
  { id: 'sala-reuniao', name: 'Sala de reunião', image: '/meetRoom.webp', thumb: '/backgrounds/thumbs/sala-reuniao.webp' },
  { id: 'octum', name: 'Octum', image: '/octum.webp', thumb: '/backgrounds/thumbs/octum.webp' },
  {
    id: 'salao-castelo',
    name: 'Salão do castelo',
    image: '/themes/medieval/salao-do-castelo.webp',
    thumb: '/backgrounds/thumbs/salao-castelo.webp',
  },
];

/** Cores prontas ao lado do seletor livre (todas escuras, para o texto claro continuar legível). */
export const BACKGROUND_COLOR_PRESETS = ['#020617', '#0b0b12', '#1e1b4b', '#052e2b', '#3b0a1e', '#1c1917'] as const;
