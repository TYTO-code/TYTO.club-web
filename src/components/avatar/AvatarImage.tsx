import type { CSSProperties } from 'react';
import { avatarColorVars, avatarLayers, type AvatarConfig } from '../../utils/avatar';

interface AvatarImageProps {
  config: AvatarConfig;
  /** Nível da patente, escrito na insígnia (`badge: tier_insignia`). */
  tierLevel?: number;
  className?: string;
  title?: string;
}

/**
 * Avatar em camadas SVG: cada camada é um `<svg>` com a mesma viewBox, empilhado por
 * `position: absolute` na ordem de `AVATAR_LAYER_ORDER`. O desenho vem de arquivo estático
 * (`public/avatar/v1/…`, cacheado pelo navegador) via `<use>`, e as cores vêm das variáveis
 * CSS deste elemento — trocar pele ou cabelo não baixa nada de novo.
 */
export default function AvatarImage({ config, tierLevel, className = '', title }: AvatarImageProps) {
  const style = avatarColorVars(config) as CSSProperties;
  const layers = avatarLayers(config);

  return (
    <div
      role="img"
      aria-label={title ?? 'Avatar'}
      title={title}
      className={`relative overflow-hidden bg-gradient-to-b from-violet-950 to-slate-950 ${className}`}
      style={style}
    >
      {layers.map(({ slot, url }) => (
        <svg key={slot} viewBox="0 0 512 512" className="avatar-layer absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <use href={url} />
        </svg>
      ))}
      {config.badge === 'tier_insignia' && tierLevel ? (
        <svg viewBox="0 0 512 512" className="avatar-layer absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <text x="408" y="482" textAnchor="middle" fontSize="34" fontWeight="900" fill="#f8fafc" fontFamily="system-ui, sans-serif">
            {tierLevel}
          </text>
        </svg>
      ) : null}
    </div>
  );
}
