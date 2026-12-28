import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/devtools/browser';

export const inputClass =
  'w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-slate-100 outline-none transition-colors focus:border-violet-500/60 placeholder-slate-600 font-mono';

export const labelClass = 'text-[10px] font-bold uppercase tracking-widest text-slate-400';

export const buttonPrimaryClass =
  'flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50';

export const buttonGhostClass =
  'flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-violet-500/40 hover:text-violet-300 disabled:cursor-not-allowed disabled:opacity-40';

interface CopyButtonProps {
  getText: () => string;
  label?: string;
  className?: string;
}

export function CopyButton({ getText, label = 'Copiar', className = '' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(getText());
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button type="button" onClick={handleCopy} className={`${buttonGhostClass} ${className}`}>
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copiado' : label}
    </button>
  );
}

interface ToolPanelProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  /** Classe no lugar de `cmd-card` (ex.: painel de pedra no tema Medieval). */
  surfaceClass?: string;
  style?: React.CSSProperties;
}

export function ToolPanel({ icon: Icon, title, description, children, surfaceClass = 'cmd-card', style }: ToolPanelProps) {
  return (
    <div
      className={`p-5 sm:p-6 shadow-[0_0_40px_rgba(139,92,246,0.06)] animate-in fade-in duration-300 ${surfaceClass}`}
      style={style}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 shrink-0">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black uppercase tracking-wider text-white">{title}</h2>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

interface FieldGroupProps {
  label: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export function FieldGroup({ label, children, action }: FieldGroupProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className={labelClass}>{label}</label>
        {action}
      </div>
      {children}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300 font-mono">
      {message}
    </div>
  );
}

export function InfoBanner({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-300">
      {message}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div role="status" className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300 font-mono">
      {message}
    </div>
  );
}
