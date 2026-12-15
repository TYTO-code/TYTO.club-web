import { useMemo, type CSSProperties } from 'react';
import { figureOrDefault, habboColorVars, habboLayers, HABBO_SPRITE_SIZE } from '../sprites';
import { parseHabboFigure, type HabboFigure } from '../figure';
import type { HabboDirection } from '../directions';
import { useHabboCatalog } from '../useHabboCatalog';
import './HabboAvatar.css';

interface HabboAvatarProps {
  /** String de figura (`hd-1-2.hr-1-2…`) ou já lida; vazio/inválido desenha o padrão. */
  figure?: string | HabboFigure | null;
  /** 0 costas · 2 direita · 4 frente · 6 esquerda (as outras são diagonais). */
  direction?: HabboDirection;
  /** Balanço leve em repouso (desligado para quem pede menos movimento). */
  animated?: boolean;
  className?: string;
  title?: string;
}

/**
 * Avatar estilo Habbo: um `<svg>` 24 × 40 com uma camada por tipo de peça (`habboLayers`), pintadas
 * pelas cores da paleta do catálogo. As direções que faltam saem espelhando a vista desenhada.
 * Largura e altura vêm do `className` (use múltiplos inteiros de 24 × 40 para os pixels ficarem nítidos).
 */
export default function HabboAvatar({ figure, direction = 4, animated = false, className = '', title }: HabboAvatarProps) {
  const { catalog } = useHabboCatalog();
  const resolved = useMemo<HabboFigure>(
    () => (typeof figure === 'object' && figure !== null ? figure : figureOrDefault(figure && parseHabboFigure(figure) ? figure : null)),
    [figure],
  );
  const { layers, mirror } = useMemo(() => habboLayers(resolved, direction), [resolved, direction]);

  if (!catalog) return <div className={`habbo-avatar habbo-avatar--placeholder ${className}`} aria-hidden="true" />;

  const style = habboColorVars(resolved, catalog.palettes, catalog.setTypes) as CSSProperties;
  return (
    <svg
      viewBox={`0 0 ${HABBO_SPRITE_SIZE.width} ${HABBO_SPRITE_SIZE.height}`}
      role="img"
      aria-label={title ?? 'Avatar'}
      className={`habbo-avatar ${className}`}
      style={style}
      shapeRendering="crispEdges"
    >
      {title ? <title>{title}</title> : null}
      <g className={animated ? 'habbo-avatar__body--bob' : undefined} transform={mirror ? `translate(${HABBO_SPRITE_SIZE.width} 0) scale(-1 1)` : undefined}>
        {layers.map((layer) => (
          <use key={layer.key} href={layer.href} />
        ))}
      </g>
    </svg>
  );
}
