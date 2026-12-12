interface AvatarSceneProps {
  /** viewBox do avatar (`x y w h`): o cenário cobre exatamente essa área. */
  viewBox: string;
}

/** Faixas do céu (de cima para baixo), em degraus: o "gradiente" da pixel art. */
const SKY = ['#1e1b4b', '#2e1065', '#3b1a7a', '#4c1d95', '#6d28d9', '#8b5cf6', '#c084fc'] as const;

/** Estrelas fixas (coluna, linha, atraso): o mesmo cenário em todo lugar, sem aleatório no render. */
const STARS = [
  [4, 3, 0], [11, 9, 1.5], [20, 5, 3], [33, 12, 0.8], [44, 4, 2.2], [8, 19, 2.8], [27, 21, 1.2], [40, 24, 3.4],
] as const;

/** Pétalas (coluna, atraso, duração): caem em quadradinhos. */
const PETALS = [
  [6, 0, 11], [14, 3.5, 13], [23, 7, 10], [31, 1.5, 12], [39, 5, 14], [46, 8.5, 12],
] as const;

const COLS = [3, 9, 40, 46];
const U = 8;

/**
 * Cenário do avatar em pixel art (grade de 8 unidades no quadro 400 × 800): céu em degraus ao
 * entardecer, estrelas piscando, colunas do Fórum da TYTO e o piso em xadrez, com pétalas caindo.
 * Só retângulos sem antialias; o movimento é CSS (`avatar-petal`, `avatar-star` em `base.scss`) e
 * para com `prefers-reduced-motion`. Esticado (`slice`) para cobrir o enquadramento.
 */
export default function AvatarScene({ viewBox }: AvatarSceneProps) {
  const [x, y, w, h] = viewBox.split(' ').map(Number);
  const bandH = 15 * U;

  return (
    <svg x={x} y={y} width={w} height={h} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true" shapeRendering="crispEdges">
      {SKY.map((color, i) => (
        <rect key={color} x="0" y={i * bandH} width="400" height={bandH + 1} fill={color} />
      ))}
      {STARS.map(([col, row, delay]) => (
        <rect
          key={`${col}-${row}`}
          className="avatar-star"
          x={col * U}
          y={row * U}
          width={U}
          height={U}
          fill="#f8fafc"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
      {/* lua */}
      <rect x={38 * U} y={9 * U} width={4 * U} height={4 * U} fill="#fef3c7" />
      <rect x={37 * U} y={10 * U} width={U} height={2 * U} fill="#fef3c7" />
      <rect x={42 * U} y={10 * U} width={U} height={2 * U} fill="#fef3c7" />
      {/* colunas do Fórum */}
      {COLS.map((col) => (
        <g key={col}>
          <rect x={(col - 1) * U} y={52 * U} width={4 * U} height={U} fill="#e7d9bd" />
          <rect x={col * U} y={53 * U} width={2 * U} height={36 * U} fill="#d4c3a0" />
          <rect x={(col + 1) * U} y={53 * U} width={U} height={36 * U} fill="#b9a585" />
          <rect x={(col - 1) * U} y={89 * U} width={4 * U} height={U} fill="#e7d9bd" />
        </g>
      ))}
      {/* piso em xadrez */}
      {Array.from({ length: 50 }, (_, col) =>
        [90, 91, 92, 93, 94, 95, 96, 97, 98, 99].map((row) => (
          <rect key={`${col}-${row}`} x={col * U} y={row * U} width={U} height={U} fill={(col + row) % 2 === 0 ? '#8b7a5c' : '#6f6048'} />
        )),
      )}
      {PETALS.map(([col, delay, duration]) => (
        <rect
          key={col}
          className="avatar-petal"
          x={col * U}
          y={0}
          width={U}
          height={U}
          fill="#f9a8d4"
          style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}
        />
      ))}
    </svg>
  );
}
