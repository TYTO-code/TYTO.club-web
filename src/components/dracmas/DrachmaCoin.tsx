import { useId } from 'react';
import './DrachmaCoin.css';
import coin96 from '../../assets/dracma/moeda-96.webp';
import coin192 from '../../assets/dracma/moeda-192.webp';

interface DrachmaCoinProps {
  /** Lado da moeda: número em px ("16") ou medida CSS ("1.1em"). Padrão 16. */
  size?: number | string;
  className?: string;
  /** Texto para leitores de tela; sem ele a moeda é decorativa (o valor ao lado já diz tudo). */
  title?: string;
}

/** Níveis de detalhe: o relevo fino só aparece quando há pixels para mostrá-lo. */
export const DETAIL_MEDIUM_PX = 28;
export const DETAIL_LARGE_PX = 40;

type Level = 'tiny' | 'medium' | 'large';

export function coinLevel(size: number | string): Level {
  const px = typeof size === 'number' ? size : size.endsWith('px') ? Number.parseFloat(size) : 0;
  if (px >= DETAIL_LARGE_PX) return 'large';
  if (px >= DETAIL_MEDIUM_PX) return 'medium';
  return 'tiny';
}

/**
 * Moeda de ouro dos Dracmas, no estilo da referência aprovada (29/12/2026): disco de ouro acetinado, borda estriada,
 * faixa de grega (meandro) em relevo e o símbolo Ð gravado no centro, luz do topo esquerdo.
 * Três níveis: grande (≥ 40 px) usa a própria arte da referência em WebP transparente (5 KB + 14 KB); médio (28–39 px) e pequeno
 * (< 28 px) são SVG desenhado no código, com aro liso duplo no médio e só disco e símbolo no pequeno (legível ao lado de texto).
 */
export default function DrachmaCoin({ size = 16, className = '', title }: DrachmaCoinProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const level = coinLevel(size);
  const dimension = typeof size === 'number' ? `${size}px` : size;
  const id = (name: string) => `${name}-${uid}`;
  if (level === 'large') {
    // Tamanho grande: a arte de referência (ouro com grega), WebP transparente de 96 px e 192 px (telas densas).
    return (
      <img
        className={`drachma-coin drachma-coin--image ${className}`.trim()}
        src={coin96}
        srcSet={`${coin96} 96w, ${coin192} 192w`}
        sizes={dimension}
        width={dimension}
        height={dimension}
        alt={title ?? ''}
        aria-hidden={title ? undefined : true}
        decoding="async"
        draggable={false}
      />
    );
  }

  const detailed = level !== 'tiny';
  const serif = level !== 'tiny';

  return (
    <svg
      className={`drachma-coin${detailed ? '' : ' drachma-coin--small'} ${className}`.trim()}
      width={dimension}
      height={dimension}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <defs>
        <radialGradient id={id('body')} cx="32%" cy="28%" r="85%">
          <stop offset="0" stopColor="#ffeaa0" />
          <stop offset="0.35" stopColor="#f0c04a" />
          <stop offset="0.7" stopColor="#d8a02a" />
          <stop offset="1" stopColor="#94601a" />
        </radialGradient>
        <linearGradient id={id('rim')} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor="#ffeeaa" />
          <stop offset="0.45" stopColor="#d9a52c" />
          <stop offset="1" stopColor="#6e4510" />
        </linearGradient>
        <linearGradient id={id('field')} x1="0.2" y1="0.1" x2="0.8" y2="0.95">
          <stop offset="0" stopColor="#d9a52c" />
          <stop offset="0.55" stopColor="#efc454" />
          <stop offset="1" stopColor="#f8dd8c" />
        </linearGradient>
        <linearGradient id={id('glyph')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.5" stopColor="#efc454" />
          <stop offset="1" stopColor="#b98318" />
        </linearGradient>
        <radialGradient id={id('shine')} cx="0.3" cy="0.25" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Borda estriada (serrilha fina) e chanfro externo. */}
      <circle cx="32" cy="32" r="30.5" fill={`url(#${id('rim')})`} />
      {detailed && (
        <circle
          cx="32"
          cy="32"
          r="29.5"
          fill="none"
          stroke="#6e4510"
          strokeWidth="2"
          strokeDasharray="1.4 1.4"
          opacity="0.7"
        />
      )}
      <circle cx="32" cy="32" r="28" fill="none" stroke="#ffeeaa" strokeOpacity="0.55" strokeWidth="0.8" />
      <circle cx="32" cy="32" r="26.8" fill={`url(#${id('body')})`} />
      <circle cx="32" cy="32" r="26.8" fill="none" stroke="#6e4510" strokeOpacity="0.5" strokeWidth="0.9" />

      {/* Aro duplo liso (tamanho médio). */}
      {level === 'medium' && (
        <g fill="none">
          <circle cx="32" cy="32" r="23.8" stroke="#fff0b0" strokeOpacity="0.7" strokeWidth="0.8" />
          <circle cx="32" cy="32" r="22.6" stroke="#6e4510" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2.2 1.6" />
        </g>
      )}

      {/* Campo central. */}
      <circle cx={32} cy={32} r={22} fill={`url(#${id('field')})`} />

      {/* Símbolo Ð em relevo: sombra, realce e face. */}
      <g
        className="drachma-coin__glyph"
        textAnchor="middle"
        fontSize={31}
        fontWeight="800"
        fontFamily={serif ? "'Cinzel', Georgia, 'Times New Roman', serif" : undefined}
      >
        <text x="33" y={43.4} fill="#5b3406" opacity={detailed ? 0.8 : 0.65}>Ð</text>
        {detailed && <text x="31.3" y={41.7} fill="#fff6c4" opacity="0.9">Ð</text>}
        <text
          x="32"
          y={42.5}
          fill={`url(#${id('glyph')})`}
          stroke="#8a5410"
          strokeWidth={detailed ? 0.45 : 0.35}
        >
          Ð
        </text>
      </g>

      {/* Brilho especular. */}
      <ellipse cx="22" cy="19" rx="13" ry="8" fill={`url(#${id('shine')})`} transform="rotate(-32 22 19)" />
    </svg>
  );
}
