import { useId, type CSSProperties } from 'react';
import { AVATAR_VIEWBOX, avatarColorVars, avatarLayers, type AvatarConfig, type AvatarFraming } from '../../utils/avatar';
import { ANIME_VIEWBOX, animeLayers, isAnimeAvatarEnabled, type AvatarTintVar } from '../../utils/avatarAnime';
import AvatarScene from './AvatarScene';

interface AvatarImageProps {
  config: AvatarConfig;
  /** `full` = corpo inteiro (proporção 1:2); `bust` = busto quadrado, para listas. */
  framing?: AvatarFraming;
  /** Respiração leve em repouso (desligada para quem pede menos movimento). */
  animated?: boolean;
  /** Cenário do Fórum da TYTO atrás do personagem (perfil e editor; listas ficam sem). */
  scene?: boolean;
  className?: string;
  title?: string;
}

const TINTS: readonly AvatarTintVar[] = ['--avatar-hair', '--avatar-top', '--avatar-bottom'];

/**
 * Avatar de corpo inteiro em camadas: um `<svg>` com a viewBox do enquadramento e uma camada por
 * peça, na ordem de `avatarLayers` (desenho SVG) ou `animeLayers` (pintura anime, quando o
 * manifesto está ativo). Os arquivos são estáticos e cacheados; as cores vêm das variáveis CSS deste
 * elemento — trocar pele, cabelo ou cor da roupa não baixa nada de novo. Na pintura, as peças em
 * cinza recebem a cor por um filtro de multiplicação que mantém sombra e brilho.
 */
export default function AvatarImage({ config, framing = 'full', animated = false, scene = false, className = '', title }: AvatarImageProps) {
  const style = avatarColorVars(config) as CSSProperties;
  const uid = useId().replace(/:/g, '');
  const anime = isAnimeAvatarEnabled();
  const background = scene ? '' : 'bg-gradient-to-b from-violet-950 to-slate-950';

  return (
    <svg
      viewBox={anime ? ANIME_VIEWBOX[framing] : AVATAR_VIEWBOX[framing]}
      role="img"
      aria-label={title ?? 'Avatar'}
      className={`${background} ${className}`}
      style={style}
      preserveAspectRatio="xMidYMax meet"
    >
      {title ? <title>{title}</title> : null}
      {scene ? <AvatarScene viewBox={anime ? ANIME_VIEWBOX[framing] : AVATAR_VIEWBOX[framing]} /> : null}
      {anime ? (
        <>
          <defs>
            {TINTS.map((tint) => (
              <filter key={tint} id={`${uid}${tint}`} colorInterpolationFilters="sRGB">
                <feFlood style={{ floodColor: `var(${tint})` }} result="color" />
                <feBlend in="SourceGraphic" in2="color" mode="multiply" result="tinted" />
                <feComposite in="tinted" in2="SourceAlpha" operator="in" />
              </filter>
            ))}
          </defs>
          <g className={animated ? 'avatar-idle' : undefined}>
            {animeLayers(config, framing).map((layer) => (
              <image
                key={layer.key}
                href={layer.href}
                width={512}
                height={1024}
                filter={layer.tint ? `url(#${uid}${layer.tint})` : undefined}
              />
            ))}
          </g>
        </>
      ) : (
        <g className={animated ? 'avatar-idle' : undefined}>
          {avatarLayers(config, framing).map((layer) => (
            <use key={layer.key} href={layer.href} />
          ))}
        </g>
      )}
    </svg>
  );
}
