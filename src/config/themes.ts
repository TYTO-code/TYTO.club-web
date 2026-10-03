export type ThemeId = 'cyberpunk' | 'halftone' | 'medieval' | 'space';

/**
 * Paleta de cada tema. Cada valor é um triplet "R G B" (sem vírgulas, sem
 * `rgb()`) — é o formato que o Tailwind espera para o padrão
 * `rgb(var(--x) / <alpha-value>)`, que permite usar opacidade nas classes
 * (`bg-surface/40`, `border-border/10`...) exatamente como o app já faz hoje
 * com `bg-white/5`, `bg-slate-900/40` etc., só que a cor de base passa a vir
 * do tema ativo em vez de estar hardcoded em cada componente.
 */
export interface ThemeColorTokens {
  background: string;
  surface: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  /** Cor de destaque principal — botões primários, links ativos, glow. */
  accent: string;
  /** Segunda cor de destaque — usada em gradientes com `accent` e em seções secundárias. */
  accentSecondary: string;
  /** Texto legível em cima de `accent`/`accentSecondary` (ex. texto de botão). */
  onAccent: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

export interface ThemeFontTokens {
  sans: string;
  heading: string;
  mono: string;
}

/** Textura/padrão de fundo do tema — `backgroundImage: 'none'` pra um tema sem padrão. */
export interface ThemePatternTokens {
  backgroundImage: string;
  backgroundSize: string;
  opacity: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  /** 'ready': pode virar o tema ativo do app hoje. 'draft': registro criado
   * (estrutura de tokens válida) mas a paleta/arte ainda não foi desenhada —
   * aparece no seletor marcado como rascunho, usável pra testar a troca de
   * tema, não como produto final. */
  status: 'ready' | 'draft';
  colors: ThemeColorTokens;
  fonts: ThemeFontTokens;
  pattern: ThemePatternTokens;
}

const SANS_STACK =
  "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO_STACK =
  "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";

const NO_PATTERN: ThemePatternTokens = {
  backgroundImage: 'none',
  backgroundSize: 'auto',
  opacity: '0',
};

/**
 * Tema padrão — captura exatamente o visual cyberpunk atual do app (ver
 * CLAUDE.md, "Visual style"). Enquanto nenhum componente for migrado pros
 * tokens semânticos (`bg-surface`, `text-foreground-muted`...), isto é só a
 * fonte da verdade pra esses valores; o app continua renderizando igual,
 * com as cores hardcoded de sempre, até cada tela ser migrada.
 */
const CYBERPUNK: ThemeDefinition = {
  id: 'cyberpunk',
  name: 'Cyberpunk',
  description: 'O visual atual da TYTO — fundo quase-preto, cards translúcidos, destaque ciano/violeta.',
  status: 'ready',
  colors: {
    background: '2 6 23', // #020617
    surface: '15 23 42', // slate-900, usado hoje como bg-slate-900/40 etc.
    border: '255 255 255', // sempre usado com opacidade baixa: border-white/10, /5
    textPrimary: '255 255 255',
    textSecondary: '203 213 225', // slate-300
    textMuted: '100 116 139', // slate-500
    accent: '6 182 212', // cyan-500
    accentSecondary: '139 92 246', // violet-500
    onAccent: '255 255 255',
    success: '16 185 129', // emerald-500
    warning: '245 158 11', // amber-500
    danger: '244 63 94', // rose-500
    info: '6 182 212',
  },
  fonts: {
    sans: SANS_STACK,
    heading: SANS_STACK,
    mono: MONO_STACK,
  },
  pattern: NO_PATTERN,
};

/**
 * Rascunhos — estrutura de tokens completa e válida, paleta inicial só pra
 * o seletor em /dev-tools já mostrar algo diferente entre temas. Arte e
 * paleta definitivas ficam para quando entrarmos no design de cada um.
 */
const HALFTONE_DOTS: ThemeDefinition = {
  id: 'halftone',
  name: 'Halftone Dots',
  description: 'Rascunho — padrão de pontos (meio-tom), estética de impressão/quadrinho.',
  status: 'draft',
  colors: {
    background: '10 10 12',
    surface: '24 24 27', // zinc-900
    border: '255 255 255',
    textPrimary: '255 255 255',
    textSecondary: '212 212 216', // zinc-300
    textMuted: '113 113 122', // zinc-500
    accent: '236 72 153', // pink-500
    accentSecondary: '250 204 21', // yellow-400
    onAccent: '10 10 12',
    success: '16 185 129',
    warning: '245 158 11',
    danger: '244 63 94',
    info: '236 72 153',
  },
  fonts: {
    sans: SANS_STACK,
    heading: SANS_STACK,
    mono: MONO_STACK,
  },
  pattern: {
    backgroundImage: 'radial-gradient(rgb(255 255 255 / 1) 1px, transparent 1px)',
    backgroundSize: '14px 14px',
    opacity: '0.08',
  },
};

const MEDIEVAL: ThemeDefinition = {
  id: 'medieval',
  name: 'Medieval',
  description: 'Rascunho — paleta quente (âmbar/bronze sobre marrom escuro), clima de pergaminho e forja.',
  status: 'draft',
  colors: {
    background: '23 16 11', // marrom quase-preto
    surface: '41 29 20',
    border: '217 160 102', // bronze claro, usado com opacidade baixa
    textPrimary: '245 232 215',
    textSecondary: '214 189 158',
    textMuted: '140 116 92',
    accent: '191 134 55', // bronze/âmbar
    accentSecondary: '139 36 36', // vermelho vinho
    onAccent: '23 16 11',
    success: '101 130 66',
    warning: '191 134 55',
    danger: '139 36 36',
    info: '150 115 60',
  },
  fonts: {
    sans: SANS_STACK,
    heading: "'Cinzel', Georgia, 'Times New Roman', serif",
    mono: MONO_STACK,
  },
  pattern: NO_PATTERN,
};

const SPACE: ThemeDefinition = {
  id: 'space',
  name: 'Space',
  description: 'Rascunho — azul-marinho profundo, destaque índigo/ciano, grade estelar.',
  status: 'draft',
  colors: {
    background: '3 7 18', // slate-950
    surface: '15 23 42',
    border: '255 255 255',
    textPrimary: '241 245 249',
    textSecondary: '186 196 216',
    textMuted: '100 116 139',
    accent: '99 102 241', // indigo-500
    accentSecondary: '34 211 238', // cyan-400
    onAccent: '255 255 255',
    success: '16 185 129',
    warning: '245 158 11',
    danger: '244 63 94',
    info: '99 102 241',
  },
  fonts: {
    sans: SANS_STACK,
    heading: SANS_STACK,
    mono: MONO_STACK,
  },
  pattern: {
    backgroundImage: "url('/grid.svg')",
    backgroundSize: 'auto',
    opacity: '0.2',
  },
};

export const THEMES: ThemeDefinition[] = [CYBERPUNK, HALFTONE_DOTS, MEDIEVAL, SPACE];

export const DEFAULT_THEME_ID: ThemeId = 'cyberpunk';

export function getTheme(id: ThemeId): ThemeDefinition {
  return THEMES.find((theme) => theme.id === id) ?? CYBERPUNK;
}
