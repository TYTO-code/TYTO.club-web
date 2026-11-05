import type { ReactNode } from 'react';
import { useMascotThumbnail } from '../../hooks/useMascotThumbnail';
import { useMemberMascot } from '../../hooks/useMemberMascots';
import { memberInitials, type MascotConfig } from '../../utils/mascot';

interface MemberAvatarProps {
  uid?: string | null;
  name?: string;
  photoUrl?: string;
  /** Força uma configuração em vez de buscar a do membro. */
  config?: MascotConfig | null;
  /** Tamanho e forma (ex.: `w-12 h-12 rounded-full`). */
  className?: string;
  /** O que mostrar sem mascote e sem foto. Padrão: as iniciais. */
  fallback?: ReactNode;
}

/**
 * Rosto do membro em qualquer lista ou perfil. O mascote 3D é opcional: quem montou um aparece
 * com o retrato dele (busto, renderizado no navegador); senão, a foto; senão, as iniciais (ou o
 * `fallback` da tela). Enquanto o retrato não fica pronto, mostra a foto ou as iniciais.
 */
export default function MemberAvatar({ uid, name, photoUrl, config, className = '', fallback }: MemberAvatarProps) {
  const fetched = useMemberMascot(config === undefined ? uid : null);
  const mascot = config === undefined ? fetched : config;
  const portrait = useMascotThumbnail(mascot);

  if (portrait) {
    return <img src={portrait} alt={name ?? 'Mascote'} className={`object-cover ${className}`} />;
  }
  if (photoUrl) {
    return <img src={photoUrl} alt={name ?? 'Membro'} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-slate-800 text-slate-400 font-black uppercase ${className}`} aria-label={name}>
      {fallback ?? <span className="text-[0.8em]">{memberInitials(name)}</span>}
    </div>
  );
}
