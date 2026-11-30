import { Crown, Landmark, ShieldCheck, Users } from 'lucide-react';
import { AUDIENCE_LABELS, type VideoAudience } from '../../utils/roleVideos';

const STYLE: Record<VideoAudience, { className: string; Icon: typeof Users }> = {
  todos: { className: 'text-slate-400 border-white/10 bg-white/[0.03]', Icon: Users },
  tribuno: { className: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10', Icon: Landmark },
  conselheiro: { className: 'text-violet-300 border-violet-500/30 bg-violet-500/10', Icon: ShieldCheck },
  rex: { className: 'text-amber-300 border-amber-500/30 bg-amber-500/10', Icon: Crown },
};

/** Selo de quem pode ver o vídeo. Público desconhecido aparece como "Restrito". */
export default function AudienceBadge({ audience }: { audience: VideoAudience | null }) {
  if (!audience) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-widest text-rose-300 border-rose-500/30 bg-rose-500/10">
        Restrito
      </span>
    );
  }
  const { className, Icon } = STYLE[audience];
  return (
    <span
      title={AUDIENCE_LABELS[audience].hint}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-widest ${className}`}
    >
      <Icon className="w-3 h-3" />
      {AUDIENCE_LABELS[audience].label}
    </span>
  );
}
