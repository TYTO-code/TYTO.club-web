import type { CSSProperties } from 'react';
import { AVATAR_VIEWBOX, avatarColorVars, avatarLayers, type AvatarConfig, type AvatarFraming } from '../../utils/avatar';

interface AvatarImageProps {
  config: AvatarConfig;
  /** `full` = corpo inteiro (proporção 1:2); `bust` = busto quadrado, para listas. */
  framing?: AvatarFraming;
  /** Respiração leve em repouso (desligada para quem pede menos movimento). */
  animated?: boolean;
  className?: string;
  title?: string;
}

/**
 * Avatar de corpo inteiro em camadas SVG: um `<svg>` com a viewBox do enquadramento e um `<use>`
 * por camada, na ordem de `avatarLayers`. O desenho vem de arquivo estático (`public/avatar/v1/…`,
 * cacheado pelo navegador) e as cores vêm das variáveis CSS deste elemento — trocar pele, cabelo ou
 * cor da roupa não baixa nada de novo. Corpo inteiro e busto usam as mesmas camadas.
 */
export default function AvatarImage({ config, framing = 'full', animated = false, className = '', title }: AvatarImageProps) {
  const style = avatarColorVars(config) as CSSProperties;
  const layers = avatarLayers(config, framing);

  return (
    <svg
      viewBox={AVATAR_VIEWBOX[framing]}
      role="img"
      aria-label={title ?? 'Avatar'}
      className={`bg-gradient-to-b from-violet-950 to-slate-950 ${className}`}
      style={style}
      preserveAspectRatio="xMidYMax meet"
    >
      {title ? <title>{title}</title> : null}
      <g className={animated ? 'avatar-idle' : undefined}>
        {layers.map((layer) => (
          <use key={layer.key} href={layer.href} />
        ))}
      </g>
    </svg>
  );
}
