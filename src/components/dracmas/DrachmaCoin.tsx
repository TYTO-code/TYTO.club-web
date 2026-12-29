import { useId } from 'react';
import './DrachmaCoin.css';

interface DrachmaCoinProps {
  /** Lado da moeda: número em px ("16") ou medida CSS ("1.1em"). Padrão 16. */
  size?: number | string;
  className?: string;
  /** Texto para leitores de tela; sem ele a moeda é decorativa (o valor ao lado já diz tudo). */
  title?: string;
}

/** Abaixo disso a moeda perde o serrilhado, o escovado e o relevo fino do símbolo, que só virariam ruído. */
const DETAIL_MIN_PX = 28;

/**
 * Moeda de ouro dos Dracmas: disco polido e levemente escovado, borda serrilhada e chanfrada, símbolo Ð em alto-relevo
 * (luz do topo esquerdo, sombra embaixo à direita) e um brilho especular. SVG puro, sem imagem: escala sem perder nitidez.
 * Em tamanho pequeno (< 28 px) usa a versão simplificada, mais legível ao lado de texto.
 */
export default function DrachmaCoin({ size = 16, className = '', title }: DrachmaCoinProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const px = typeof size === 'number' ? size : Number.parseFloat(size);
  const detailed = typeof size === 'number' || size.endsWith('px') ? px >= DETAIL_MIN_PX : false;
  const dimension = typeof size === 'number' ? `${size}px` : size;
  const id = (name: string) => `${name}-${uid}`;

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
        {/* Ouro do disco: claro no topo esquerdo, escuro embaixo à direita. */}
        <radialGradient id={id('body')} cx="32%" cy="28%" r="85%">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.3" stopColor="#f6c843" />
          <stop offset="0.65" stopColor="#d89a1d" />
          <stop offset="1" stopColor="#8a5410" />
        </radialGradient>
        {/* Aro chanfrado: a luz inverte entre a metade de cima e a de baixo. */}
        <linearGradient id={id('rim')} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor="#fff0a0" />
          <stop offset="0.45" stopColor="#d9a024" />
          <stop offset="1" stopColor="#6e410a" />
        </linearGradient>
        {/* Campo interno, côncavo: escuro em cima, claro embaixo (vira a luz do aro). */}
        <linearGradient id={id('field')} x1="0.2" y1="0.1" x2="0.8" y2="0.95">
          <stop offset="0" stopColor="#c68a17" />
          <stop offset="0.55" stopColor="#f0bb38" />
          <stop offset="1" stopColor="#ffe48a" />
        </linearGradient>
        <linearGradient id={id('glyph')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#fff6c4" />
          <stop offset="0.5" stopColor="#f2c445" />
          <stop offset="1" stopColor="#b87a14" />
        </linearGradient>
        <radialGradient id={id('shine')} cx="0.3" cy="0.25" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {detailed && (
          <filter id={id('brush')} x="0" y="0" width="100%" height="100%">
            {/* Escovado: ruído esticado na horizontal vira riscos finos, misturados com leveza. */}
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.9" numOctaves="2" seed="4" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.04  0 0 0 0.55 -0.12" result="streaks" />
            <feComposite in="streaks" in2="SourceGraphic" operator="in" />
          </filter>
        )}
        <clipPath id={id('clip')}>
          <circle cx="32" cy="32" r="23.5" />
        </clipPath>
      </defs>

      {/* Borda externa: serrilhada nos tamanhos grandes, lisa nos pequenos. */}
      <circle cx="32" cy="32" r="30.5" fill={`url(#${id('rim')})`} />
      {detailed && (
        <circle cx="32" cy="32" r="29.4" fill="none" stroke="#7a4a0c" strokeWidth="2.2" strokeDasharray="1.35 1.35" opacity="0.7" />
      )}
      <circle cx="32" cy="32" r="28" fill="none" stroke="#fff3b0" strokeOpacity="0.55" strokeWidth="0.8" />
      <circle cx="32" cy="32" r="26.6" fill={`url(#${id('body')})`} />
      <circle cx="32" cy="32" r="26.6" fill="none" stroke="#6e410a" strokeOpacity="0.55" strokeWidth="1" />

      {/* Campo central rebaixado. */}
      <circle cx="32" cy="32" r="23.5" fill={`url(#${id('field')})`} />
      {detailed && (
        <g clipPath={`url(#${id('clip')})`}>
          <rect x="8" y="8" width="48" height="48" fill="#fff" filter={`url(#${id('brush')})`} />
        </g>
      )}
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#fff0a0" strokeOpacity="0.7" strokeWidth="0.9" transform="rotate(180 32 32)" strokeDasharray="36 200" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#6e410a" strokeOpacity="0.6" strokeWidth="1" strokeDasharray="36 200" />

      {/* Símbolo Ð em alto-relevo: sombra, realce e face. */}
      <g className="drachma-coin__glyph" textAnchor="middle" fontSize="33" fontWeight="800" fontFamily="inherit">
        <text x="33" y="43.6" fill="#5b3406" opacity={detailed ? 0.8 : 0.65}>Ð</text>
        {detailed && (
          <text x="31.2" y="41.8" fill="#fff6c4" opacity="0.9">Ð</text>
        )}
        <text x="32" y="42.7" fill={`url(#${id('glyph')})`} stroke="#8a5410" strokeWidth={detailed ? 0.5 : 0.35}>Ð</text>
      </g>

      {/* Brilho especular. */}
      <ellipse cx="22" cy="19" rx="13" ry="8" fill={`url(#${id('shine')})`} transform="rotate(-32 22 19)" />
    </svg>
  );
}
