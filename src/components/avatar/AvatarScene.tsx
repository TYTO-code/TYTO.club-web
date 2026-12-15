import { useId } from 'react';

interface AvatarSceneProps {
  /** viewBox do avatar (`x y w h`): o cenário cobre exatamente essa área. */
  viewBox: string;
}

/** Pétalas fixas (posição, atraso e duração): o mesmo cenário em todo lugar, sem aleatório no render. */
const PETALS = [
  [40, 0, 11], [95, 3.5, 13], [150, 7, 10], [210, 1.5, 12], [265, 5, 14],
  [320, 2.5, 11], [370, 6, 13], [70, 8.5, 12], [240, 9.5, 10], [345, 10.5, 14],
] as const;

const ARCHES = [0, 1, 2, 3, 4];

/**
 * Fórum da TYTO atrás do personagem: céu, torres ao longe, arco do triunfo, Coliseu com os
 * estandartes da coruja, cerejeiras, uma nave passando e pétalas caindo. Puro SVG, desenhado num
 * quadro 400 × 800 e esticado (`slice`) para cobrir o enquadramento. O movimento é só CSS
 * (`avatar-petal`, `avatar-ship` em `base.scss`) e para com `prefers-reduced-motion`.
 */
export default function AvatarScene({ viewBox }: AvatarSceneProps) {
  const id = useId().replace(/:/g, '');
  const [x, y, w, h] = viewBox.split(' ').map(Number);

  return (
    <svg x={x} y={y} width={w} height={h} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d4ed8" />
          <stop offset="0.55" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#dbeafe" />
        </linearGradient>
        <linearGradient id={`${id}stone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5ead7" />
          <stop offset="1" stopColor="#cdbb9c" />
        </linearGradient>
        <linearGradient id={`${id}floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9dcc6" />
          <stop offset="1" stopColor="#b9a585" />
        </linearGradient>
        <g id={`${id}owl`}>
          <path d="M0 -10 L6 -4 L4 6 L0 9 L-4 6 L-6 -4 Z" fill="#f5ead7" />
          <path d="M-6 -4 Q-16 -2 -20 -10 Q-12 -6 -6 -8 Z M6 -4 Q16 -2 20 -10 Q12 -6 6 -8 Z" fill="#f5ead7" />
          <circle cx="-2" cy="-4" r="1.3" fill="#3b0764" />
          <circle cx="2" cy="-4" r="1.3" fill="#3b0764" />
        </g>
        <g id={`${id}blossom`}>
          <circle r="18" fill="#f9a8d4" />
          <circle cx="-14" cy="6" r="13" fill="#f472b6" opacity="0.85" />
          <circle cx="14" cy="4" r="14" fill="#fbcfe8" />
          <circle cx="2" cy="-12" r="12" fill="#fce7f3" />
        </g>
      </defs>

      <rect width="400" height="800" fill={`url(#${id}sky)`} />
      <g fill="#ffffff" opacity="0.85">
        <ellipse cx="70" cy="120" rx="46" ry="12" />
        <ellipse cx="100" cy="110" rx="30" ry="12" />
        <ellipse cx="300" cy="80" rx="54" ry="13" />
        <ellipse cx="330" cy="70" rx="28" ry="11" />
      </g>

      {/* nave passando ao longe */}
      <g className="avatar-ship" fill="#1e293b">
        <path d="M0 0 L54 -6 L72 0 L54 6 Z" />
        <rect x="14" y="-2" width="30" height="4" fill="#38bdf8" opacity="0.8" />
      </g>

      {/* torres ao longe */}
      <g fill="#c7d2fe" opacity="0.75">
        {[30, 58, 84, 300, 330, 360].map((cx, i) => (
          <path key={cx} d={`M${cx - 9} 520 L${cx - 5} ${300 + (i % 3) * 30} L${cx} ${250 + (i % 3) * 30} L${cx + 5} ${300 + (i % 3) * 30} L${cx + 9} 520 Z`} />
        ))}
      </g>

      {/* Coliseu à direita */}
      <g>
        <path d="M250 300 Q330 280 400 290 L400 560 L250 560 Z" fill={`url(#${id}stone)`} />
        {[0, 1, 2].map((row) =>
          ARCHES.map((col) => (
            <path
              key={`${row}-${col}`}
              d={`M${262 + col * 28} ${370 + row * 62} v-26 a10 10 0 0 1 20 0 v26 Z`}
              fill="#3b4b6b"
              opacity="0.8"
            />
          )),
        )}
        <rect x="250" y="372" width="150" height="4" fill="#bfa77f" />
        <rect x="250" y="434" width="150" height="4" fill="#bfa77f" />
        {/* estandartes da coruja */}
        {[288, 352].map((bx) => (
          <g key={bx}>
            <path d={`M${bx} 310 h30 v86 l-15 12 l-15 -12 Z`} fill="#4c1d95" />
            <path d={`M${bx + 3} 313 h24 v80 l-12 10 l-12 -10 Z`} fill="none" stroke="#e9d5ff" strokeWidth="1" opacity="0.6" />
            <use href={`#${id}owl`} transform={`translate(${bx + 15} 350) scale(0.6)`} />
          </g>
        ))}
      </g>

      {/* arco do triunfo à esquerda */}
      <g>
        <path d="M10 330 h150 v230 h-150 Z" fill={`url(#${id}stone)`} />
        <path d="M48 560 v-120 a37 37 0 0 1 74 0 v120 Z" fill="#93c5fd" />
        <rect x="6" y="322" width="158" height="12" fill="#e7d8bd" />
        {[30, 60, 110, 140].map((sx) => (
          <path key={sx} d={`M${sx} 322 v-14 h4 v-6 a3 3 0 0 1 6 0 v6 h4 v14 Z`} fill="#b59f7a" />
        ))}
      </g>

      {/* chão e cerejeiras */}
      <rect y="560" width="400" height="240" fill={`url(#${id}floor)`} />
      <g opacity="0.95">
        <use href={`#${id}blossom`} transform="translate(20 300) scale(1.6)" />
        <use href={`#${id}blossom`} transform="translate(-6 250) scale(1.3)" />
        <use href={`#${id}blossom`} transform="translate(385 260) scale(1.7)" />
        <use href={`#${id}blossom`} transform="translate(400 330) scale(1.2)" />
      </g>

      {/* pétalas caindo */}
      <g fill="#f9a8d4">
        {PETALS.map(([px, delay, duration]) => (
          <ellipse
            key={`${px}-${delay}`}
            className="avatar-petal"
            cx={px}
            cy={-10}
            rx="3.2"
            ry="2"
            style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}
          />
        ))}
      </g>
    </svg>
  );
}
