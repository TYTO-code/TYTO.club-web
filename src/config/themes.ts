export type ThemeId = 'command' | 'cyberpunk' | 'halftone' | 'medieval' | 'space';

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
  /** Valores em Dracmas (saldo, Ð, Pote, extrato): fonte display com algarismos de largura fixa. */
  dracma: string;
}

/** Textura/padrão de fundo do tema — `backgroundImage: 'none'` pra um tema sem padrão. */
export interface ThemePatternTokens {
  backgroundImage: string;
  backgroundSize: string;
  /** Opcional — padrão `0 0`. Papéis de parede (`cover`) usam `center`. */
  backgroundPosition?: string;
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
/** Oxanium: futurista, algarismos já de largura fixa e com o glifo Ð (Orbitron não tem). */
const DRACMA_STACK = "'Oxanium', " + MONO_STACK;

const NO_PATTERN: ThemePatternTokens = {
  backgroundImage: 'none',
  backgroundSize: 'auto',
  opacity: '0',
};

/**
 * Command — estilo principal: cockpit de mecha. Fundo apenas escuro (grafite neutro, sem
 * violeta nem azul), violeta elétrico nos acentos, metal escovado nos painéis de destaque e
 * verde/âmbar/rosa só como cor de estado.
 */
const COMMAND: ThemeDefinition = {
  id: 'command',
  name: 'Command',
  description: 'Cockpit de mecha — fundo grafite escuro, violeta elétrico, painéis de metal e HUD.',
  status: 'ready',
  colors: {
    background: '10 10 12', // #0a0a0c
    surface: '21 21 23', // #151517
    border: '255 255 255', // sempre usado com opacidade baixa
    textPrimary: '244 244 246',
    textSecondary: '203 205 212',
    textMuted: '120 122 132',
    accent: '140 4 236', // #8C04EC — violeta da identidade TYTO.CODE
    accentSecondary: '168 85 247', // #a855f7
    onAccent: '255 255 255',
    success: '34 197 94',
    warning: '245 158 11',
    danger: '244 63 94',
    info: '168 85 247',
  },
  fonts: {
    sans: SANS_STACK,
    heading: "'Chakra Petch', " + SANS_STACK,
    mono: MONO_STACK,
    dracma: DRACMA_STACK,
  },
  pattern: NO_PATTERN,
};

/**
 * Visual cyberpunk anterior (ciano/violeta sobre azul-marinho) — captura exatamente o visual cyberpunk atual do app (ver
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
    background: '2 6 23', // #0a0a0c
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
    dracma: DRACMA_STACK,
  },
  pattern: NO_PATTERN,
};

/**
 * Rascunhos — estrutura de tokens completa e válida, paleta inicial só pra
 * o seletor em /dev-tools já mostrar algo diferente entre temas. Arte e
 * paleta definitivas ficam para quando entrarmos no design de cada um.
 */
/**
 * Halftone Dots — paleta definitiva: preto e branco puros (grayscale, sem
 * matiz nenhum — ver spec completa do pedido). Nada de cor; hierarquia de
 * texto vem só de tons de cinza (ainda "preto e branco", não cor) e de
 * densidade de ponto. A imagem/textura de halftone "de verdade" (dots com
 * raio variável por luminância, formação/dissolução/distorção) é o motor
 * em src/components/halftone/ — este `pattern` aqui é só a textura de
 * fundo ambiente usada em superfícies comuns.
 */
const HALFTONE_DOTS: ThemeDefinition = {
  id: 'halftone',
  name: 'Halftone Dots',
  description: 'Preto e branco puro — tipografia editorial futurista, imagens inteiramente compostas por pontos de meio-tom.',
  status: 'draft',
  colors: {
    background: '0 0 0',
    surface: '0 0 0',
    border: '255 255 255',
    textPrimary: '255 255 255',
    textSecondary: '214 214 214',
    textMuted: '138 138 138',
    accent: '255 255 255',
    accentSecondary: '200 200 200',
    onAccent: '0 0 0',
    success: '255 255 255',
    warning: '190 190 190',
    danger: '120 120 120',
    info: '214 214 214',
  },
  fonts: {
    sans: SANS_STACK,
    heading: SANS_STACK,
    mono: MONO_STACK,
    dracma: DRACMA_STACK,
  },
  pattern: {
    backgroundImage: 'radial-gradient(rgb(255 255 255 / 1) 1.5px, transparent 1.5px)',
    backgroundSize: '18px 18px',
    opacity: '0.14',
  },
};

/**
 * Medieval — arte vinda do projeto Castle Collis Angelus (do próprio Dayvid):
 * papel de parede do salão do castelo à luz de tochas e botões de pedra com
 * friso de bronze (src/components/medieval/, CSS .medieval-btn* em index.css).
 * A imagem é escurecida por um gradiente no próprio `pattern` para o texto
 * continuar legível por cima. Nas telas, a paleta do Tailwind (slate, cyan, violet,
 * white...) vira madeira/pergaminho/bronze/vinho pelas variáveis de
 * src/config/themePalettes.ts, e o salão do castelo + títulos em Cinzel entram
 * pelo bloco "Tema Medieval nas telas" de src/styles/base.scss. Vitrine dos
 * componentes próprios (botão de pedra): /medieval-lab.
 */
const MEDIEVAL: ThemeDefinition = {
  id: 'medieval',
  name: 'Medieval',
  description: 'Salão de castelo à luz de tochas, botões de pedra com friso de bronze, títulos em Cinzel.',
  status: 'ready',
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
    // No salão do castelo o valor vira moeda cunhada, não painel de nave.
    dracma: "'Cinzel', Georgia, 'Times New Roman', serif",
  },
  pattern: {
    backgroundImage:
      "linear-gradient(rgb(23 16 11 / 0.35), rgb(23 16 11 / 0.85)), url('/themes/medieval/salao-do-castelo.webp')",
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    opacity: '1',
  },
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
    dracma: DRACMA_STACK,
  },
  pattern: {
    backgroundImage: "url('/grid.svg')",
    backgroundSize: 'auto',
    opacity: '0.2',
  },
};

export const THEMES: ThemeDefinition[] = [COMMAND, CYBERPUNK, HALFTONE_DOTS, MEDIEVAL, SPACE];

export const DEFAULT_THEME_ID: ThemeId = 'command';

export function getTheme(id: ThemeId): ThemeDefinition {
  return THEMES.find((theme) => theme.id === id) ?? CYBERPUNK;
}
