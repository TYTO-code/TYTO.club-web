import type { LucideIcon } from 'lucide-react';

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-slate-100 outline-none transition-colors focus:border-violet-500/60 placeholder-slate-600';

export const labelClass = 'text-[10px] font-bold uppercase tracking-widest text-slate-400';

export const buttonPrimaryClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50';

export const buttonGhostClass =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-violet-500/40 hover:text-violet-300 disabled:cursor-not-allowed disabled:opacity-40';

export const buttonDangerClass =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-rose-300 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40';

export const cardClass = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6';

interface SectionCardProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ icon: Icon, title, description, action, children, className = '' }: SectionCardProps) {
  return (
    <div className={`${cardClass} ${className}`}>
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 shrink-0">
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-black uppercase tracking-wider text-white truncate">{title}</h2>
            {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'violet' | 'emerald' | 'rose' | 'amber' | 'slate';
}

const TONE_CLASSES: Record<NonNullable<StatTileProps['tone']>, string> = {
  violet: 'text-violet-300',
  emerald: 'text-emerald-400',
  rose: 'text-rose-400',
  amber: 'text-amber-400',
  slate: 'text-slate-200',
};

export function StatTile({ label, value, hint, icon: Icon, tone = 'slate' }: StatTileProps) {
  return (
    <div className="p-3 sm:p-4 cmd-card min-w-0">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-600" />}
      </div>
      <p className={`text-lg sm:text-xl font-black mt-1.5 break-words ${TONE_CLASSES[tone]}`}>{value}</p>
      {hint && <p className="text-[10px] text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

interface BadgeProps {
  label: string;
  tone?: 'violet' | 'emerald' | 'rose' | 'amber' | 'slate' | 'cyan';
}

const BADGE_TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  violet: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  slate: 'bg-white/5 text-slate-300 border-white/10',
  cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
};

export function Badge({ label, tone = 'slate' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${BADGE_TONE_CLASSES[tone]}`}>
      {label}
    </span>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-xs font-mono uppercase tracking-widest text-slate-600 border border-dashed border-white/10 rounded-xl">
      {message}
    </div>
  );
}
