import type { ReactNode } from 'react';
import { useMemberAvatar } from '../../hooks/useMemberAvatars';
import { avatarInitials, type AvatarConfig } from '../../utils/avatar';
import AvatarImage from './AvatarImage';

interface MemberAvatarProps {
  uid?: string | null;
  name?: string;
  photoUrl?: string;
  /** Força uma configuração (prévia do editor) em vez de buscar a do membro. */
  config?: AvatarConfig | null;
  /** Tamanho e forma (ex.: `w-12 h-12 rounded-full`). */
  className?: string;
  /** O que mostrar sem avatar e sem foto. Padrão: as iniciais. */
  fallback?: ReactNode;
}

/**
 * Rosto do membro em qualquer lista ou perfil. O avatar é opcional: quem montou um aparece com o
 * busto dele; senão, a foto; senão, as iniciais (ou o `fallback` da tela). Para o corpo inteiro,
 * use `AvatarImage` com `framing="full"`.
 */
export default function MemberAvatar({ uid, name, photoUrl, config, className = '', fallback }: MemberAvatarProps) {
  const fetched = useMemberAvatar(config === undefined ? uid : null);
  const avatar = config === undefined ? fetched : config;

  if (avatar) {
    return <AvatarImage config={avatar} framing="bust" className={className} title={name} />;
  }
  if (photoUrl) {
    return <img src={photoUrl} alt={name ?? 'Membro'} className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-slate-800 text-slate-400 font-black uppercase ${className}`} aria-label={name}>
      {fallback ?? <span className="text-[0.8em]">{avatarInitials(name)}</span>}
    </div>
  );
}
