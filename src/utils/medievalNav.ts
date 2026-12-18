/**
 * Estilo da barra do topo (Navbar) no Tema Medieval. O membro escolhe em /configuracoes; a escolha
 * fica só no navegador (como o tema) e vira `data-medieval-nav` no <html>, lido por
 * `src/components/navbars.css`. Fora do Tema Medieval não muda nada.
 */
export const MEDIEVAL_NAV_STYLES = ['madeira', 'ferro', 'estandarte'] as const;

export type MedievalNavStyle = (typeof MEDIEVAL_NAV_STYLES)[number];

export const DEFAULT_MEDIEVAL_NAV: MedievalNavStyle = 'madeira';

export const MEDIEVAL_NAV_OPTIONS: { id: MedievalNavStyle; name: string; description: string }[] = [
  { id: 'madeira', name: 'Madeira', description: 'A barra de madeira escura de sempre.' },
  {
    id: 'ferro',
    name: 'Ferro forjado',
    description: 'Ferro preto fosco com rebites; a página aberta brilha como brasa.',
  },
  {
    id: 'estandarte',
    name: 'Brasão e estandarte',
    description: 'Barra de pedra; a página aberta vira um estandarte com o brasão da TYTO.',
  },
];

/** Valor salvo (localStorage) → estilo válido; qualquer outra coisa volta ao padrão. */
export function parseMedievalNavStyle(value: unknown): MedievalNavStyle {
  return MEDIEVAL_NAV_STYLES.includes(value as MedievalNavStyle) ? (value as MedievalNavStyle) : DEFAULT_MEDIEVAL_NAV;
}

/**
 * O link da Navbar aponta para a página aberta? Ignora `#` e `?` do link; "/" só vale na raiz;
 * os outros também valem nas subpáginas (`/missions` acende em `/missions/123`). Link externo nunca.
 */
export function isActiveNavPath(href: string, pathname: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const base = href.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const path = pathname.replace(/\/+$/, '') || '/';
  if (base === '/') return path === '/';
  return path === base || path.startsWith(`${base}/`);
}
